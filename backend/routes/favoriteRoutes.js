import express from "express";
import { toggleFavorite, getMyFavorites, getMyFavoriteIds } from "../controllers/favoriteController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, getMyFavorites);
router.get("/ids", protect, getMyFavoriteIds);
router.put("/:propertyId", protect, toggleFavorite);

export default router;
