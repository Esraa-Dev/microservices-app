import { NextFunction, Request, Response } from 'express';
import prisma from '@ecommerce/prisma';
import { AuthError } from '@ecommerce/error-handler';
import { recommendProducts } from '../services/recommendation.service';

export const getRecommendedProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return next(new AuthError('Unauthorized! User not found.'));
    }

    const products = await prisma.products.findMany({
      where: { isDeleted: false },
      include: {
        images: true,
        shop: true,
      },
    });

    const userAnalytics = await prisma.userAnalytics.findUnique({
      where: { userId },
      select: {
        actions: true,
        recommendations: true,
        lastTrained: true,
      },
    });

    const now = new Date();
    let recommendedProducts = products.slice(-10);

    if (userAnalytics) {
      const actions = Array.isArray(userAnalytics.actions)
        ? userAnalytics.actions
        : [];
      const storedRecommendations = Array.isArray(userAnalytics.recommendations)
        ? (userAnalytics.recommendations as string[])
        : [];
      const lastTrained = userAnalytics.lastTrained
        ? new Date(userAnalytics.lastTrained)
        : null;

      const hoursDiff = lastTrained
        ? (now.getTime() - lastTrained.getTime()) / (1000 * 60 * 60)
        : Infinity;

      if (actions.length < 50) {
        recommendedProducts = products.slice(-10);
      } else if (hoursDiff < 3 && storedRecommendations.length > 0) {
        recommendedProducts = products.filter((product) =>
          storedRecommendations.includes(product.id),
        );
      } else {
        const recommendedProductIds = await recommendProducts(userId);

        await prisma.userAnalytics.update({
          where: { userId },
          data: {
            recommendations: recommendedProductIds,
            lastTrained: now,
          },
        });

        const filtered = products.filter((product) =>
          recommendedProductIds.includes(product.id),
        );

        recommendedProducts =
          filtered.length > 0 ? filtered : products.slice(-10);
      }
    }

    return res.status(200).json({
      success: true,
      recommendations: recommendedProducts,
    });
  } catch (error) {
    return next(error);
  }
};