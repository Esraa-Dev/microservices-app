
import express, { Router } from 'express';
import { isAuthenticated, isSeller, isAdmin } from '@ecommerce/middleware';

import {
  createPaymentIntent,
  createPaymentSession,
  verifyPaymentSession,
  confirmOrder,
  getSellerOrder,
  getOrderDetails,
  getUserOrders,
  getAdminOrders,
  sellerNotifications,
  updateOrderDeliveryStatus,
  getSellerPayments
} from '../controllers/order.controller';

const router: Router = express.Router();

router.post('/create-payment-intent', isAuthenticated, createPaymentIntent);
router.post('/create-payment-session', isAuthenticated, createPaymentSession);
router.get('/verify-payment-session', isAuthenticated, verifyPaymentSession);
router.post('/confirm-order', isAuthenticated, confirmOrder);

router.get('/get-admin-orders', isAuthenticated, isAdmin, getAdminOrders);

router.get('/get-seller-orders', isAuthenticated, isSeller, getSellerOrder);

router.get(
  '/get-order-details/:id',
  isAuthenticated,
  isSeller,
  getOrderDetails
);

router.patch(
  '/update-delivery-status/:id',
  isAuthenticated,
  isSeller,
  updateOrderDeliveryStatus
);

router.get('/get-user-orders', isAuthenticated, getUserOrders);

router.get(
  '/seller-notifications',
  isAuthenticated,
  isSeller,
  sellerNotifications
);
router.get('/get-seller-orders', isAuthenticated, isSeller, getSellerOrder);
router.get('/get-seller-payments', isAuthenticated, isSeller, getSellerPayments);

export default router;
