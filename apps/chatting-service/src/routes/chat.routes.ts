import express, { Router } from "express";
import {
  newConversation,
  getUserConversations,
  getSellerConversations,
  fetchMessages,
  fetchSellerMessages,
} from "../controllers/chatting.controller";
import { isAuthenticated, isSeller } from '@ecommerce/middleware';


const router: Router = express.Router();

router.post(
  "/create-user-conversation-group",
  isAuthenticated,
  newConversation
);

router.get(
  "/get-user-conversation",
  isAuthenticated,
  getUserConversations
);

router.get(
  "/get-user-conversations",
  isAuthenticated,
  getUserConversations
);

router.get(
  "/get-seller-conversation",
  isAuthenticated,
  isSeller,
  getSellerConversations
);

router.get(
  "/get-seller-conversations",
  isAuthenticated,
  isSeller,
  getSellerConversations
);

router.get(
  "/get-message/:conversationId",
  isAuthenticated,
  fetchMessages
);

router.get(
  "/get-messages/:conversationId",
  isAuthenticated,
  fetchMessages
);

router.get(
  "/get-seller-messages/:conversationId",
  isAuthenticated,
  isSeller,
  fetchSellerMessages
);

export default router;