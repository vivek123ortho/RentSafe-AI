import asyncHandler from "express-async-handler";
import User from "../models/User.js";
import Property from "../models/Property.js";
import Review from "../models/Review.js";

// @desc    Get all users (paginated, optional search by name/email)
// @route   GET /api/admin/users
// @access  Private (admin)
export const getAllUsers = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const query = {};
  if (req.query.search) {
    query.$or = [
      { name: { $regex: req.query.search, $options: "i" } },
      { email: { $regex: req.query.search, $options: "i" } },
    ];
  }
  if (req.query.role) query.role = req.query.role;

  const [users, total] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(query),
  ]);

  res.json({
    success: true,
    users,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

// @desc    Activate/deactivate a user account
// @route   PUT /api/admin/users/:id/status
// @access  Private (admin)
export const updateUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;

  if (typeof isActive !== "boolean") {
    res.status(400);
    throw new Error("isActive must be a boolean");
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  if (user._id.toString() === req.user._id.toString()) {
    res.status(400);
    throw new Error("You cannot deactivate your own admin account");
  }

  user.isActive = isActive;
  await user.save();

  res.json({ success: true, message: `User ${isActive ? "activated" : "deactivated"}`, user });
});

// @desc    Get all properties for admin moderation (includes inactive)
// @route   GET /api/admin/properties
// @access  Private (admin)
export const getAllPropertiesAdmin = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const query = {};
  if (req.query.search) {
    query.title = { $regex: req.query.search, $options: "i" };
  }
  if (req.query.status === "active") query.isActive = true;
  if (req.query.status === "inactive") query.isActive = false;
  if (req.query.status === "unverified") query.isVerified = false;

  const [properties, total] = await Promise.all([
    Property.find(query).populate("owner", "name email").sort({ createdAt: -1 }).skip(skip).limit(limit),
    Property.countDocuments(query),
  ]);

  res.json({
    success: true,
    properties,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

// @desc    Approve/toggle a property's verification badge
// @route   PUT /api/admin/properties/:id/verify
// @access  Private (admin)
export const toggleVerifyProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);
  if (!property) {
    res.status(404);
    throw new Error("Property not found");
  }

  property.isVerified = !property.isVerified;
  await property.save();

  res.json({
    success: true,
    message: `Property ${property.isVerified ? "verified" : "unverified"}`,
    property,
  });
});

// @desc    Get all reviews for moderation (includes hidden/reported ones)
// @route   GET /api/admin/reviews
// @access  Private (admin)
export const getAllReviewsAdmin = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const query = {};
  if (req.query.reported === "true") query.reportCount = { $gt: 0 };

  const [reviews, total] = await Promise.all([
    Review.find(query)
      .populate("user", "name email")
      .populate("property", "title")
      .sort({ reportCount: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(query),
  ]);

  res.json({
    success: true,
    reviews,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

// @desc    Admin removes a review (moderation)
// @route   DELETE /api/admin/reviews/:id
// @access  Private (admin)
export const deleteReviewAdmin = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    res.status(404);
    throw new Error("Review not found");
  }

  await review.deleteOne();
  res.json({ success: true, message: "Review removed" });
});

// @desc    Admin unhides a review that was auto-hidden or manually hidden
// @route   PUT /api/admin/reviews/:id/unhide
// @access  Private (admin)
export const unhideReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    res.status(404);
    throw new Error("Review not found");
  }

  review.isHidden = false;
  review.reportCount = 0;
  review.reportedBy = [];
  await review.save();

  res.json({ success: true, message: "Review restored", review });
});
