import asyncHandler from "express-async-handler";
import { geocodeAddress, reverseGeocode, getNearbyPlaces, VALID_CATEGORIES } from "../services/mapService.js";

// @desc    Forward geocode a free-text address into lat/lng candidates
// @route   GET /api/map/geocode?address=...
// @access  Public
export const geocode = asyncHandler(async (req, res) => {
  const { address } = req.query;

  if (!address || !address.trim()) {
    res.status(400);
    throw new Error("Address query parameter is required");
  }

  const results = await geocodeAddress(address.trim());
  res.json({ success: true, results });
});

// @desc    Reverse geocode lat/lng into a readable address
// @route   GET /api/map/reverse?lat=...&lon=...
// @access  Public
export const reverse = asyncHandler(async (req, res) => {
  const { lat, lon } = req.query;

  const latNum = parseFloat(lat);
  const lonNum = parseFloat(lon);

  if (Number.isNaN(latNum) || Number.isNaN(lonNum)) {
    res.status(400);
    throw new Error("Valid lat and lon query parameters are required");
  }

  const result = await reverseGeocode(latNum, lonNum);
  res.json({ success: true, ...result });
});

// @desc    Get nearby places (hospitals, colleges, metro, etc.) around a point
// @route   GET /api/map/nearby?lat=...&lon=...&radius=...&categories=...
// @access  Public
export const nearby = asyncHandler(async (req, res) => {
  const { lat, lon, radius, categories } = req.query;

  const latNum = parseFloat(lat);
  const lonNum = parseFloat(lon);

  if (Number.isNaN(latNum) || Number.isNaN(lonNum)) {
    res.status(400);
    throw new Error("Valid lat and lon query parameters are required");
  }

  const radiusNum = radius ? Math.min(Math.max(parseInt(radius), 100), 5000) : 1500;

  const requestedCategories = categories
    ? categories.split(",").map((c) => c.trim()).filter((c) => VALID_CATEGORIES.includes(c))
    : VALID_CATEGORIES;

  // getNearbyPlaces already catches its own recoverable failures internally
  // and resolves to [] rather than throwing. This try/catch is a second,
  // defensive layer: even if something truly unexpected slips through, the
  // nearby endpoint must never 500 just because no places were found —
  // it degrades to an empty list instead.
  try {
    const places = await getNearbyPlaces(latNum, lonNum, radiusNum, requestedCategories);
    res.json({ success: true, places });
  } catch (err) {
    console.warn("Unexpected error in nearby places lookup:", err.message);
    res.json({ success: true, places: [] });
  }
});
