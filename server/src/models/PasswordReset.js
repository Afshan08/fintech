import mongoose from "mongoose";

// Stores short-lived OTP tokens for forgot-password flows
const passwordResetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  email: { type: String, required: true, lowercase: true },
  otpHash: { type: String, required: true }, // bcrypt hash of the 6-digit OTP
  expiresAt: { type: Date, required: true },
  used: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now, expires: 3600 }, // auto-delete after 1 hour
});

export const PasswordReset = mongoose.model("PasswordReset", passwordResetSchema);
