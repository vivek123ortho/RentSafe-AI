import asyncHandler from "express-async-handler";
import Property from "../models/Property.js";
import { uploadMultipleToCloudinary, deleteFromCloudinary } from "../services/cloudinaryService.js";

// @desc    Create a new property listing
// @route   POST /api/property
// @access  Private (owner only)
export const createProperty = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    price,
    deposit,
    address,
    city,
    state,
    area,
    propertyType,
    latitude,
    longitude,
    bhk,
    bedrooms,
    bathrooms,
    roomSizeSqft,
    genderPreference,
    amenities,
    nearby,
    availableFrom,
  } = req.body;

  if (!title || !description || !price || !deposit || !address || !city || !area) {
    res.status(400);
    throw new Error("Please fill in all required property fields");
  }

  if (!latitude || !longitude) {
    res.status(400);
    throw new Error("Property location (latitude/longitude) is required");
  }

  let images = [];
  if (req.files && req.files.length > 0) {
    images = await uploadMultipleToCloudinary(req.files);
  }

  const property = await Property.create({
    owner: req.user._id,
    title,
    description,
    price,
    deposit,
    address,
    city,
    state,
    area,
    propertyType,
    location: {
      type: "Point",
      coordinates: [parseFloat(longitude), parseFloat(latitude)], // GeoJSON: [lng, lat]
    },
    images,
    bhk,
    bedrooms,
    bathrooms,
    roomSizeSqft,
    genderPreference,
    // amenities/nearby may arrive as JSON strings from multipart form-data
    amenities: typeof amenities === "string" ? JSON.parse(amenities) : amenities,
    nearby: typeof nearby === "string" ? JSON.parse(nearby) : nearby,
    availableFrom,
  });

  res.status(201).json({ success: true, message: "Property listed successfully", property });
});

// Allow-list of amenity keys that can be filtered on — prevents arbitrary
// field injection via the amenities query param (e.g. ?amenities=owner.password)
const FILTERABLE_AMENITIES = ["parking", "petFriendly", "wifi", "powerBackup", "lift", "security"];

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
};

// @desc    Get all properties with advanced search, filters, sorting, pagination
// @route   GET /api/property
// @access  Public
// Query params (all optional): city, state, area, minPrice, maxPrice, propertyType,
// bhk, amenities (comma-separated), search, sort (newest|oldest|price_asc|price_desc), page, limit
export const getProperties = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);
  const skip = (page - 1) * limit;

  const { city, state, area, minPrice, maxPrice, propertyType, bhk, amenities, search, sort } = req.query;

  const query = { isActive: true };

  if (city) query.city = { $regex: city, $options: "i" };
  if (state) query.state = { $regex: state, $options: "i" };
  if (area) query.area = { $regex: area, $options: "i" };
  if (propertyType) query.propertyType = propertyType;

  if (bhk !== undefined && bhk !== "") {
    const bhkNum = Number(bhk);
    if (!Number.isNaN(bhkNum)) query.bhk = bhkNum;
  }

  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice && !Number.isNaN(Number(minPrice))) query.price.$gte = Number(minPrice);
    if (maxPrice && !Number.isNaN(Number(maxPrice))) query.price.$lte = Number(maxPrice);
    if (Object.keys(query.price).length === 0) delete query.price;
  }

  if (amenities) {
    const requested = String(amenities)
      .split(",")
      .map((a) => a.trim())
      .filter((a) => FILTERABLE_AMENITIES.includes(a));
    requested.forEach((key) => {
      query[`amenities.${key}`] = true;
    });
  }

  if (search && String(search).trim()) {
    query.$text = { $search: String(search).trim() };
  }

  const sortOption = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;

  const [properties, total] = await Promise.all([
    Property.find(query)
      .populate("owner", "name email phone avatar")
      .sort(sortOption)
      .skip(skip)
      .limit(limit),
    Property.countDocuments(query),
  ]);

  res.json({
    success: true,
    properties,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// @desc    Autocomplete-style search suggestions (cities, areas, matching titles)
// @route   GET /api/property/search/suggestions?q=...
// @access  Public
export const getSearchSuggestions = asyncHandler(async (req, res) => {
  const q = String(req.query.q || "").trim();

  if (q.length < 1) {
    return res.json({ success: true, suggestions: [] });
  }

  const regex = { $regex: q, $options: "i" };

  const [cities, areas, titledProperties] = await Promise.all([
    Property.distinct("city", { isActive: true, city: regex }),
    Property.distinct("area", { isActive: true, area: regex }),
    Property.find({ isActive: true, title: regex }).select("title city").limit(5),
  ]);

  const suggestions = [
    ...cities.slice(0, 4).map((value) => ({ type: "city", value })),
    ...areas.slice(0, 4).map((value) => ({ type: "area", value })),
    ...titledProperties.map((p) => ({ type: "property", value: p.title, propertyId: p._id, city: p.city })),
  ];

  res.json({ success: true, suggestions });
});

// @desc    Get single property by ID (increments view count)
// @route   GET /api/property/:id
// @access  Public
export const getPropertyById = asyncHandler(async (req, res) => {
  const property = await Property.findByIdAndUpdate(
    req.params.id,
    { $inc: { views: 1 } },
    { new: true }
  ).populate("owner", "name email phone avatar createdAt");

  if (!property || !property.isActive) {
    res.status(404);
    throw new Error("Property not found");
  }

  res.json({ success: true, property });
});

// @desc    Update a property (owner of the listing only)
// @route   PUT /api/property/:id
// @access  Private (owner)
export const updateProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);

  if (!property) {
    res.status(404);
    throw new Error("Property not found");
  }

  if (property.owner.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    res.status(403);
    throw new Error("You are not authorized to update this property");
  }

  const updatableFields = [
    "title", "description", "price", "deposit", "address", "city", "state", "area", "propertyType",
    "bhk", "bedrooms", "bathrooms", "roomSizeSqft", "genderPreference",
    "availability", "availableFrom",
  ];

  updatableFields.forEach((field) => {
    if (req.body[field] !== undefined) property[field] = req.body[field];
  });

  if (req.body.amenities) {
    property.amenities = typeof req.body.amenities === "string"
      ? JSON.parse(req.body.amenities)
      : req.body.amenities;
  }

  if (req.body.nearby) {
    property.nearby = typeof req.body.nearby === "string"
      ? JSON.parse(req.body.nearby)
      : req.body.nearby;
  }

  if (req.body.latitude && req.body.longitude) {
    property.location = {
      type: "Point",
      coordinates: [parseFloat(req.body.longitude), parseFloat(req.body.latitude)],
    };
  }

  // Append any newly uploaded images (existing ones are kept unless explicitly removed)
  if (req.files && req.files.length > 0) {
    const newImages = await uploadMultipleToCloudinary(req.files);
    property.images.push(...newImages);
  }

  await property.save();

  res.json({ success: true, message: "Property updated successfully", property });
});

// @desc    Remove a specific image from a property
// @route   DELETE /api/property/:id/images/:publicId
// @access  Private (owner)
export const deletePropertyImage = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);

  if (!property) {
    res.status(404);
    throw new Error("Property not found");
  }

  if (property.owner.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    res.status(403);
    throw new Error("You are not authorized to modify this property");
  }

  const { publicId } = req.params;
  await deleteFromCloudinary(publicId);
  property.images = property.images.filter((img) => img.publicId !== publicId);
  await property.save();

  res.json({ success: true, message: "Image removed", property });
});

// @desc    Delete (soft-delete) a property
// @route   DELETE /api/property/:id
// @access  Private (owner)
export const deleteProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);

  if (!property) {
    res.status(404);
    throw new Error("Property not found");
  }

  if (property.owner.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    res.status(403);
    throw new Error("You are not authorized to delete this property");
  }

  // Soft delete — keeps historical data (bookings, reviews) intact, just hides it from listings
  property.isActive = false;
  await property.save();

  res.json({ success: true, message: "Property removed" });
});

// @desc    Get all properties belonging to the logged-in owner
// @route   GET /api/property/owner/my-listings
// @access  Private (owner)
export const getMyProperties = asyncHandler(async (req, res) => {
  const properties = await Property.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, properties });
});
