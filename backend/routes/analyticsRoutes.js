import express from "express";
import { getOwnerAnalytics, getAdminAnalytics } from "../controllers/analyticsController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/owner", protect, authorize("owner", "admin"), getOwnerAnalytics);
router.get("/admin", protect, authorize("admin"), getAdminAnalytics);

export default router;
