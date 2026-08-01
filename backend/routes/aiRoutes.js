import express from "express";
import {
  scamDetection,
  pricePrediction,
  reviewSummary,
  areaGuide,
  chatbot,
  imageAnalysis,
} from "../controllers/aiController.js";
import { optionalAuth } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";
import { aiLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

// Phase 8 hardening: every AI route gets the stricter aiLimiter (in
// addition to the general apiLimiter already applied globally in
// server.js), since these calls consume real Gemini API quota/cost.
router.use(aiLimiter);

// All AI routes are public (usable while browsing without an account), but
// optionalAuth attaches req.user when the requester is logged in so their
// usage gets tied to their account in AIHistory.
router.post("/scam-detection", optionalAuth, scamDetection);
router.post("/price-prediction", optionalAuth, pricePrediction);
router.post("/review-summary", optionalAuth, reviewSummary);
router.post("/area-guide", optionalAuth, areaGuide);
router.post("/chatbot", optionalAuth, chatbot);

// Accepts either multipart image files OR a JSON { imageUrls } body —
// multer only parses multipart requests and passes through JSON bodies
// untouched, so both modes can share this route.
router.post("/image-analysis", optionalAuth, upload.array("images", 10), imageAnalysis);

export default router;
