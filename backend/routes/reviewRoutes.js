import express from "express";
import { body } from "express-validator";
import {
  createReview,
  getPropertyReviews,
  toggleLikeReview,
  reportReview,
  deleteReview,
} from "../controllers/reviewController.js";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";

const router = express.Router();

router.get("/property/:propertyId", getPropertyReviews);

router.post(
  "/",
  protect,
  upload.array("images", 5),
  [
    body("propertyId").notEmpty().withMessage("propertyId is required"),
    body("rating").isInt({ min: 1, max: 5 }).withMessage("rating must be between 1 and 5"),
    body("comment").trim().notEmpty().withMessage("comment is required"),
  ],
  validateRequest,
  createReview
);

router.put("/:id/like", protect, toggleLikeReview);
router.post("/:id/report", protect, reportReview);
router.delete("/:id", protect, deleteReview);

export default router;
