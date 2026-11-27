import mongoose from "mongoose";

const fraudRuleSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    ruleType: {
      type: String,
      enum: ["amount_threshold", "velocity"],
      required: true,
    },
    thresholdValue: {
      type: Number,
      required: true,
      min: 1,
    },
    windowSeconds: {
      type: Number,
      default: 60,
      min: 1,
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "high",
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

export const FraudRule = mongoose.model("FraudRule", fraudRuleSchema);
