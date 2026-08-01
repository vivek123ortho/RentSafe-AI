import mongoose from "mongoose";

const aiHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null, // null for anonymous/guest AI usage (e.g. browsing without logging in)
    },
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      default: null,
    },
    feature: {
      type: String,
      enum: [
        "scam_detection",
        "price_prediction",
        "review_summary",
        "area_guide",
        "chatbot",
        "image_analysis",
      ],
      required: true,
      index: true,
    },
    input: {
      type: mongoose.Schema.Types.Mixed,
    },
    output: {
      type: mongoose.Schema.Types.Mixed,
    },
    success: {
      type: Boolean,
      default: true,
    },
    errorMessage: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

const AIHistory = mongoose.model("AIHistory", aiHistorySchema);
export default AIHistory;
