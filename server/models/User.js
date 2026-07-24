const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true },
    address: { type: String, default: "" },
    phone: { type: String, default: "" },
    lastLat: { type: Number, default: null },
    lastLng: { type: Number, default: null },
    lastLocationAt: { type: Date, default: null },
    /** When role is field_agent, optional link to the vendor org that manages this agent */
    parentVendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    role: {
      type: String,
      enum: ["user", "vendor", "seller", "admin", "field_agent"],
      default: "user",
    },
    // Email verification fields
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationOTP: { type: String, default: null },
    emailVerificationOTPExpires: { type: Date, default: null },
    // Password reset fields
    passwordResetToken: { type: String, default: null },
    passwordResetExpires: { type: Date, default: null },
  },
  { timestamps: true }
);

// 1. Encrypt password before saving to DB
userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// 2. Helper method to check if password is correct
userSchema.methods.matchPassword = async function (enteredPassword) {
  const savedPassword = this.password || "";

  // Backward compatibility: support older records that may have plain-text passwords.
  if (!savedPassword.startsWith("$2")) {
    const isPlainMatch = enteredPassword === savedPassword;
    if (isPlainMatch) {
      // Auto-upgrade legacy password to bcrypt hash after successful login.
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(enteredPassword, salt);
      await this.save();
    }
    return isPlainMatch;
  }

  return await bcrypt.compare(enteredPassword, savedPassword);
};

module.exports = mongoose.model("User", userSchema);
