import mongoose from "mongoose";

// Tracks failed login attempts per email from a given IP
const loginAttemptSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true },
  ip: { type: String, required: true },
  attempts: { type: Number, default: 1 },
  lockedUntil: { type: Date, default: null }, // null = not locked
  notifiedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 4 }, // auto-delete after 4 days
});

loginAttemptSchema.index({ email: 1, ip: 1 }, { unique: true });

export const LoginAttempt = mongoose.model("LoginAttempt", loginAttemptSchema);
