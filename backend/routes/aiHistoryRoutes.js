import express from "express";
import { getMyScamAlerts } from "../controllers/aiHistoryController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/my-scam-alerts", protect, getMyScamAlerts);

export default router;
