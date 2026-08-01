import express from "express";
import { query } from "express-validator";
import {
  createProperty,
  getProperties,
  getPropertyById,
  updateProperty,
  deleteProperty,
  deletePropertyImage,
  getMyProperties,
  getSearchSuggestions,
} from "../controllers/propertyController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";

const router = express.Router();

// ---------- Public ----------
router.get(
  "/",
  [
    query("minPrice").optional().isFloat({ min: 0 }).withMessage("minPrice must be a positive number"),
    query("maxPrice").optional().isFloat({ min: 0 }).withMessage("maxPrice must be a positive number"),
    query("bhk").optional().isInt({ min: 0 }).withMessage("bhk must be a non-negative integer"),
    query("page").optional().isInt({ min: 1 }).withMessage("page must be a positive integer"),
    query("limit").optional().isInt({ min: 1, max: 50 }).withMessage("limit must be between 1 and 50"),
    query("sort")
      .optional()
      .isIn(["newest", "oldest", "price_asc", "price_desc"])
      .withMessage("sort must be one of: newest, oldest, price_asc, price_desc"),
    query("propertyType")
      .optional()
      .isIn(["apartment", "independent_house", "villa", "pg", "studio", "other"])
      .withMessage("Invalid propertyType"),
  ],
  validateRequest,
  getProperties
);

// Phase 3: search-suggestions autocomplete. Two path segments, so this never
// collides with the single-segment "/:id" route below — order-independent.
router.get("/search/suggestions", getSearchSuggestions);

router.get("/:id", getPropertyById);

// ---------- Owner-only ----------
router.get("/owner/my-listings", protect, authorize("owner", "admin"), getMyProperties);

router.post(
  "/",
  protect,
  authorize("owner", "admin"),
  upload.array("images", 10),
  createProperty
);

router.put(
  "/:id",
  protect,
  authorize("owner", "admin"),
  upload.array("images", 10),
  updateProperty
);

router.delete("/:id/images/:publicId", protect, authorize("owner", "admin"), deletePropertyImage);
router.delete("/:id", protect, authorize("owner", "admin"), deleteProperty);

export default router;
