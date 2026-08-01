import rateLimit from "express-rate-limit";

/**
 * General API limiter - applied globally
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // limit each IP to 300 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests, please try again later.",
  },
});

/**
 * Stricter limiter for auth routes (login/signup) to prevent brute-force
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many auth attempts, please try again later.",
  },
});

/**
 * Limiter for AI routes (Phase 8 hardening). Each call consumes real Gemini
 * API quota/cost, so these get a tighter per-IP budget than general API
 * traffic — generous enough for normal browsing (running scam detection or
 * price prediction while viewing a few listings), but protective against a
 * script hammering the AI endpoints.
 */
export const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI requests — please wait a few minutes and try again.",
  },
});
