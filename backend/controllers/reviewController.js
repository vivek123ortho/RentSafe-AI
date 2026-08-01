import asyncHandler from "express-async-handler";
import Review from "../models/Review.js";
import Property from "../models/Property.js";
import { uploadMultipleToCloudinary } from "../services/cloudinaryService.js";
import { createAndEmitNotification } from "../services/notificationService.js";

const REPORT_THRESHOLD = 5; // auto-hide a review once this many users report it

// @desc    Create a review for a property
// @route   POST /api/review
// @access  Private
export const createReview = asyncHandler(async (req, res) => {
  const { propertyId, rating, comment } = req.body;

  if (!propertyId || !rating || !comment) {
    res.status(400);
    throw new Error("propertyId, rating, and comment are required");
  }

  const property = await Property.findById(propertyId);
  if (!property) {
    res.status(404);
    throw new Error("Property not found");
  }

  if (property.owner.toString() === req.user._id.toString()) {
    res.status(400);
    throw new Error("You cannot review your own property listing");
  }

  const existing = await Review.findOne({ property: propertyId, user: req.user._id });
  if (existing) {
    res.status(400);
    throw new Error("You have already reviewed this property. You can edit or delete your existing review.");
  }

  let images = [];
  if (req.files && req.files.length > 0) {
    try {
      images = await uploadMultipleToCloudinary(req.files, "rentsafe-ai/reviews");
    } catch (err) {
      res.status(502);
      throw new Error(`Failed to upload review images: ${err.message}`);
    }
  }

  let review;
  try {
    review = await Review.create({
      property: propertyId,
      user: req.user._id,
      rating,
      comment,
      images,
    });
  } catch (err) {
    // Race-condition safety net: the findOne() check above already catches
    // the common case, but two near-simultaneous submits could both pass it
    // before either insert completes. The compound unique index on
    // {property, user} would then reject the second insert with a raw
    // MongoDB duplicate-key error — this gives a clear, friendly message
    // instead of the generic "property already exists" the global error
    // handler would otherwise produce.
    if (err.code === 11000) {
      res.status(400);
      throw new Error("You have already reviewed this property. You can edit or delete your existing review.");
    }
    throw err;
  }

  await review.populate("user", "name avatar");

  // Best-effort notification to the property owner — never blocks the response
  try {
    await createAndEmitNotification({
      io: req.app.get("io"),
      recipient: property.owner,
      type: "review_added",
      title: "New review on your property",
      message: `${req.user.name} left a ${rating}-star review on "${property.title}"`,
      relatedProperty: property._id,
    });
  } catch (err) {
    console.warn("Failed to send review notification:", err.message);
  }

  res.status(201).json({ success: true, message: "Review submitted", review });
});

// @desc    Get all reviews for a property, plus rating summary
// @route   GET /api/review/property/:propertyId
// @access  Public
export const getPropertyReviews = asyncHandler(async (req, res) => {
  const { propertyId } = req.params;

  const reviews = await Review.find({ property: propertyId, isHidden: false })
    .populate("user", "name avatar")
    .sort({ createdAt: -1 });

  const totalReviews = reviews.length;
  const averageRating = totalReviews > 0
    ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1))
    : 0;

  const ratingBreakdown = [5, 4, 3, 2, 1].reduce((acc, star) => {
    acc[star] = reviews.filter((r) => r.rating === star).length;
    return acc;
  }, {});

  res.json({
    success: true,
    reviews,
    summary: { totalReviews, averageRating, ratingBreakdown },
  });
});

// @desc    Toggle like on a review
// @route   PUT /api/review/:id/like
// @access  Private
export const toggleLikeReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    res.status(404);
    throw new Error("Review not found");
  }

  const userId = req.user._id.toString();
  const alreadyLiked = review.likes.some((id) => id.toString() === userId);

  if (alreadyLiked) {
    review.likes = review.likes.filter((id) => id.toString() !== userId);
  } else {
    review.likes.push(req.user._id);
  }

  await review.save();
  res.json({ success: true, liked: !alreadyLiked, likeCount: review.likes.length });
});

// @desc    Report a review as fake/inappropriate
// @route   POST /api/review/:id/report
// @access  Private
export const reportReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    res.status(404);
    throw new Error("Review not found");
  }

  const userId = req.user._id.toString();
  if (review.reportedBy.some((id) => id.toString() === userId)) {
    res.status(400);
    throw new Error("You have already reported this review");
  }

  review.reportedBy.push(req.user._id);
  review.reportCount += 1;

  if (review.reportCount >= REPORT_THRESHOLD) {
    review.isHidden = true;
  }

  await review.save();
  res.json({ success: true, message: "Review reported. Thank you for helping keep listings trustworthy." });
});

// @desc    Delete a review (own review or admin)
// @route   DELETE /api/review/:id
// @access  Private
export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    res.status(404);
    throw new Error("Review not found");
  }

  if (review.user.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    res.status(403);
    throw new Error("You are not authorized to delete this review");
  }

  await review.deleteOne();
  res.json({ success: true, message: "Review deleted" });
});
