import prisma from '@ecommerce/prisma';
import { NextFunction, Request, Response } from 'express';
import { ValidationError } from '@ecommerce/error-handler';
import redis from '@ecommerce/redis';
import { randomUUID } from 'crypto';
import Stripe from 'stripe';
import { sendEmail } from '../utils/sendMail';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: '2026-08-26.dahlia',
});

type FulfillInput = {
  sessionId: string;
  userId: string;
  paymentIntentId: string;
};

const fulfillOrdersFromSession = async ({
  sessionId,
  userId,
  paymentIntentId,
}: FulfillInput) => {
  const existingForIntent = await prisma.orders.findFirst({
    where: { paymentIntentId },
  });
  if (existingForIntent) {
    return { alreadyCreated: true };
  }

  const sessionKey = `payment:session:${sessionId}`;
  const sessionData = await redis.get(sessionKey);
  if (!sessionData) {
    return { missingSession: true };
  }

  const session = JSON.parse(sessionData);
  const { cart, totalAmount, shippingAddressId, coupon } = session;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });
  if (!user) {
    return { missingUser: true };
  }

  const shopGroups = cart.reduce(
    (groups: Record<string, any[]>, item: any) => {
      if (!groups[item.shopId]) {
        groups[item.shopId] = [];
      }
      groups[item.shopId].push(item);
      return groups;
    },
    {},
  );

  let finalDiscountAmount = 0;
  let appliedCouponCode: string | null = null;

  if (coupon) {
    const discountRecord = await prisma.discount_codes.findUnique({
      where: { discountCode: coupon },
    });

    if (discountRecord) {
      appliedCouponCode = discountRecord.discountCode;
      const rawTotal = cart.reduce(
        (sum: number, item: any) => sum + item.quantity * item.sale_price,
        0,
      );
      finalDiscountAmount =
        discountRecord.discountType === 'percentage'
          ? (rawTotal * discountRecord.discountValue) / 100
          : discountRecord.discountValue;
    }
  }

  const shopIds = Object.keys(shopGroups);

  for (const shopId of shopIds) {
    const orderItems = shopGroups[shopId];
    const rawShopTotal = orderItems.reduce(
      (sum: number, product: any) =>
        sum + product.quantity * product.sale_price,
      0,
    );

    const shopDiscount =
      finalDiscountAmount > 0 ? finalDiscountAmount / shopIds.length : 0;
    const orderTotal = Math.max(0, rawShopTotal - shopDiscount);

    await prisma.orders.create({
      data: {
        userId,
        shopId,
        total: orderTotal,
        shippingAddressId,
        couponCode: appliedCouponCode,
        discountAmount: shopDiscount > 0 ? shopDiscount : null,
        paymentIntentId:
          shopIds.length === 1 ? paymentIntentId : `${paymentIntentId}:${shopId}`,
        stripeSessionId: sessionId,
        status: 'Paid',
        deliveryStatus: 'Ordered',
        items: {
          create: orderItems.map((item: any) => ({
            productId: item.id,
            quantity: item.quantity,
            price: item.sale_price,
            selectedOptions: item.selectedOptions || {},
          })),
        },
      },
    });

    for (const item of orderItems) {
      await prisma.products.update({
        where: { id: item.id },
        data: {
          stock: { decrement: item.quantity },
          total_sales: { increment: item.quantity },
        },
      });

      await prisma.productAnalytics.upsert({
        where: { productId: item.id },
        create: {
          productId: item.id,
          shopId,
          purchases: item.quantity,
          lastViewedAt: new Date(),
        },
        update: {
          purchases: { increment: item.quantity },
        },
      });
    }
  }

  const existingAnalytics = await prisma.userAnalytics.findUnique({
    where: { userId },
  });

  const newActions = cart.map((item: any) => ({
    productId: item.id,
    shopId: item.shopId,
    action: 'purchase',
    timestamp: new Date().toISOString(),
    quantity: item.quantity,
  }));

  if (existingAnalytics) {
    const currentActions = Array.isArray(existingAnalytics.actions)
      ? (existingAnalytics.actions as any[])
      : [];

    await prisma.userAnalytics.update({
      where: { userId },
      data: {
        lastVisited: new Date(),
        actions: [...currentActions, ...newActions],
      },
    });
  } else {
    await prisma.userAnalytics.create({
      data: {
        userId,
        lastVisited: new Date(),
        actions: newActions,
      },
    });
  }

  const frontendBaseUrl = process.env.FRONTEND_URL || process.env.CLIENT_URL;
  const trackingUrl = `${process.env.CLIENT_URL}/orders/tracking`;
  const couponDiscountAmount = finalDiscountAmount || 0;
  const finalCalculatedTotal = Math.max(0, totalAmount - couponDiscountAmount);

  await sendEmail(
    user.email,
    'Your shop order confirmation',
    'order-confirmation',
    {
      name: user.name,
      cart,
      totalAmount: finalCalculatedTotal,
      trackingUrl,
      coupon: {
        code: appliedCouponCode,
        discountAmount: couponDiscountAmount,
      },
    },
  );

  const sellerShops = await prisma.shop.findMany({
    where: { id: { in: shopIds } },
    select: {
      id: true,
      sellerId: true,
      name: true,
    },
  });

  for (const shop of sellerShops) {
    await prisma.notification.create({
      data: {
        title: 'A new order received',
        message: `You have received a new order for your shop: ${shop.name}`,
        creatorId: userId,
        receiverId: shop.sellerId,
        redirect_Link: `${frontendBaseUrl}/seller/orders`,
      },
    });
  }

  await prisma.notification.create({
    data: {
      title: 'A new order received',
      message: `A new order has been successfully placed by user ${user.name}`,
      creatorId: userId,
      receiverId: 'admin',
      redirect_Link: `${frontendBaseUrl}/admin/orders`,
    },
  });

  await redis.del(sessionKey);
  return { created: true };
};

export const createPaymentIntent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { amount, sellerStripeAccountId, sessionId } = req.body;
    const userId = req.user?.id;
    if (!userId) {
      throw new ValidationError('User not authenticated');
    }
    const customerAmount = Math.floor(amount * 100);
    const platformFee = Math.floor(customerAmount * 0.1);
    const paymentIntent = await stripe.paymentIntents.create({
      amount: customerAmount,
      currency: 'usd',
      application_fee_amount: platformFee,
      transfer_data: {
        destination: sellerStripeAccountId,
      },
      metadata: { sessionId, userId },
    });
    res.send({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    console.error('Stripe createPaymentIntent error:', error);
    return next(error);
  }
};

export const createPaymentSession = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { cart, shippingAddressId, coupon } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      throw new ValidationError('User not authenticated');
    }

    if (!Array.isArray(cart) || cart.length === 0) {
      throw new ValidationError('Cart is empty or invalid');
    }

    const normalizedCart = cart
      .map((item: any) => ({
        id: item.id,
        quantity: item.quantity,
        sale_price: item.sale_price,
        shopId: item.shopId,
        selectedOptions: item.selectedOptions || {},
      }))
      .sort((a, b) => a.id.localeCompare(b.id));

    const normalizeCart = JSON.stringify(normalizedCart);

    const uniqueShopIds: string[] = [
      ...new Set<string>(normalizedCart.map((item) => item.shopId)),
    ];

    const keys = await redis.keys('payment:session:*');

    for (const key of keys) {
      const data = await redis.get(key);
      if (!data) continue;

      const session = JSON.parse(data);

      if (
        session.userId === userId &&
        session.cartData === normalizeCart &&
        session.shippingAddressId === shippingAddressId &&
        session.coupon === coupon
      ) {
        return res.status(200).json({
          sessionId: key.split(':')[2],
        });
      }
    }

    const shops = await prisma.shop.findMany({
      where: {
        id: {
          in: uniqueShopIds,
        },
      },
      select: {
        id: true,
        sellerId: true,
        seller: {
          select: {
            stripeId: true,
          },
        },
      },
    });

    if (shops.length !== uniqueShopIds.length) {
      throw new ValidationError('One or more shops do not exist');
    }

    const sellerData = shops.map((shop) => ({
      shopId: shop.id,
      sellerId: shop.sellerId,
      stripeId: shop.seller.stripeId,
    }));

    const totalAmount = normalizedCart.reduce(
      (total, item) => total + item.sale_price * item.quantity,
      0,
    );

    const sessionId = randomUUID();

    const sessionData = {
      userId,
      cart,
      cartData: normalizeCart,
      totalAmount,
      shippingAddressId,
      coupon,
      sellerData,
      createdAt: new Date().toISOString(),
    };

    await redis.setex(
      `payment:session:${sessionId}`,
      600,
      JSON.stringify(sessionData),
    );

    return res.status(200).json({
      sessionId,
    });
  } catch (error) {
    return next(error);
  }
};

export const createOrder = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const signature = req.headers['stripe-signature'];

    if (!signature || Array.isArray(signature)) {
      return res.status(400).json({
        message: 'Missing Stripe signature',
      });
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body as Buffer,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET!,
      );
    } catch {
      return res.status(400).json({
        message: 'Invalid Stripe signature',
      });
    }

    if (event.type !== 'payment_intent.succeeded') {
      return res.status(200).json({
        received: true,
      });
    }

    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const sessionId = paymentIntent.metadata.sessionId;
    const userId = paymentIntent.metadata.userId;

    if (!sessionId || !userId) {
      return res.status(400).json({
        message: 'Missing payment metadata',
      });
    }

    const result = await fulfillOrdersFromSession({
      sessionId,
      userId,
      paymentIntentId: paymentIntent.id,
    });

    if (result.missingSession) {
      return res.status(404).json({
        message: 'Payment session expired or missing',
      });
    }

    if (result.missingUser) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    return next(error);
  }
};

export const confirmOrder = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;
    const { sessionId, paymentIntentId } = req.body;

    if (!userId) {
      throw new ValidationError('User not authenticated');
    }

    if (!sessionId || !paymentIntentId) {
      throw new ValidationError('sessionId and paymentIntentId are required');
    }

    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (intent.status !== 'succeeded') {
      return res.status(400).json({
        success: false,
        message: 'Payment has not succeeded',
      });
    }

    if (
      intent.metadata?.sessionId !== sessionId ||
      intent.metadata?.userId !== userId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Payment metadata mismatch',
      });
    }

    const result = await fulfillOrdersFromSession({
      sessionId,
      userId,
      paymentIntentId: intent.id,
    });

    if (result.missingSession) {
      return res.status(404).json({
        success: false,
        message: 'Payment session expired or missing',
      });
    }

    if (result.missingUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      alreadyCreated: Boolean(result.alreadyCreated),
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyPaymentSession = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { sessionId } = req.query;
    const userId = req.user?.id;

    if (!userId) {
      throw new ValidationError('User not authenticated');
    }

    if (!sessionId) {
      throw new ValidationError('Session ID is required');
    }

    const sessionKey = `payment:session:${sessionId}`;
    const sessionData = await redis.get(sessionKey);

    if (!sessionData) {
      return res.status(404).json({
        success: false,
        message: 'Payment session expired or invalid',
      });
    }

    const session = JSON.parse(sessionData);

    if (session.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized access to payment session',
      });
    }

    return res.status(200).json({
      success: true,
      data: session,
    });
  } catch (error) {
    return next(error);
  }
};

export const getSellerOrder = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const sellerId = req.seller?.id;

    if (!sellerId) {
      throw new ValidationError('Seller Not Found');
    }

    const sellerShop = await prisma.shop.findUnique({
      where: {
        sellerId,
      },
    });

    if (!sellerShop) {
      throw new ValidationError('Shop not found for this seller');
    }

    const orders = await prisma.orders.findMany({
      where: {
        shopId: sellerShop.id,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    return next(error);
  }
};


export const getOrderDetails = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const sellerId = req.seller?.id;
    const orderId = req.params.id as string;

    if (!sellerId) {
      throw new ValidationError('Seller not found');
    }

    const sellerShop = await prisma.shop.findUnique({
      where: { sellerId },
      select: { id: true },
    });

    if (!sellerShop) {
      throw new ValidationError('Shop not found for this seller');
    }

    const order = await prisma.orders.findFirst({
      where: {
        id: orderId,
        shopId: sellerShop.id,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        items: true,
      },
    });

    if (!order) {
      throw new ValidationError('Order not found');
    }

    const shippingAddress = order.shippingAddressId
      ? await prisma.address.findUnique({
          where: { id: order.shippingAddressId },
        })
      : null;

    const coupon = order.couponCode
      ? await prisma.discount_codes.findUnique({
          where: { discountCode: order.couponCode },
        })
      : null;

    const productIds = order.items.map((item) => item.productId);

    const products = await prisma.products.findMany({
      where: {
        id: { in: productIds },
      },
      select: {
        id: true,
        title: true,
        images: true,
      },
    });

    const productMap = new Map(
      products.map((product) => [product.id, product]),
    );

    const items = order.items.map((item) => ({
      ...item,
      product: productMap.get(item.productId) ?? null,
    }));

    return res.status(200).json({
      success: true,
      order: {
        ...order,
        items,
        shippingAddress,
        couponCode: coupon,
      },
    });
  } catch (error) {
    return next(error);
  }
};


export const getUserOrders = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      throw new ValidationError('User Not Found');
    }

    const orders = await prisma.orders.findMany({
      where: {
        userId,
      },
      include: {
        items: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminOrders = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const orders = await prisma.orders.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        shop: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    return next(error);
  }
};

export const sellerNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const sellerId = req.seller?.id;

    if (!sellerId) {
      throw new ValidationError('Seller Not Found');
    }

    const notifications = await prisma.notification.findMany({
      where: {
        receiverId: sellerId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return res.status(200).json({
      success: true,
      notifications,
    });
  } catch (error) {
    return next(error);
  }
};


export const updateOrderDeliveryStatus = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const sellerId = req.seller?.id;
    const orderId = req.params.id as string;
    const { deliveryStatus } = req.body;

    if (!sellerId) {
      throw new ValidationError('Seller not found');
    }

    const allowedStatuses = [
      'Ordered',
      'Packed',
      'Shipped',
      'Out for Delivery',
      'Delivered',
    ];

    if (!allowedStatuses.includes(deliveryStatus)) {
      throw new ValidationError('Invalid delivery status');
    }

    const sellerShop = await prisma.shop.findUnique({
      where: { sellerId },
      select: { id: true },
    });

    if (!sellerShop) {
      throw new ValidationError('Shop not found for this seller');
    }

    const order = await prisma.orders.findFirst({
      where: {
        id: orderId,
        shopId: sellerShop.id,
      },
    });

    if (!order) {
      throw new ValidationError('Order not found');
    }

    const currentIndex = allowedStatuses.indexOf(order.deliveryStatus);
    const newIndex = allowedStatuses.indexOf(deliveryStatus);

    if (newIndex !== currentIndex + 1) {
      throw new ValidationError(
        'You can only move the order to the next delivery status',
      );
    }

    const updatedOrder = await prisma.orders.update({
      where: { id: orderId },
      data: {
        deliveryStatus,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Delivery status updated successfully',
      order: updatedOrder,
    });
  } catch (error) {
    return next(error);
  }
};

export const getSellerPayments = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const sellerId = req.seller?.id;

    if (!sellerId) {
      throw new ValidationError('Seller Not Found');
    }

    const sellerShop = await prisma.shop.findUnique({
      where: { sellerId },
      select: { id: true, name: true },
    });

    if (!sellerShop) {
      throw new ValidationError('Shop not found for this seller');
    }

    const orders = await prisma.orders.findMany({
      where: { shopId: sellerShop.id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const platformFeeRate = 0.1;

    const payments = orders.map((order) => {
      const grossAmount = Number(order.total ?? 0);
      const platformFee = Number((grossAmount * platformFeeRate).toFixed(2));
      const sellerNetAmount = Number((grossAmount - platformFee).toFixed(2));

      return {
        id: order.id,
        orderId: order.id,
        buyerName: order.user?.name ?? 'Guest',
        buyerEmail: order.user?.email ?? null,
        method: 'Stripe',
        paymentIntentId: order.paymentIntentId ?? null,
        stripeSessionId: order.stripeSessionId ?? null,
        grossAmount,
        platformFee,
        sellerNetAmount,
        amount: sellerNetAmount,
        status: order.status ?? 'Pending',
        deliveryStatus: order.deliveryStatus ?? 'Ordered',
        createdAt: order.createdAt,
      };
    });

    const summary = payments.reduce(
      (acc, payment) => {
        const status = String(payment.status).toLowerCase();
        const isPaid =
          status === 'paid' ||
          status === 'succeeded' ||
          status === 'completed';

        acc.totalGross += payment.grossAmount;
        acc.totalFees += payment.platformFee;
        acc.totalNet += payment.sellerNetAmount;

        if (isPaid) {
          acc.paidNet += payment.sellerNetAmount;
          acc.paidCount += 1;
        } else {
          acc.pendingNet += payment.sellerNetAmount;
          acc.pendingCount += 1;
        }

        return acc;
      },
      {
        totalGross: 0,
        totalFees: 0,
        totalNet: 0,
        paidNet: 0,
        pendingNet: 0,
        paidCount: 0,
        pendingCount: 0,
        transactionsCount: payments.length,
      },
    );

    return res.status(200).json({
      success: true,
      summary,
      payments,
    });
  } catch (error) {
    return next(error);
  }
};