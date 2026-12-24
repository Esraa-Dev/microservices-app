import { Request, Response, NextFunction } from "express";
import prisma from "@ecommerce/prisma";
import {
  ValidationError,
  NotFoundError,
  AuthError,
} from "@ecommerce/error-handler";
import redis from '@ecommerce/redis';

import {
  getUnseenCount,
  clearUnseenCount,
} from "../utils/message.redis";

export const newConversation = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user?.id;
    const { shopId, sellerId: bodySellerId } = req.body;

    if (!userId) {
      return next(new AuthError("Please login first"));
    }

    if (!shopId && !bodySellerId) {
      return next(
        new ValidationError("Shop ID or Seller ID is required")
      );
    }

    let sellerId = bodySellerId;

    // لو وصل shopId نجيب sellerId المرتبط بالمتجر
    if (shopId) {
      const shop = await prisma.shop.findUnique({
        where: {
          id: shopId,
        },
        select: {
          sellerId: true,
        },
      });

      if (!shop) {
        return next(new NotFoundError("Shop not found"));
      }

      sellerId = shop.sellerId;
    }

    if (!sellerId) {
      return next(new ValidationError("Seller not found"));
    }

    if (userId === sellerId) {
      return next(
        new ValidationError("You cannot create a conversation with yourself")
      );
    }

    // البحث عن محادثة موجودة بين المستخدم والبائع
    const existingConversation =
      await prisma.conversationGroup.findFirst({
        where: {
          isGroup: false,
          participantIds: {
            hasEvery: [userId, sellerId],
          },
        },
      });

    if (existingConversation) {
      return res.status(200).json({
        success: true,
        conversation: existingConversation,
        isNew: false,
      });
    }

    // إنشاء محادثة جديدة
    const conversation = await prisma.conversationGroup.create({
      data: {
        isGroup: false,
        creatorId: userId,
        participantIds: [userId, sellerId],
      },
    });

    // إضافة الطرفين للمحادثة
    await prisma.participant.createMany({
      data: [
        {
          conversationId: conversation.id,
          userId,
        },
        {
          conversationId: conversation.id,
          sellerId,
        },
      ],
    });

    return res.status(201).json({
      success: true,
      conversation,
      isNew: true,
    });
  } catch (error) {
    return next(error);
  }
};

export const getUserConversations = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user?.id;

    const conversations = await prisma.conversationGroup.findMany({
      where: {
        participantIds: { has: userId },
      },
      orderBy: { updatedAt: "desc" },
    });

    const responseData = await Promise.all(
      conversations.map(async (conversationGroup: any) => {
        const sellerParticipant = await prisma.participant.findFirst({
          where: {
            conversationId: conversationGroup.id,
            sellerId: { not: null },
          },
        });

        let seller: any = null;
        if (sellerParticipant?.sellerId) {
          seller = await prisma.seller.findUnique({
            where: { id: sellerParticipant.sellerId },
            include: { shop: { include: { avatar: true } } },
          });
        }

        const message = await prisma.message.findFirst({
          where: { conversationId: conversationGroup.id },
          orderBy: { createdAt: "desc" },
        });

        let isOnline = false;
        if (sellerParticipant?.sellerId) {
          const redisKey = `online_seller_${sellerParticipant.sellerId}`;
          const redisResult = await redis.get(redisKey);
          isOnline = !!redisResult;
        }

        const unreadCount = await getUnseenCount("user", conversationGroup.id);

        return {
          conversationId: conversationGroup.id,
          sellerId: seller?.id,
          name: seller?.shop?.name ?? seller?.name,
          isOnline,
          avatar: seller?.shop?.avatar ?? (seller as any)?.avatar,
          lastMessage: message
            ? {
                ...message,
                attachments: message.attachments ?? [],
              }
            : null,
          lastMessageAt: message?.createdAt ?? null,
          unreadCount,
        };
      })
    );

    return res.status(200).json({ conversations: responseData });
  } catch (error) {
    return next(error);
  }
};

export const getSellerConversations = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const sellerId = req.seller?.id;

    const conversations = await prisma.conversationGroup.findMany({
      where: {
        participantIds: { has: sellerId },
      },
      orderBy: { updatedAt: "desc" },
    });

    const responseData = await Promise.all(
      conversations.map(async (conversationGroup: any) => {
        const userParticipant = await prisma.participant.findFirst({
          where: {
            conversationId: conversationGroup.id,
            userId: { not: null },
          },
        });

        let user = null;
        if (userParticipant?.userId) {
          user = await prisma.user.findUnique({
            where: { id: userParticipant.userId },
            include: { avatar: true },
          });
        }

        const message = await prisma.message.findFirst({
          where: { conversationId: conversationGroup.id },
          orderBy: { createdAt: "desc" },
        });

        let isOnline = false;
        if (userParticipant?.userId) {
          const redisKey = `online_user_${userParticipant.userId}`;
          const redisResult = await redis.get(redisKey);
          isOnline = !!redisResult;
        }

        const unreadCount = await getUnseenCount("seller", conversationGroup.id);

        return {
          id: conversationGroup.id,
          conversationId: conversationGroup.id,
          userId: user?.id,
          name: user?.name,
          avatar: user?.avatar,
          isOnline,
          lastMessage: message
            ? {
                ...message,
                attachments: message.attachments ?? [],
              }
            : null,
          lastMessageAt: message?.createdAt ?? null,
          unreadCount,
        };
      })
    );

    return res.status(200).json({ conversations: responseData });
  } catch (error) {
    return next(error);
  }
};

export const fetchMessages = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = (req.user?.id) as string;
    const conversationId = (req.params.conversationId) as string;
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = 10;

    if (!conversationId) {
      return next(new ValidationError("Conversation ID is required"));
    }

    const conversation = await prisma.conversationGroup.findUnique({
      where: { id: conversationId },
    });

    if (!conversation) {
      return next(new NotFoundError("Conversation not found"));
    }

    const hasAccess = conversation.participantIds.includes(userId);
    if (!hasAccess) {
      return next(new AuthError("Access denied to this conversation"));
    }

    await clearUnseenCount("user", conversationId);
    const sellerParticipant = await prisma.participant.findFirst({
      where: {
        conversationId,
        sellerId: { not: null },
      },
    });

    let seller: any = null;
    if (sellerParticipant?.sellerId) {
      seller = await prisma.seller.findUnique({
        where: { id: sellerParticipant.sellerId },
        include: { shop: { include: { avatar: true } } },
      });
    }

    let isOnline = false;
    if (sellerParticipant?.sellerId) {
      const redisKey = `online_seller_${sellerParticipant.sellerId}`;
      const sellerResult = await redis.get(redisKey);
      isOnline = !!sellerResult;
    }

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return res.status(200).json({
      messages: messages.map((msg: any) => ({
        ...msg,
        attachments: msg.attachments ?? [],
      })),
      sellerId: sellerParticipant?.sellerId,
      name: seller?.shop?.name ?? seller?.name,
      avatar: seller?.shop?.avatar,
      isOnline,
      currentPage: page,
      hasMore: messages.length === pageSize,
    });
  } catch (error) {
    return next(error);
  }
};

export const fetchSellerMessages = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const sellerId = (req.seller?.id) as string
    const conversationId = (req.params.conversationId) as string;
    const page = parseInt(req.query.page as string) || 1;
  ;
    const pageSize = 10;

    if (!conversationId) {
      return next(new ValidationError("Conversation ID is required"));
    }

    const conversation = await prisma.conversationGroup.findUnique({
      where: { id: conversationId },
    });

    if (!conversation) {
      return next(new NotFoundError("Conversation not found"));
    }

    const hasAccess = conversation.participantIds.includes(sellerId);
    if (!hasAccess) {
      return next(new AuthError("Access denied to this conversation"));
    }

    await clearUnseenCount("seller", conversationId);

    const userParticipant = await prisma.participant.findFirst({
      where: {
        conversationId,
        userId: { not: null },
      },
    });

    let user: any = null;
    let isOnline = false;

    if (userParticipant?.userId) {
      user = await prisma.user.findUnique({
        where: { id: userParticipant.userId },
        include: { avatar: true },
      });

      const redisKey = `online_user_${userParticipant.userId}`;
      const redisResult = await redis.get(redisKey);
      isOnline = !!redisResult;
    }

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return res.status(200).json({
      messages: messages.map((msg: any) => ({
        ...msg,
        attachments: msg.attachments ?? [],
      })),
      userId: userParticipant?.userId,
      name: user?.name,
      avatar: user?.avatar,
      isOnline,
      currentPage: page,
      hasMore: messages.length === pageSize,
    });
  } catch (error) {
    return next(error);
  }
};