import crypto from "crypto";
import asyncHandler from "express-async-handler";
import User from "../models/User.js";
import {
  generateAccessToken,
  generateRefreshToken,
  setAuthCookies,
  clearAuthCookies,
} from "../utils/generateToken.js";
import { sendVerificationEmail, sendPasswordResetEmail } from "../utils/sendEmail.js";

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error("Name, email, and password are required");
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    res.status(400);
    throw new Error("An account with this email already exists");
  }

  const user = await User.create({
    name,
    email,
    password,
    role: ["student", "owner"].includes(role) ? role : "student", // admin can never self-register
  });

  // Generate + email verification link
  const verificationToken = user.generateEmailVerificationToken();
  await user.save({ validateBeforeSave: false });

  const verifyUrl = `${CLIENT_URL}/verify-email/${verificationToken}`;

  try {
    await sendVerificationEmail(user.email, user.name, verifyUrl);
  } catch (err) {
    // Don't fail signup if email sending fails — user can request a resend later
    console.error("Failed to send verification email:", err.message);
  }

  res.status(201).json({
    success: true,
    message: "Account created. Please check your email to verify your account.",
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

// @desc    Verify email
// @route   GET /api/auth/verify-email/:token
// @access  Public
export const verifyEmail = asyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

  const user = await User.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpires: { $gt: Date.now() },
  });

  if (!user) {
    res.status(400);
    throw new Error("Verification link is invalid or has expired");
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

  res.json({ success: true, message: "Email verified successfully. You can now log in." });
});

// @desc    Login
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required");
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");

  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  if (!user.isActive) {
    res.status(403);
    throw new Error("This account has been deactivated. Contact support.");
  }

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  setAuthCookies(res, accessToken, refreshToken);

  res.json({
    success: true,
    message: "Login successful",
    user,
    accessToken, // also returned in body for mobile/non-cookie clients
  });
});

// @desc    Logout
// @route   POST /api/auth/logout
// @access  Private
export const logout = asyncHandler(async (req, res) => {
  clearAuthCookies(res);
  res.json({ success: true, message: "Logged out successfully" });
});

// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});

// @desc    Forgot password - sends reset link
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email?.toLowerCase() });

  // Always respond the same way whether or not the user exists — prevents email enumeration
  const genericMessage = "If an account with that email exists, a reset link has been sent.";

  if (!user) {
    return res.json({ success: true, message: genericMessage });
  }

  const resetToken = user.generatePasswordResetToken();
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${CLIENT_URL}/reset-password/${resetToken}`;

  try {
    await sendPasswordResetEmail(user.email, user.name, resetUrl);
  } catch (err) {
    console.error("Failed to send reset email:", err.message);

    if (process.env.NODE_ENV === "production") {
      // In production, a failed email send means the user has no way to
      // get their reset link, so the token is cleared and a real error is
      // returned — there's nothing safe to fall back to here.
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save({ validateBeforeSave: false });
      res.status(500);
      throw new Error("Could not send reset email, please try again later");
    }

    // In development, email is often not configured yet (see the Phase 1
    // setup notes in the README) — rather than destroying the token and
    // making the entire forgot-password flow untestable locally, log the
    // reset URL to the server console so it can still be used manually.
    // This is safe ONLY because it's gated behind NODE_ENV !== "production".
    console.warn(
      `\n📧 Email not configured — here is the reset link for local testing:\n${resetUrl}\n`
    );
  }

  res.json({ success: true, message: genericMessage });
});

// @desc    Reset password
// @route   POST /api/auth/reset-password/:token
// @access  Public
export const resetPassword = asyncHandler(async (req, res) => {
  const { password } = req.body;

  if (!password || password.length < 8) {
    res.status(400);
    throw new Error("Password must be at least 8 characters");
  }

  const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() },
  });

  if (!user) {
    res.status(400);
    throw new Error("Reset link is invalid or has expired");
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({ success: true, message: "Password reset successful. Please log in." });
});

// @desc    Google OAuth callback - issues JWT and redirects to frontend
// @route   GET /api/auth/google/callback
// @access  Public (via Passport)
export const googleCallback = asyncHandler(async (req, res) => {
  const user = req.user; // set by Passport after successful Google auth

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  setAuthCookies(res, accessToken, refreshToken);

  // Redirect back to frontend; cookies are already set
  res.redirect(`${CLIENT_URL}/oauth-success`);
});
