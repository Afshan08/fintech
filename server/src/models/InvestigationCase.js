import mongoose from "mongoose";

const noteSchema = new mongoose.Schema(
  {
    analystId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    analystName: { type: String, default: "Analyst" },
    text: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const investigationCaseSchema = new mongoose.Schema(
  {
    caseNumber: { type: String, required: true, unique: true },
    targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    status: {
      type: String,
      enum: ["open", "under_review", "resolved", "escalated"],
      default: "open",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    alerts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Alert" }],
    notes: [noteSchema],
    outcome: {
      type: String,
      enum: ["pending", "cleared", "account_locked", "false_positive"],
      default: "pending",
    },
  },
  { timestamps: true }
);

export const InvestigationCase = mongoose.model("InvestigationCase", investigationCaseSchema);
