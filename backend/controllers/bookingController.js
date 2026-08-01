import asyncHandler from "express-async-handler";
import Booking from "../models/Booking.js";
import Property from "../models/Property.js";
import { createAndEmitNotification } from "../services/notificationService.js";
import { sendBookingRequestEmail } from "../utils/sendEmail.js";

// @desc    Request a property visit
// @route   POST /api/booking
// @access  Private
export const createBooking = asyncHandler(async (req, res) => {
  const { propertyId, visitDate, visitTime, message } = req.body;

  if (!propertyId || !visitDate || !visitTime) {
    res.status(400);
    throw new Error("propertyId, visitDate, and visitTime are required");
  }

  const property = await Property.findById(propertyId).populate("owner", "name email");
  if (!property) {
    res.status(404);
    throw new Error("Property not found");
  }

  if (property.owner._id.toString() === req.user._id.toString()) {
    res.status(400);
    throw new Error("You cannot book a visit to your own property");
  }

  const booking = await Booking.create({
    property: propertyId,
    student: req.user._id,
    owner: property.owner._id,
    visitDate,
    visitTime,
    message: message || "",
  });

  await booking.populate("property", "title address city area");

  // Best-effort: in-app notification (real-time via Socket.io) + email — neither blocks the response
  try {
    await createAndEmitNotification({
      io: req.app.get("io"),
      recipient: property.owner._id,
      type: "booking_requested",
      title: "New visit request",
      message: `${req.user.name} requested a visit to "${property.title}" on ${new Date(visitDate).toLocaleDateString()} at ${visitTime}`,
      relatedProperty: property._id,
      relatedBooking: booking._id,
    });
  } catch (err) {
    console.warn("Failed to send booking notification:", err.message);
  }

  try {
    await sendBookingRequestEmail(property.owner.email, property.owner.name, {
      studentName: req.user.name,
      propertyTitle: property.title,
      visitDate,
      visitTime,
    });
  } catch (err) {
    console.warn("Failed to send booking email:", err.message);
  }

  res.status(201).json({ success: true, message: "Visit request sent to the owner", booking });
});

// @desc    Get the logged-in student's own bookings
// @route   GET /api/booking/my-bookings
// @access  Private
export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ student: req.user._id })
    .populate("property", "title address city area images")
    .populate("owner", "name phone email")
    .sort({ createdAt: -1 });

  res.json({ success: true, bookings });
});

// @desc    Get booking requests received across all of the owner's properties
// @route   GET /api/booking/owner/received
// @access  Private (owner/admin)
export const getOwnerBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ owner: req.user._id })
    .populate("property", "title address city area images")
    .populate("student", "name phone email")
    .sort({ createdAt: -1 });

  res.json({ success: true, bookings });
});

// @desc    Owner updates a booking's status (confirm/cancel/complete)
// @route   PUT /api/booking/:id/status
// @access  Private (property owner or admin)
export const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowedStatuses = ["confirmed", "cancelled", "completed"];

  if (!allowedStatuses.includes(status)) {
    res.status(400);
    throw new Error(`status must be one of: ${allowedStatuses.join(", ")}`);
  }

  const booking = await Booking.findById(req.params.id).populate("property", "title");
  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }

  if (booking.owner.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    res.status(403);
    throw new Error("You are not authorized to update this booking");
  }

  booking.status = status;
  await booking.save();

  try {
    await createAndEmitNotification({
      io: req.app.get("io"),
      recipient: booking.student,
      type: "booking_status_changed",
      title: "Visit request update",
      message: `Your visit request for "${booking.property.title}" was ${status}`,
      relatedProperty: booking.property._id,
      relatedBooking: booking._id,
    });
  } catch (err) {
    console.warn("Failed to send booking status notification:", err.message);
  }

  res.json({ success: true, message: `Booking ${status}`, booking });
});

// @desc    Student cancels their own pending/confirmed booking
// @route   PUT /api/booking/:id/cancel
// @access  Private (the student who made the booking)
export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    res.status(404);
    throw new Error("Booking not found");
  }

  if (booking.student.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("You can only cancel your own bookings");
  }

  if (!["pending", "confirmed"].includes(booking.status)) {
    res.status(400);
    throw new Error(`Cannot cancel a booking that is already ${booking.status}`);
  }

  booking.status = "cancelled";
  await booking.save();

  res.json({ success: true, message: "Booking cancelled", booking });
});
