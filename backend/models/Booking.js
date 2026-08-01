import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true, // denormalized from property.owner at creation time for fast owner-side queries
    },
    visitDate: {
      type: Date,
      required: [true, "Visit date is required"],
    },
    visitTime: {
      type: String, // e.g. "14:30" — kept as a simple string, no timezone complexity needed for a local visit slot
      required: [true, "Visit time is required"],
    },
    message: {
      type: String,
      maxlength: 500,
      default: "",
    },
    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled", "completed"],
      default: "pending",
    },
  },
  { timestamps: true }
);

bookingSchema.index({ property: 1, visitDate: 1 });

const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;
