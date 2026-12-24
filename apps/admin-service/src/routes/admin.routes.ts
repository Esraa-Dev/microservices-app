import express, { Router } from "express";
import { isAuthenticated, isAdmin ,isSeller} from "@ecommerce/middleware";

import {
  getAllProducts,
  getAllEvents,
  getAllAdmins,
  updateUserRole,
  getAllCustomizations,
  getAllUsers,
  getAllSellers,
  getAdminNotifications,
  getUserNotifications,
  getSellerNotifications,
  markNotificationAsRead,
} from "../controllers/admin.controller";

const router: Router = express.Router();

router.get(
  "/get-all-products",
  isAuthenticated,
  isAdmin,
  getAllProducts
);

router.get(
  "/get-all-events",
  isAuthenticated,
  isAdmin,
  getAllEvents
);

router.get(
  "/get-all-admins",
  isAuthenticated,
  isAdmin,
  getAllAdmins
);

router.patch(
  "/update-user-role",
  isAuthenticated,
  isAdmin,
  updateUserRole
);

router.get(
  "/get-all",
  isAuthenticated,
  isAdmin,
  getAllCustomizations
);

router.get(
  "/get-all-users",
  isAuthenticated,
  isAdmin,
  getAllUsers
);

router.get(
  "/get-all-sellers",
  isAuthenticated,
  isAdmin,
  getAllSellers
);

router.get(
  "/get-all-notifications",
  isAuthenticated,
  isAdmin,
  getAdminNotifications
);

router.get(
  "/get-user-notifications",
  isAuthenticated,
  getUserNotifications
);

router.get(
  "/get-seller-notifications",
  isAuthenticated,
  isSeller,
  getSellerNotifications
);

router.patch(
  "/mark-notification-as-read/:id",
  isAuthenticated,
  markNotificationAsRead
);

export default router;