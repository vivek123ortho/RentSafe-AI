import asyncHandler from "express-async-handler";
import AIHistory from "../models/AIHistory.js";

// @desc    Get the logged-in user's medium/high scam-risk alerts, from
//          their own past AI scam-detection checks (Phase 5 data, read-only)
// @route   GET /api/ai-history/my-scam-alerts
// @access  Private
export const getMyScamAlerts = asyncHandler(async (req, res) => {
  const alerts = await AIHistory.find({
    user: req.user._id,
    feature: "scam_detection",
    success: true,
    "output.riskLevel": { $in: ["Medium", "High"] },
  })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate("property", "title city area");

  res.json({ success: true, alerts });
});
