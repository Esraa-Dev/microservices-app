import express, { Router } from "express";
import {
  createDiscountCodes,
  deleteDiscountCode,
  getCategories,
  getDiscountCodes,
  uploadProductImage,
  deleteProductImage,
  createProduct,
  getShopProducts,
  deleteProduct,
  restoreProduct,
  getAllProducts,
  getProductDetails,
  searchProducts,
  getFilteredProducts,
  getFilteredEvents,
  getFilteredShops,
  topShops,
  getAllEvents,
  getSellerDetails,
  getSellerProducts,
  getSellerEvents,
  checkIsFollowing,
  followShop,
  unfollowShop,
  trackShopVisit,
} from "../controllers/product.controller";
import { isAuthenticated } from "@ecommerce/middleware";

const router: Router = express.Router();

router.get("/get-categories", getCategories);
router.post("/create-discount-code", isAuthenticated, createDiscountCodes);
router.get("/get-discount-codes", isAuthenticated, getDiscountCodes);
router.delete("/delete-discount-code/:id", isAuthenticated, deleteDiscountCode);
router.post("/upload-product-image", isAuthenticated, uploadProductImage);
router.delete("/delete-product-image", isAuthenticated, deleteProductImage);
router.post("/create-product", isAuthenticated, createProduct);
router.get("/get-shop-products", isAuthenticated, getShopProducts);
router.delete("/delete-product/:productId", isAuthenticated, deleteProduct);
router.put("/restore-product/:productId", isAuthenticated, restoreProduct);
router.get("/get-all-products", getAllProducts);
router.get("/get-all-events", getAllEvents);

router.get("/get-product/:slug", getProductDetails);

router.get("/get-filtered-products", getFilteredProducts);
router.get("/get-filtered-shops", getFilteredShops);
router.get("/get-filtered-offers", getFilteredEvents);
router.get("/search-products", searchProducts);
router.get("/top-shops", topShops);
router.get("/get-seller-details/:id", getSellerDetails);
router.get("/get-seller-product/:shopId", getSellerProducts);
router.get("/get-seller-events/:shopId", getSellerEvents);
router.get("/is-following/:shopId", checkIsFollowing);
router.post("/follow-shop", isAuthenticated, followShop);
router.post("/unfollow-shop", isAuthenticated, unfollowShop);
router.post("/shop-visit", trackShopVisit);

export default router;