import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    senderWalletId: { type: mongoose.Schema.Types.ObjectId, ref: "Wallet", required: true },
    receiverWalletId: { type: mongoose.Schema.Types.ObjectId, ref: "Wallet", required: true },
    senderUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    receiverUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, min: 0.01 },
    type: { type: String, enum: ["deposit", "transfer", "refund"], default: "transfer" },
    status: {
      type: String,
      enum: ["completed", "flagged", "rejected", "reversed"],
      default: "completed",
    },
    reference: { type: String, default: "" },
  },
  { timestamps: true }
);

export const Transaction = mongoose.model("Transaction", transactionSchema);
