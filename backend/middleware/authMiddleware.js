import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import User from "../models/User.js";

/**
 * Protects a route — requires a valid access token (from cookie or Bearer header).
 * Attaches the authenticated user to req.user.
 */
export const protect = asyncHandler(async (req, res, next) => {
  let token = req.cookies?.accessToken;

  // Fallback: allow Bearer token for mobile clients / API testing (e.g. Postman)
  if (!token && req.headers.authorization?.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    res.status(401);
    throw new Error("Not authorized, no token provided");
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      res.status(401);
      throw new Error("User no longer exists");
    }

    if (!user.isActive) {
      res.status(403);
      throw new Error("This account has been deactivated");
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401);
    throw new Error("Not authorized, token invalid or expired");
  }
});

/**
 * Restricts a route to specific roles.
 * Usage: router.delete('/:id', protect, authorize('admin'), deleteProperty)
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403);
      throw new Error(`Role '${req.user?.role}' is not authorized to access this resource`);
    }
    next();
  };
};

/**
 * Like `protect`, but never blocks the request — if a valid token is
 * present, req.user is attached; if not (or it's invalid/expired), the
 * request just continues with req.user left undefined. Used for routes
 * that should work for guests but still personalize/log activity for
 * logged-in users (e.g. Phase 5 AI features, usable while browsing without
 * an account, but tied to the user's history when they are logged in).
 */
export const optionalAuth = asyncHandler(async (req, res, next) => {
  let token = req.cookies?.accessToken;

  if (!token && req.headers.authorization?.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) return next();

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    // invalid/expired token — silently proceed as a guest rather than blocking
  }

  next();
});
