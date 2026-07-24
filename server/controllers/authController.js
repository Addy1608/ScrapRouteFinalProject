const User = require("../models/User");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { sendOTPEmail, sendPasswordResetEmail, generateOTP } = require("../email");

const escapeRegExp = (value = "") => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Helper function to generate Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
const registerUser = async (req, res) => {
  const { name, email, password, role, phone } = req.body;
  const normalizedName = (name || "").trim();
  const normalizedEmail = (email || "").trim().toLowerCase();
  const normalizedPassword = (password || "").trim();

  try {
    if (!normalizedName || !normalizedEmail || !normalizedPassword) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }

    const userExists = await User.findOne({
      email: { $regex: `^${escapeRegExp(normalizedEmail)}$`, $options: "i" },
    });

    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Generate OTP
    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Create user with OTP verification required
    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password: normalizedPassword,
      role: role || "seller",
      phone: typeof phone === "string" ? phone.replace(/\s/g, "").trim() : "",
      emailVerificationOTP: otp,
      emailVerificationOTPExpires: otpExpires,
      isEmailVerified: false, // Require email verification
    });

    // Send OTP email
    const emailResult = await sendOTPEmail(normalizedEmail, otp);
    
    if (!emailResult.success) {
      // If email fails, delete user and return error
      await User.findByIdAndDelete(user._id);
      return res.status(500).json({ message: "Failed to send verification email. Please try again." });
    }

    res.status(201).json({
      success: true,
      message: "Registration successful! Please check your email for verification code.",
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Login user & get token
// @route   POST /api/auth/login
const loginUser = async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = (email || "").trim().toLowerCase();
  const normalizedPassword = (password || "").trim();

  try {
    if (!normalizedEmail || !normalizedPassword) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({
      email: { $regex: `^${escapeRegExp(normalizedEmail)}$`, $options: "i" },
    });

    if (user && (await user.matchPassword(normalizedPassword))) {
      // Check email verification status
      if (!user.isEmailVerified) {
        return res.status(401).json({
          message: "Please verify your email before logging in. Check your email for the verification code."
        });
      }
      
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        address: user.address || "",
        phone: user.phone || "",
        role: user.role,
        createdAt: user.createdAt,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get logged-in user profile
// @route   GET /api/auth/profile
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json(user);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Update logged-in user profile
// @route   PUT /api/auth/profile
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const { name, email, role, address, phone } = req.body;

    if (typeof name === "string") user.name = name.trim() || user.name;
    if (typeof email === "string") user.email = email.trim().toLowerCase() || user.email;
    if (typeof role === "string") user.role = role.trim().replace(/\s+/g, "_") || user.role;
    if (typeof address === "string") user.address = address.trim();
    if (typeof phone === "string") user.phone = phone.replace(/\s/g, "").trim();

    const updated = await user.save();
    return res.json({
      _id: updated._id,
      name: updated.name,
      email: updated.email,
      address: updated.address || "",
      phone: updated.phone || "",
      role: updated.role,
      createdAt: updated.createdAt,
      token: generateToken(updated._id),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get all field agents
// @route   GET /api/auth/field-agents
const getFieldAgents = async (req, res) => {
  try {
    let agents;
    
    // If user is vendor, only return their agents
    if (req.user.role === "vendor") {
      agents = await User.find({ role: "field_agent", parentVendorId: req.user._id })
        .select("_id name email phone role address createdAt parentVendorId")
        .sort({ createdAt: -1 });
    } 
    // If user is admin, return all field agents
    else if (req.user.role === "admin") {
      agents = await User.find({ role: "field_agent" })
        .select("_id name email phone role address createdAt parentVendorId")
        .sort({ createdAt: -1 });
    }
    // Other roles are not authorized
    else {
      return res.status(403).json({ message: "Only vendors and admins can view field agents" });
    }
    
    return res.json(agents);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Field agent shares GPS (stored in MongoDB for seller tracking)
// @route   PUT /api/auth/live-location
const updateLiveLocation = async (req, res) => {
  try {
    if (req.user.role !== "field_agent" && req.user.role !== "admin") {
      return res.status(403).json({ message: "Only field agents can update live location" });
    }
    const { lat, lng } = req.body;
    const la = Number(lat);
    const ln = Number(lng);
    if (!Number.isFinite(la) || !Number.isFinite(ln)) {
      return res.status(400).json({ message: "Invalid lat/lng" });
    }
    if (la < -90 || la > 90 || ln < -180 || ln > 180) {
      return res.status(400).json({ message: "Coordinates out of range" });
    }
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });
    user.lastLat = la;
    user.lastLng = ln;
    user.lastLocationAt = new Date();
    await user.save();
    return res.json({ ok: true, lastLocationAt: user.lastLocationAt });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const fieldAgentLogin = async (req, res) => {
  const { email, otp } = req.body;
  const normalizedEmail = (email || "").trim().toLowerCase();

  try {
    if (!normalizedEmail || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const user = await User.findOne({
      email: { $regex: `^${escapeRegExp(normalizedEmail)}$`, $options: "i" },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!user.isEmailVerified) {
      return res.status(400).json({ message: "Email not verified. Please check your email for OTP." });
    }

    if (user.emailVerificationOTP !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    if (Date.now() > user.emailVerificationOTPExpires) {
      return res.status(400).json({ message: "OTP expired" });
    }

    // Generate token and return user data for field agent
    res.json({
      success: true,
      message: "Login successful",
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        address: user.address || "",
        phone: user.phone || "",
        role: user.role,
        createdAt: user.createdAt,
        token: generateToken(user._id),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Verify email OTP
// @route   POST /api/auth/verify-otp
const verifyOTP = async (req, res) => {
  const { email, otp } = req.body;
  const normalizedEmail = (email || "").trim().toLowerCase();

  try {
    if (!normalizedEmail || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const user = await User.findOne({
      email: { $regex: `^${escapeRegExp(normalizedEmail)}$`, $options: "i" },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ message: "Email already verified" });
    }

    if (!user.emailVerificationOTP || !user.emailVerificationOTPExpires) {
      return res.status(400).json({ message: "No verification code sent" });
    }

    if (Date.now() > user.emailVerificationOTPExpires) {
      return res.status(400).json({ message: "Verification code expired" });
    }

    if (user.emailVerificationOTP !== otp) {
      return res.status(400).json({ message: "Invalid verification code" });
    }

    // Mark email as verified
    console.log('Before verification - Email verified:', user.isEmailVerified);
    user.isEmailVerified = true;
    user.emailVerificationOTP = null;
    user.emailVerificationOTPExpires = null;
    await user.save();
    console.log('After verification - Email verified:', user.isEmailVerified);

    res.json({
      success: true,
      message: "Email verified successfully! You can now login.",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Resend OTP
// @route   POST /api/auth/resend-otp
const resendOTP = async (req, res) => {
  const { email } = req.body;
  const normalizedEmail = (email || "").trim().toLowerCase();

  try {
    if (!normalizedEmail) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({
      email: { $regex: `^${escapeRegExp(normalizedEmail)}$`, $options: "i" },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ message: "Email already verified" });
    }

    // Generate new OTP
    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    user.emailVerificationOTP = otp;
    user.emailVerificationOTPExpires = otpExpires;
    await user.save();

    // Send OTP email
    const emailResult = await sendOTPEmail(normalizedEmail, otp);
    
    if (!emailResult.success) {
      return res.status(500).json({ message: "Failed to send verification email. Please try again." });
    }

    res.json({
      success: true,
      message: "Verification code sent successfully!",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  const { email } = req.body;
  const normalizedEmail = (email || "").trim().toLowerCase();

  try {
    if (!normalizedEmail) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({
      email: { $regex: `^${escapeRegExp(normalizedEmail)}$`, $options: "i" },
    });

    if (!user) {
      // Don't reveal if user exists or not for security
      return res.json({
        success: true,
        message: "If an account exists with this email, a password reset link has been sent.",
      });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    user.passwordResetToken = resetToken;
    user.passwordResetExpires = resetExpires;
    await user.save();

    // Send reset email
    const emailResult = await sendPasswordResetEmail(normalizedEmail, resetToken);
    
    if (!emailResult.success) {
      // If email fails, clear reset token
      user.passwordResetToken = null;
      user.passwordResetExpires = null;
      await user.save();
      return res.status(500).json({ message: "Failed to send reset email. Please try again." });
    }

    res.json({
      success: true,
      message: "If an account exists with this email, a password reset link has been sent.",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Validate reset token
// @route   POST /api/auth/validate-reset-token
const validateResetToken = async (req, res) => {
  const { token } = req.body;

  try {
    if (!token) {
      return res.status(400).json({ message: "Reset token is required" });
    }

    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired reset link" });
    }

    res.json({
      success: true,
      message: "Reset token is valid",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reset password
// @route   POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  const { token, password } = req.body;

  try {
    if (!token || !password) {
      return res.status(400).json({ message: "Reset token and new password are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long" });
    }

    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired reset link" });
    }

    // Update password and clear reset token
    user.password = password;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();

    res.json({
      success: true,
      message: "Password reset successfully! You can now login with your new password.",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Register field agent by vendor
// @route   POST /api/auth/register-agent
const registerAgent = async (req, res) => {
  const { name, email, password, phone, address, parentVendorId } = req.body;
  const normalizedName = (name || "").trim();
  const normalizedEmail = (email || "").trim().toLowerCase();
  const normalizedPassword = (password || "").trim();
  const normalizedAddress = (address || "").trim();

  try {
    if (!normalizedName || !normalizedEmail || !normalizedPassword || !parentVendorId) {
      return res.status(400).json({ message: "Name, email, password, and vendor ID are required" });
    }

    // Check if vendor exists and is authorized
    const vendor = await User.findById(parentVendorId);
    if (!vendor || (vendor.role !== "vendor" && vendor.role !== "admin")) {
      return res.status(403).json({ message: "Only vendors can register field agents" });
    }

    const userExists = await User.findOne({
      email: { $regex: `^${escapeRegExp(normalizedEmail)}$`, $options: "i" },
    });

    if (userExists) {
      return res.status(400).json({ message: "Agent with this email already exists" });
    }

    // Create field agent with auto-verified email
    const agent = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password: normalizedPassword,
      phone: typeof phone === "string" ? phone.replace(/\s/g, "").trim() : "",
      address: normalizedAddress,
      role: "field_agent",
      parentVendorId: parentVendorId,
      isEmailVerified: true, // Auto-verify for direct login
    });

    res.status(201).json({
      success: true,
      message: "Field agent registered successfully! They can now login directly.",
      data: {
        _id: agent._id,
        name: agent.name,
        email: agent.email,
        role: agent.role,
        parentVendorId: agent.parentVendorId,
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get agent performance analytics
// @route   GET /api/auth/agent-analytics/:agentId
const getAgentAnalytics = async (req, res) => {
  try {
    const { agentId } = req.params;
    const agent = await User.findById(agentId);
    
    if (!agent || agent.role !== "field_agent") {
      return res.status(404).json({ message: "Field agent not found" });
    }

    // Check authorization - vendor can only see their own agents, admin can see all
    if (req.user.role === "vendor" && agent.parentVendorId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to view this agent's analytics" });
    }

    const UploadItem = require("../models/UploadItem");

    // Get all pickups assigned to this agent
    const agentPickups = await UploadItem.find({ assignedAgentId: agentId });

    // Calculate statistics
    const totalPickups = agentPickups.length;
    const completedPickups = agentPickups.filter(item => item.status === "completed").length;
    const scheduledPickups = agentPickups.filter(item => item.status === "scheduled").length;
    const pendingPickups = agentPickups.filter(item => item.status === "pending").length;

    // Calculate completion rate
    const completionRate = totalPickups > 0 ? Math.round((completedPickups / totalPickups) * 100) : 0;

    // Calculate efficiency (completed pickups that were completed within reasonable time)
    const completedWithTime = agentPickups.filter(item => 
      item.status === "completed" && item.scheduledAt && item.completedAt
    );
    
    let efficiency = 0;
    if (completedWithTime.length > 0) {
      const onTimeCompletions = completedWithTime.filter(item => {
        const scheduledTime = new Date(item.scheduledAt);
        const completedTime = new Date(item.completedAt);
        const timeDiff = (completedTime - scheduledTime) / (1000 * 60 * 60); // hours
        return timeDiff <= 24; // Consider on-time if completed within 24 hours
      });
      efficiency = Math.round((onTimeCompletions.length / completedWithTime.length) * 100);
    }

    // Calculate average turnaround time
    let averageTurnaround = 0;
    if (completedWithTime.length > 0) {
      const totalTurnaround = completedWithTime.reduce((sum, item) => {
        const scheduledTime = new Date(item.scheduledAt);
        const completedTime = new Date(item.completedAt);
        return sum + (completedTime - scheduledTime) / (1000 * 60); // minutes
      }, 0);
      averageTurnaround = Math.round(totalTurnaround / completedWithTime.length);
    }

    // Calculate ratings from actual database
    const ratedPickups = agentPickups.filter(item => item.rating && item.rating > 0);
    const ratings = {
      average: ratedPickups.length > 0 
        ? Math.round((ratedPickups.reduce((sum, item) => sum + item.rating, 0) / ratedPickups.length) * 10) / 10
        : 0,
      total: ratedPickups.length
    };

    // Calculate additional metrics
    const rejectedPickups = agentPickups.filter(item => item.status === "rejected").length;
    const verifiedPickups = agentPickups.filter(item => item.status === "verified").length;
    
    // Calculate average response time (time from accepted to scheduled)
    const acceptedToScheduled = agentPickups.filter(item => 
      item.acceptedAt && item.scheduledAt
    );
    let averageResponseTime = 0;
    if (acceptedToScheduled.length > 0) {
      const totalResponseTime = acceptedToScheduled.reduce((sum, item) => {
        const acceptedTime = new Date(item.acceptedAt);
        const scheduledTime = new Date(item.scheduledAt);
        return sum + (scheduledTime - acceptedTime) / (1000 * 60); // minutes
      }, 0);
      averageResponseTime = Math.round(totalResponseTime / acceptedToScheduled.length);
    }

    // Calculate this month's performance
    const now = new Date();
    const thisMonth = agentPickups.filter(item => {
      const createdAt = new Date(item.createdAt);
      return createdAt.getMonth() === now.getMonth() && 
             createdAt.getFullYear() === now.getFullYear();
    });
    const thisMonthCompleted = thisMonth.filter(item => item.status === "completed").length;
    const thisMonthTotal = thisMonth.length;

    res.json({
      totalPickups,
      completedPickups,
      scheduledPickups,
      pendingPickups,
      rejectedPickups,
      verifiedPickups,
      completionRate,
      efficiency,
      averageTurnaround,
      averageResponseTime,
      ratings,
      thisMonthStats: {
        total: thisMonthTotal,
        completed: thisMonthCompleted,
        completionRate: thisMonthTotal > 0 ? Math.round((thisMonthCompleted / thisMonthTotal) * 100) : 0
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get agents by location/area
// @route   GET /api/auth/agents-by-location
const getAgentsByLocation = async (req, res) => {
  try {
    const { city, state, area } = req.query;
    
    let query = { role: "field_agent" };
    
    // Build location-based query
    if (city) {
      query.address = { $regex: city, $options: 'i' };
    }
    if (state) {
      query.address = { 
        ...query.address, 
        $regex: state, 
        $options: 'i' 
      };
    }
    if (area) {
      query.address = { 
        ...query.address, 
        $regex: area, 
        $options: 'i' 
      };
    }

    const agents = await User.find(query)
      .select("_id name email phone role address createdAt parentVendorId")
      .sort({ createdAt: -1 });

    // If vendor is requesting, filter by their own agents
    if (req.user.role === "vendor") {
      const vendorAgents = agents.filter(agent => 
        agent.parentVendorId?.toString() === req.user._id.toString()
      );
      return res.json(vendorAgents);
    }

    // Admin can see all matching agents
    return res.json(agents);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get assigned pickups for field agent
// @route   GET /api/auth/assigned-pickups
const getAssignedPickups = async (req, res) => {
  try {
    const token = req.user._id;
    
    const UploadItem = require("../models/UploadItem");
    
    // Get pickups assigned to this field agent
    const assignedPickups = await UploadItem.find({ assignedAgentId: token })
      .select("_id title category model purchaseYear condition description notes pickupAddress uploaderName uploaderEmail contactPhone status scheduledAt completedAt acceptedByVendorName createdAt")
      .sort({ createdAt: -1 });

    return res.json(assignedPickups);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Schedule pickup by field agent
// @route   PUT /api/auth/schedule-pickup/:pickupId
const schedulePickup = async (req, res) => {
  try {
    const { pickupId } = req.params;
    const agentId = req.user._id;
    
    const UploadItem = require("../models/UploadItem");
    
    // Check if pickup exists and is assigned to this agent
    const pickup = await UploadItem.findById(pickupId);
    
    if (!pickup) {
      return res.status(404).json({ message: "Pickup not found" });
    }
    
    if (pickup.assignedAgentId.toString() !== agentId.toString()) {
      return res.status(403).json({ message: "You can only schedule pickups assigned to you" });
    }
    
    if (pickup.status === "completed") {
      return res.status(400).json({ message: "Pickup is already completed" });
    }
    
    if (pickup.status === "scheduled") {
      return res.status(400).json({ message: "Pickup is already scheduled" });
    }
    
    // Update pickup status to scheduled
    const updatedPickup = await UploadItem.findByIdAndUpdate(
      pickupId,
      {
        status: "scheduled",
        scheduledAt: new Date()
      },
      { new: true }
    );

    return res.json({
      success: true,
      message: "Pickup scheduled successfully",
      data: updatedPickup,
      notification: {
        type: "success",
        title: "Pickup Scheduled!",
        message: `Your pickup "${updatedPickup.title}" has been scheduled successfully.`,
        show: true,
        duration: 3000
      }
    });
    
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Complete pickup by field agent
// @route   PUT /api/auth/complete-pickup/:pickupId
const completePickup = async (req, res) => {
  try {
    const { pickupId } = req.params;
    const agentId = req.user._id;
    
    const UploadItem = require("../models/UploadItem");
    
    // Check if pickup exists and is assigned to this agent
    const pickup = await UploadItem.findById(pickupId);
    
    if (!pickup) {
      return res.status(404).json({ message: "Pickup not found" });
    }
    
    if (pickup.assignedAgentId.toString() !== agentId.toString()) {
      return res.status(403).json({ message: "You can only complete pickups assigned to you" });
    }
    
    if (pickup.status === "completed") {
      return res.status(400).json({ message: "Pickup is already completed" });
    }
    
    if (pickup.status !== "scheduled") {
      return res.status(400).json({ message: "Pickup must be scheduled before completion" });
    }
    
    // Update pickup status to completed
    const updatedPickup = await UploadItem.findByIdAndUpdate(
      pickupId,
      {
        status: "completed",
        completedAt: new Date()
      },
      { new: true }
    );

    return res.json({
      success: true,
      message: "Pickup completed successfully",
      data: updatedPickup,
      notification: {
        type: "success",
        title: "Pickup Completed!",
        message: `Your pickup "${updatedPickup.title}" has been completed successfully.`,
        show: true,
        duration: 3000
      }
    });
    
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Update pickup status
// @route   PUT /api/auth/update-pickup-status/:pickupId
const updatePickupStatus = async (req, res) => {
  try {
    const { pickupId } = req.params;
    const { status } = req.body;
    
    // Validate status
    const validStatuses = ["pending", "scheduled", "completed"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const UploadItem = require("../models/UploadItem");
    
    // Prepare update object
    const updateData = { status };
    
    // Add scheduledAt timestamp when status is "scheduled"
    if (status === "scheduled") {
      updateData.scheduledAt = new Date();
    }
    
    // Add completedAt timestamp when status is "completed"
    if (status === "completed") {
      updateData.completedAt = new Date();
    }
    
    // Update pickup status
    const updatedPickup = await UploadItem.findByIdAndUpdate(
      pickupId,
      updateData,
      { new: true }
    );

    if (!updatedPickup) {
      return res.status(404).json({ message: "Pickup not found" });
    }

    return res.json({ success: true, message: "Pickup status updated" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Accept pickup by vendor
// @route   POST /api/auth/accept-pickup/:pickupId
const acceptPickup = async (req, res) => {
  try {
    const { pickupId } = req.params;
    const vendorId = req.user._id;
    const vendorName = req.user.name;
    const vendorEmail = req.user.email;
    
    const UploadItem = require("../models/UploadItem");
    
    // Check if pickup exists and is not already accepted
    const pickup = await UploadItem.findById(pickupId);
    
    if (!pickup) {
      return res.status(404).json({ message: "Pickup not found" });
    }
    
    if (pickup.vendorStatus === "accepted") {
      return res.status(400).json({ message: "Pickup already accepted by another vendor" });
    }
    
    if (pickup.vendorStatus === "rejected" && pickup.rejectedByVendors.includes(vendorId)) {
      return res.status(400).json({ message: "You have already rejected this pickup" });
    }
    
    // Accept the pickup
    const updatedPickup = await UploadItem.findByIdAndUpdate(
      pickupId,
      {
        vendorStatus: "accepted",
        acceptedByVendorId: vendorId,
        acceptedByVendorName: vendorName,
        acceptedByVendorEmail: vendorEmail,
        acceptedAt: new Date(),
        status: "pending" // Keep as pending for field agent to schedule
      },
      { new: true }
    );

    return res.json({
      success: true,
      message: "Pickup accepted successfully",
      data: updatedPickup
    });
    
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Reject pickup by vendor
// @route   POST /api/auth/reject-pickup/:pickupId
const rejectPickup = async (req, res) => {
  try {
    const { pickupId } = req.params;
    const vendorId = req.user._id;
    
    const UploadItem = require("../models/UploadItem");
    
    // Check if pickup exists
    const pickup = await UploadItem.findById(pickupId);
    
    if (!pickup) {
      return res.status(404).json({ message: "Pickup not found" });
    }
    
    if (pickup.vendorStatus === "accepted") {
      return res.status(400).json({ message: "Pickup already accepted by another vendor" });
    }
    
    // Check if vendor already rejected this pickup
    if (pickup.rejectedByVendors.includes(vendorId)) {
      return res.status(400).json({ message: "You have already rejected this pickup" });
    }
    
    // Add vendor to rejected list
    const updatedPickup = await UploadItem.findByIdAndUpdate(
      pickupId,
      {
        $push: { rejectedByVendors: vendorId },
        rejectedAt: new Date()
      },
      { new: true }
    );

    return res.json({
      success: true,
      message: "Pickup rejected successfully",
      data: updatedPickup
    });
    
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get assigned pickups for vendor (only pickups accepted by this vendor)
// @route   GET /api/auth/vendor-pickups
const getVendorPickups = async (req, res) => {
  try {
    const vendorId = req.user._id;
    
    const UploadItem = require("../models/UploadItem");
    
    // Get pickups that are assigned/accepted by this vendor only
    const assignedPickups = await UploadItem.find({
      acceptedByVendorId: vendorId
    })
    .select("_id title category model purchaseYear condition description notes pickupAddress uploaderName uploaderEmail contactPhone status assignedAgentId assignedAgentName assignedAgentEmail scheduledAt completedAt createdAt")
    .sort({ createdAt: -1 });

    return res.json(assignedPickups);
    
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};


// @desc    Get field agents by area for assignment
// @route   GET /api/auth/field-agents-by-area
const getFieldAgentsByArea = async (req, res) => {
  try {
    const { area } = req.query;
    
    if (!area) {
      return res.status(400).json({ message: "Area is required" });
    }
    
    const User = require("../models/User");
    
    // Get field agents in the specified area (case-insensitive search)
    const agents = await User.find({
      role: "field_agent",
      address: { $regex: area, $options: "i" }
    })
    .select("_id name email phone address parentVendorId")
    .sort({ name: 1 });

    return res.json(agents);
    
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Assign field agent to pickup
// @route   PUT /api/auth/assign-agent/:pickupId
const assignFieldAgent = async (req, res) => {
  try {
    const { pickupId } = req.params;
    const { agentId } = req.body;
    const vendorId = req.user._id;
    
    if (!agentId) {
      return res.status(400).json({ message: "Agent ID is required" });
    }
    
    const UploadItem = require("../models/UploadItem");
    const User = require("../models/User");
    
    // Check if pickup exists and is accepted by this vendor
    const pickup = await UploadItem.findById(pickupId);
    
    if (!pickup) {
      return res.status(404).json({ message: "Pickup not found" });
    }
    
    if (pickup.acceptedByVendorId.toString() !== vendorId.toString()) {
      return res.status(403).json({ message: "You can only assign agents to pickups you accepted" });
    }
    
    // Get agent details
    const agent = await User.findById(agentId);
    
    if (!agent || agent.role !== "field_agent") {
      return res.status(404).json({ message: "Field agent not found" });
    }
    
    // Assign agent to pickup (without automatic scheduling)
    const updatedPickup = await UploadItem.findByIdAndUpdate(
      pickupId,
      {
        assignedAgentId: agent._id,
        assignedAgentName: agent.name,
        assignedAgentEmail: agent.email
      },
      { new: true }
    );

    return res.json({
      success: true,
      message: "Field agent assigned successfully",
      data: updatedPickup
    });
    
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get admin statistics
// @route   GET /api/auth/admin/stats
const getAdminStats = async (req, res) => {
  try {
    // Count all users by role
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalSellers = await User.countDocuments({ role: 'seller' });
    const totalVendors = await User.countDocuments({ role: 'vendor' });
    const totalAgents = await User.countDocuments({ role: 'field_agent' });
    const totalAdmins = await User.countDocuments({ role: 'admin' });
    
    // Total customers (users + sellers)
    const totalCustomers = totalUsers + totalSellers;
    
    // Get items stats - use UploadItem model
    const UploadItem = require('../models/UploadItem');
    const totalItems = await UploadItem.countDocuments();
    const pendingItems = await UploadItem.countDocuments({ status: 'pending' });
    const completedItems = await UploadItem.countDocuments({ status: 'completed' });
    const rejectedItems = await UploadItem.countDocuments({ status: 'rejected' });

    console.log('Admin Stats:', {
      totalUsers,
      totalSellers,
      totalVendors,
      totalAgents,
      totalAdmins,
      totalCustomers,
      totalItems,
      pendingItems,
      completedItems,
      rejectedItems
    });

    res.json({
      totalUsers: totalCustomers, // Combined users + sellers
      totalVendors,
      totalAgents,
      totalItems,
      pendingItems,
      completedItems,
      rejectedItems
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all vendors with their field agents
// @route   GET /api/admin/vendors
const getAdminVendors = async (req, res) => {
  try {
    // Get all vendors
    const vendors = await User.find({ role: 'vendor' })
      .select('_id name email phone address createdAt')
      .sort({ createdAt: -1 });

    console.log(`Found ${vendors.length} vendors`);

    // Get all field agents to check their parentVendorId
    const allFieldAgents = await User.find({ role: 'field_agent' })
      .select('_id name email parentVendorId createdAt')
      .sort({ createdAt: -1 });

    console.log(`Found ${allFieldAgents.length} field agents`);
    
    // Auto-assign field agents without parentVendorId to first vendor
    if (vendors.length > 0 && allFieldAgents.length > 0) {
      const firstVendor = vendors[0];
      const agentsWithoutVendor = allFieldAgents.filter(agent => !agent.parentVendorId);
      
      if (agentsWithoutVendor.length > 0) {
        console.log(`Assigning ${agentsWithoutVendor.length} agents to vendor ${firstVendor.name}`);
        
        for (const agent of agentsWithoutVendor) {
          agent.parentVendorId = firstVendor._id;
          await agent.save();
        }
        
        // Refresh the field agents list after assignment
        const updatedAgents = await User.find({ role: 'field_agent' })
          .select('_id name email parentVendorId createdAt')
          .sort({ createdAt: -1 });
        
        console.log('Updated field agents:');
        updatedAgents.forEach(agent => {
          console.log(`Agent: ${agent.name}, parentVendorId: ${agent.parentVendorId}`);
        });
      }
    }

    // Get field agents for each vendor
    const vendorsWithAgents = await Promise.all(
      vendors.map(async (vendor) => {
        const agents = await User.find({ 
          role: 'field_agent',
          parentVendorId: vendor._id 
        }).select('_id name email phone createdAt')
          .sort({ createdAt: -1 });

        console.log(`Vendor ${vendor.name} (${vendor._id}) has ${agents.length} agents`);

        return {
          ...vendor.toObject(),
          agents: agents.map(agent => agent.toObject())
        };
      })
    );

    res.json(vendorsWithAgents);
  } catch (error) {
    console.error('Admin vendors error:', error);
    res.status(500).json({ message: error.message });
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

    const Upload = require('../models/Upload');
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

// @desc    Get all items for admin
// @route   GET /api/admin/items
const getAdminItems = async (req, res) => {
  try {
    const UploadItem = require('../models/UploadItem');
    const items = await UploadItem.find({})
      .sort({ createdAt: -1 })
      .populate('userId', 'name email')
      .lean();

    res.json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};





module.exports = {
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
  ratePickup,
  acceptPickup,
  rejectPickup,
  getVendorPickups,
  getFieldAgentsByArea,
  assignFieldAgent,
};
