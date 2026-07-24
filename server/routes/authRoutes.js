const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
  registerAgent,
  verifyOTP,
  resendOTP,
  forgotPassword,
  validateResetToken,
  resetPassword,
  getAgentAnalytics,
  getAgentsByLocation,
  getAssignedPickups,
  schedulePickup,
  completePickup,
  updatePickupStatus,
  updateLiveLocation,
  getFieldAgents,
  fieldAgentLogin,
    getAdminStats,
  getAdminVendors,
  getAdminItems,
  updateUserRoleToFieldAgent,
  acceptPickup,
  rejectPickup,
  getVendorPickups,
  getFieldAgentsByArea,
  assignFieldAgent,
} = require("../controllers/authController");

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/register-agent", registerAgent);
router.post("/verify-otp", verifyOTP);
router.post("/resend-otp", resendOTP);
router.post("/forgot-password", forgotPassword);
router.post("/validate-reset-token", validateResetToken);
router.post("/reset-password", resetPassword);
router.get("/agent-analytics/:agentId", protect, getAgentAnalytics);
router.get("/agents-by-location", getAgentsByLocation);
router.get("/assigned-pickups", protect, getAssignedPickups);
router.put("/schedule-pickup/:pickupId", protect, schedulePickup);
router.put("/complete-pickup/:pickupId", protect, completePickup);
router.put("/update-pickup-status/:pickupId", updatePickupStatus);
router.post("/field-agent-login", fieldAgentLogin);
router.get("/admin/stats", getAdminStats);
router.get("/admin/vendors", getAdminVendors);
router.get("/admin/items", getAdminItems);
router.route("/profile").get(protect, getProfile).put(protect, updateProfile);
router.put("/live-location", protect, updateLiveLocation);
router.get("/field-agents", protect, getFieldAgents);

// Vendor routes
router.post("/accept-pickup/:pickupId", protect, acceptPickup);
router.post("/reject-pickup/:pickupId", protect, rejectPickup);
router.get("/vendor-pickups", protect, getVendorPickups);
router.get("/field-agents-by-area", protect, getFieldAgentsByArea);
router.put("/assign-agent/:pickupId", protect, assignFieldAgent);

module.exports = router;
