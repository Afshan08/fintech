import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["customer", "analyst", "admin"],
      default: "customer",
    },
    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
    },
    region: {
      type: String,
      enum: ["North America", "Europe", "Asia Pacific", "Latin America", "Middle East & Africa"],
      default: "North America",
    },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);
