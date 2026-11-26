import mongoose from "mongoose";

const complaintTicketSchema = new mongoose.Schema(
  {
    ticketNumber: { type: String, required: true, unique: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    creatorRole: {
      type: String,
      enum: ["customer", "analyst"],
      required: true,
    },
    category: {
      type: String,
      enum: ["fraud_dispute", "account_access", "transaction_issue", "system_bug", "other"],
      default: "other",
    },
    subject: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["open", "in_progress", "resolved", "closed"],
      default: "open",
    },
    adminResponse: { type: String, default: "" },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export const ComplaintTicket = mongoose.model("ComplaintTicket", complaintTicketSchema);
