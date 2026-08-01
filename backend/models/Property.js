import mongoose from "mongoose";

const propertySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      maxlength: 3000,
    },
    price: {
      type: Number,
      required: [true, "Monthly rent is required"],
      min: 0,
    },
    deposit: {
      type: Number,
      required: [true, "Security deposit is required"],
      min: 0,
    },
    address: {
      type: String,
      required: [true, "Address is required"],
    },
    city: {
      type: String,
      required: [true, "City is required"],
      index: true,
    },
    state: {
      // Optional — added in Phase 3 for state-level filtering. Existing
      // Phase 2 documents simply won't have this field, which is fine
      // since it's not required and filters treat it as "unset" for them.
      type: String,
      trim: true,
      index: true,
    },
    area: {
      type: String,
      required: [true, "Area/locality is required"],
      index: true,
    },
    propertyType: {
      // Optional — added in Phase 3 for property-type filtering.
      type: String,
      enum: ["apartment", "independent_house", "villa", "pg", "studio", "other"],
      default: "apartment",
      index: true,
    },
    location: {
      // GeoJSON point — enables MongoDB geospatial queries ($near) for "properties near me"
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        // [longitude, latitude] — GeoJSON order, NOT lat/lng
        type: [Number],
        required: true,
      },
    },
    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String, required: true }, // Cloudinary public_id, needed to delete later
      },
    ],
    bhk: {
      type: Number, // 1, 2, 3... (0 = studio/1RK)
      required: true,
    },
    bedrooms: { type: Number, required: true, min: 0 },
    bathrooms: { type: Number, required: true, min: 0 },
    roomSizeSqft: { type: Number, min: 0 },
    genderPreference: {
      type: String,
      enum: ["male", "female", "any"],
      default: "any",
    },
    amenities: {
      furnished: { type: String, enum: ["furnished", "semi-furnished", "unfurnished"], default: "unfurnished" },
      parking: { type: Boolean, default: false },
      petFriendly: { type: Boolean, default: false },
      wifi: { type: Boolean, default: false },
      waterSupply: { type: String, enum: ["24x7", "limited", "tanker"], default: "24x7" },
      powerBackup: { type: Boolean, default: false },
      lift: { type: Boolean, default: false },
      security: { type: Boolean, default: false },
    },
    nearby: {
      college: { type: Boolean, default: false },
      metro: { type: Boolean, default: false },
      busStop: { type: Boolean, default: false },
    },
    availability: {
      type: String,
      enum: ["available", "rented", "coming_soon"],
      default: "available",
    },
    availableFrom: {
      type: Date,
      default: Date.now,
    },
    isVerified: {
      type: Boolean,
      default: false, // set true by admin after manual/AI verification (Phase 5 hooks into this)
    },
    safetyScore: {
      type: Number, // 0-100, populated by AI scam-detection (Phase 5)
      default: null,
    },
    views: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true, // soft delete / owner can deactivate a listing
    },
  },
  { timestamps: true }
);

// Geospatial index — required for $near / $geoWithin queries (map + "nearby" search, Phase 3/4)
propertySchema.index({ location: "2dsphere" });

// Compound index for common filter combos (city + price range is the most frequent query)
propertySchema.index({ city: 1, price: 1 });

// Phase 3: full-text search across the fields users actually search by
propertySchema.index({ title: "text", description: "text", city: "text", area: "text" });

// Phase 3: bhk is a very common filter, indexed for fast lookups on large datasets
propertySchema.index({ bhk: 1 });

const Property = mongoose.model("Property", propertySchema);
export default Property;
