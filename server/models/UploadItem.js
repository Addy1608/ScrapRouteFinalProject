const mongoose = require("mongoose");

const uploadItemSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    uploaderName: { type: String, default: "Unknown User" },
    uploaderEmail: { type: String, default: "", index: true },
    contactPhone: { type: String, default: "" },
    title: { type: String, default: "E-Waste Item" },
    category: { type: String, default: "" },
    model: { type: String, default: "" },
    purchaseYear: { type: Number, default: null },
    condition: {
      type: String,
      enum: ["poor", "average", "good", ""],
      default: "",
    },
    description: { type: String, default: "" },
    notes: { type: String, default: "" },
    pickupAddress: { type: String, default: "" },
    assignedAgentId: { type: String, default: "" },
    assignedAgentName: { type: String, default: "" },
    assignedAgentEmail: { type: String, default: "" },
    acceptedByVendorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    acceptedByVendorName: { type: String, default: "" },
    acceptedByVendorEmail: { type: String, default: "" },
    rejectedByVendors: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // Track which vendors rejected
    acceptedAt: { type: Date, default: null },
    rejectedAt: { type: Date, default: null },
    vendorStatus: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending"
    },
    scheduledAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    image: { type: String, required: true }, // primary thumbnail (first image); base64 or URL
    images: { type: [String], default: [] }, // all angles / sides (base64 or URLs)
    status: {
      type: String,
      enum: ["pending", "scheduled", "completed", "verified", "rejected"],
      default: "pending",
    },
    aiRiskLevel: { type: String, default: "" },
    aiRiskScore: { type: Number, default: null },
    aiPredictedPrice: { type: Number, default: null },
    aiSummary: { type: String, default: "" },
    aiInsightAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("UploadItem", uploadItemSchema);

