import asyncHandler from "express-async-handler";
import Favorite from "../models/Favorite.js";
import Property from "../models/Property.js";

// @desc    Toggle a property as favorited/unfavorited for the logged-in user
// @route   PUT /api/favorite/:propertyId
// @access  Private
export const toggleFavorite = asyncHandler(async (req, res) => {
  const { propertyId } = req.params;

  const property = await Property.findById(propertyId);
  if (!property) {
    res.status(404);
    throw new Error("Property not found");
  }

  const existing = await Favorite.findOne({ user: req.user._id, property: propertyId });

  if (existing) {
    await existing.deleteOne();
    return res.json({ success: true, favorited: false, message: "Removed from saved properties" });
  }

  await Favorite.create({ user: req.user._id, property: propertyId });
  res.json({ success: true, favorited: true, message: "Added to saved properties" });
});

// @desc    Get all of the logged-in user's saved properties
// @route   GET /api/favorite
// @access  Private
export const getMyFavorites = asyncHandler(async (req, res) => {
  const favorites = await Favorite.find({ user: req.user._id })
    .populate({
      path: "property",
      populate: { path: "owner", select: "name email phone avatar" },
    })
    .sort({ createdAt: -1 });

  // A favorited property could have since been deleted (soft-delete via
  // isActive:false, or genuinely missing) — filter those out defensively
  // rather than showing broken cards.
  const validFavorites = favorites.filter((f) => f.property && f.property.isActive);

  res.json({
    success: true,
    favorites: validFavorites.map((f) => ({ favoriteId: f._id, ...f.property.toObject() })),
  });
});

// @desc    Get the set of property IDs the logged-in user has favorited
//          (used by the frontend to show filled/outline heart icons in bulk
//          across a list of properties without an N+1 request pattern)
// @route   GET /api/favorite/ids
// @access  Private
export const getMyFavoriteIds = asyncHandler(async (req, res) => {
  const favorites = await Favorite.find({ user: req.user._id }).select("property");
  res.json({ success: true, propertyIds: favorites.map((f) => f.property.toString()) });
});
