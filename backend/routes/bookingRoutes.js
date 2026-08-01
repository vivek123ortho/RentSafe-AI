import express from "express";
import { body } from "express-validator";
import {
  createBooking,
  getMyBookings,
  getOwnerBookings,
  updateBookingStatus,
  cancelBooking,
} from "../controllers/bookingController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";

const router = express.Router();

router.post(
  "/",
  protect,
  [
    body("propertyId").notEmpty().withMessage("propertyId is required"),
    body("visitDate").isISO8601().withMessage("visitDate must be a valid date"),
    body("visitTime").notEmpty().withMessage("visitTime is required"),
  ],
  validateRequest,
  createBooking
);

router.get("/my-bookings", protect, getMyBookings);
router.get("/owner/received", protect, authorize("owner", "admin"), getOwnerBookings);
router.put("/:id/status", protect, authorize("owner", "admin"), updateBookingStatus);
router.put("/:id/cancel", protect, cancelBooking);

export default router;
