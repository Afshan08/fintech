import mongoose from "mongoose";

const escalationRequestSchema = new mongoose.Schema(
  {
    requestNumber: { type: String, required: true, unique: true },
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: "InvestigationCase", required: true },
    transactionId: { type: mongoose.Schema.Types.ObjectId, ref: "Transaction", default: null },
    targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    recommendedAction: {
      type: String,
      enum: ["freeze_wallet", "suspend_account", "freeze_and_refund"],
      required: true,
    },
    reason: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    adminNotes: { type: String, default: "" },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const EscalationRequest = mongoose.model("EscalationRequest", escalationRequestSchema);
