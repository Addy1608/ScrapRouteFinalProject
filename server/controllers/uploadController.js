const mongoose = require("mongoose");
const UploadItem = require("../models/UploadItem");
const User = require("../models/User");

const escapeRegExp = (value = "") => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function buildAiInsight(item) {
  const cond = String(item.condition || "").toLowerCase();
  const catRaw = String(item.category || "other").toLowerCase();
  const year = Number(item.purchaseYear) || new Date().getFullYear() - 3;
  const age = Math.max(0, new Date().getFullYear() - year);

  let riskScore = 25;
  if (cond === "poor") riskScore += 28;
  else if (cond === "average") riskScore += 12;
  if (["battery", "fridge", "cpu"].some((k) => catRaw.includes(k))) riskScore += 18;
  else if (catRaw.includes("mobile") || catRaw.includes("laptop")) riskScore += 8;
  if (age >= 10) riskScore += 15;
  else if (age >= 6) riskScore += 8;

  riskScore = Math.min(100, Math.max(0, Math.round(riskScore)));

  let riskLevel = "low";
  if (riskScore >= 68) riskLevel = "high";
  else if (riskScore >= 42) riskLevel = "medium";

  const baseMap = {
    laptop: 8500,
    mobile: 3200,
    monitor: 4200,
    fridge: 6000,
    cpu: 5000,
    battery: 800,
    charger: 400,
    keyboard: 900,
    mouse: 350,
    other: 2000,
  };
  let base = 2000;
  for (const [k, v] of Object.entries(baseMap)) {
    if (catRaw.includes(k)) {
      base = v;
      break;
    }
  }

  let dep = 1;
  if (cond === "poor") dep *= 0.35;
  else if (cond === "average") dep *= 0.65;
  else dep *= 0.9;

  dep *= Math.max(0.45, 1 - age * 0.04);
  const predictedPrice = Math.max(50, Math.round(base * dep));

  const summary = `Estimated recycling value for ${item.category || "item"} (${age}y old, ${cond || "unknown"} condition). Risk score reflects hazardous materials, wear, and category.`;

  return {
    riskLevel,
    riskScore,
    predictedPrice,
    summary,
  };
}

// @desc    Save uploaded e-waste item
// @route   POST /api/uploads
const createUpload = async (req, res) => {
  try {
    const {
      userId,
      uploaderName,
      uploaderEmail,
      title,
      category,
      model,
      purchaseYear,
      condition,
      description,
      notes,
      image,
      images,
      pickupAddress,
      contactPhone,
    } = req.body;

    const imageList = Array.isArray(images)
      ? images.filter((x) => typeof x === "string" && x.trim().length > 0)
      : [];
    if (imageList.length === 0 && typeof image === "string" && image.trim()) {
      imageList.push(image.trim());
    }

    if (imageList.length === 0) {
      return res.status(400).json({ message: "At least one image is required" });
    }

    const item = await UploadItem.create({
      userId: mongoose.Types.ObjectId.isValid(userId) ? userId : null,
      uploaderName: uploaderName || "Unknown User",
      uploaderEmail: uploaderEmail || "",
      title: title || "E-Waste Item",
      category: category || "",
      model: model || "",
      purchaseYear: purchaseYear || null,
      condition: String(condition || "").toLowerCase(),
      description: description || "",
      notes: notes || "",
      pickupAddress: typeof pickupAddress === "string" ? pickupAddress.trim() : "",
      contactPhone: typeof contactPhone === "string" ? contactPhone.replace(/\s/g, "").trim() : "",
      image: imageList[0],
      images: imageList,
    });

    return res.status(201).json(item);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Upload failed", error: error.message });
  }
};

// @desc    Get all uploaded items
// @route   GET /api/uploads
const getUploads = async (_req, res) => {
  try {
    const { email } = _req.query;
    const query = email ? { uploaderEmail: email } : {};
    const items = await UploadItem.find(query).sort({ createdAt: -1 });
    return res.json(items);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch uploads" });
  }
};

// @desc    Update uploaded item (vendor assign/reject etc)
// @route   PUT /api/uploads/:id
const updateUpload = async (req, res) => {
  try {
    const item = await UploadItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Upload not found" });

    const {
      status,
      assignedAgentId,
      assignedAgentName,
      assignedAgentEmail,
      acceptedByVendorName,
      rejectedByVendorName,
      pickupAddress,
    } = req.body;

    if (typeof status === "string" && status.trim()) {
      item.status = status.trim().toLowerCase();
    }
    if (typeof assignedAgentId === "string") item.assignedAgentId = assignedAgentId;
    if (typeof assignedAgentName === "string") item.assignedAgentName = assignedAgentName;
    if (typeof assignedAgentEmail === "string") item.assignedAgentEmail = assignedAgentEmail;
    if (typeof acceptedByVendorName === "string") item.acceptedByVendorName = acceptedByVendorName;
    if (typeof rejectedByVendorName === "string") item.rejectedByVendorName = rejectedByVendorName;
    if (typeof pickupAddress === "string") item.pickupAddress = pickupAddress;

    if (item.status === "scheduled") item.scheduledAt = new Date();
    if (item.status === "completed") item.completedAt = new Date();
    if (item.status === "rejected") item.rejectedAt = new Date();
    if (["scheduled", "accepted"].includes(item.status)) item.acceptedAt = new Date();

    const updated = await item.save();
    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ message: "Failed to update upload" });
  }
};

// @desc    Delete uploaded item
// @route   DELETE /api/uploads/:id
const deleteUpload = async (req, res) => {
  try {
    const item = await UploadItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Upload not found" });
    }

    await item.deleteOne();
    return res.json({ message: "Upload deleted" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete upload" });
  }
};

// @desc    Compute & persist AI-style insight (heuristic) for an upload
// @route   POST /api/uploads/:id/ai-insight
const computeAiInsight = async (req, res) => {
  try {
    const item = await UploadItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Upload not found" });

    const uploaderEmail = String(item.uploaderEmail || "").toLowerCase();
    const reqEmail = String(req.user?.email || "").toLowerCase();
    const isAdmin = req.user?.role === "admin";
    if (!isAdmin && uploaderEmail !== reqEmail) {
      return res.status(403).json({ message: "Not allowed to update this upload" });
    }

    const insight = buildAiInsight(item);
    item.aiRiskLevel = insight.riskLevel;
    item.aiRiskScore = insight.riskScore;
    item.aiPredictedPrice = insight.predictedPrice;
    item.aiSummary = insight.summary;
    item.aiInsightAt = new Date();

    await item.save();
    return res.json(item);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Seller: live agent position for assigned pickup (MongoDB)
// @route   GET /api/uploads/:id/tracking
const getUploadTracking = async (req, res) => {
  try {
    const item = await UploadItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Upload not found" });

    const sellerEmail = String(item.uploaderEmail || "").toLowerCase();
    const reqEmail = String(req.user?.email || "").toLowerCase();
    if (req.user.role !== "admin" && sellerEmail !== reqEmail) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const hasAgent = !!(item.assignedAgentId || item.assignedAgentEmail);
    if (!hasAgent) {
      return res.json({
        assigned: false,
        pickupAddress: item.pickupAddress || "",
        contactPhone: item.contactPhone || "",
        status: item.status,
      });
    }

    let agent = null;
    if (mongoose.Types.ObjectId.isValid(item.assignedAgentId)) {
      agent = await User.findById(item.assignedAgentId).select(
        "name email phone address lastLat lastLng lastLocationAt role"
      );
    }
    const agentEmail = String(item.assignedAgentEmail || "").trim().toLowerCase();
    if (!agent && agentEmail) {
      agent = await User.findOne({
        email: { $regex: `^${escapeRegExp(agentEmail)}$`, $options: "i" },
      }).select("name email phone address lastLat lastLng lastLocationAt role");
    }

    return res.json({
      assigned: true,
      pickupAddress: item.pickupAddress || "",
      contactPhone: item.contactPhone || "",
      status: item.status,
      agentName: agent?.name || item.assignedAgentName || "",
      agentPhone: agent?.phone || "",
      agentAddress: agent?.address || "",
      lastLat: agent?.lastLat ?? null,
      lastLng: agent?.lastLng ?? null,
      lastLocationAt: agent?.lastLocationAt || null,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Rate a pickup
// @route   POST /api/uploads/:id/rate
const ratePickup = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    const Upload = require("../models/UploadItem");
    const pickup = await Upload.findById(id);

    if (!pickup) {
      return res.status(404).json({ message: "Pickup not found" });
    }

    if (pickup.status !== 'completed') {
      return res.status(400).json({ message: "Pickup must be completed to rate" });
    }

    // Update pickup with rating
    pickup.rating = rating;
    pickup.ratingComment = `User rated this pickup ${rating} stars`;
    await pickup.save();

    res.json({ 
      success: true, 
      rating: pickup.rating,
      message: pickup.ratingComment
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createUpload,
  getUploads,
  updateUpload,
  deleteUpload,
  computeAiInsight,
  getUploadTracking,
  ratePickup,
};

