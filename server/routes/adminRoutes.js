const express = require("express");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const { listEndUsers, listVendors, listAgentsForVendor } = require("../controllers/adminController");

const router = express.Router();

router.use(protect, adminOnly);

router.get("/users", listEndUsers);
router.get("/vendors", listVendors);
router.get("/vendors/:vendorId/agents", listAgentsForVendor);

module.exports = router;
