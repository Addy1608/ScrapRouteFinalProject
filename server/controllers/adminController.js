const User = require("../models/User");

// @route GET /api/admin/users
const listEndUsers = async (_req, res) => {
  try {
    const users = await User.find({
      role: { $in: ["user", "seller"] },
    })
      .select("_id name email role address createdAt")
      .sort({ createdAt: -1 });
    return res.json(users);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @route GET /api/admin/vendors
const listVendors = async (_req, res) => {
  try {
    const vendors = await User.find({ role: "vendor" })
      .select("_id name email role address createdAt")
      .sort({ createdAt: -1 });
    return res.json(vendors);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @route GET /api/admin/vendors/:vendorId/agents
const listAgentsForVendor = async (req, res) => {
  try {
    const { vendorId } = req.params;
    const agents = await User.find({
      role: "field_agent",
      parentVendorId: vendorId,
    })
      .select("_id name email role address parentVendorId createdAt")
      .sort({ createdAt: -1 });
    return res.json(agents);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = { listEndUsers, listVendors, listAgentsForVendor };
