const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const {
  createUpload,
  getUploads,
  updateUpload,
  deleteUpload,
  computeAiInsight,
  getUploadTracking,
  ratePickup,
} = require("../controllers/uploadController");

const router = express.Router();

router.route("/").post(createUpload).get(getUploads);
router.post("/:id/ai-insight", protect, computeAiInsight);
router.get("/:id/tracking", protect, getUploadTracking);
router.post("/:id/rate", protect, ratePickup);
router.route("/:id").put(updateUpload).delete(deleteUpload);

module.exports = router;

