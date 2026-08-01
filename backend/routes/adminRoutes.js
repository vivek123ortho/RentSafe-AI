import express from "express";
import {
  getAllUsers,
  updateUserStatus,
  getAllPropertiesAdmin,
  toggleVerifyProperty,
  getAllReviewsAdmin,
  deleteReviewAdmin,
  unhideReview,
} from "../controllers/adminController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("admin")); // every route below requires an admin

router.get("/users", getAllUsers);
router.put("/users/:id/status", updateUserStatus);

router.get("/properties", getAllPropertiesAdmin);
router.put("/properties/:id/verify", toggleVerifyProperty);

router.get("/reviews", getAllReviewsAdmin);
router.delete("/reviews/:id", deleteReviewAdmin);
router.put("/reviews/:id/unhide", unhideReview);

export default router;
