import mongoose from "mongoose";

const alertSchema = new mongoose.Schema(
  {
    transactionId: { type: mongoose.Schema.Types.ObjectId, ref: "Transaction", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    ruleTriggered: { type: String, required: true },
    description: { type: String, default: "" },
    status: {
      type: String,
      enum: ["new", "linked_to_case", "dismissed"],
      default: "new",
    },
  },
  { timestamps: true }
);

export const Alert = mongoose.model("Alert", alertSchema);
