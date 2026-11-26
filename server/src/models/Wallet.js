import mongoose from "mongoose";

const walletSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    currency: { type: String, default: "USD" },
    balance: { type: Number, default: 0, min: 0 },
    accountNumber: { type: String, required: true, unique: true },
    isFrozen: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Wallet = mongoose.model("Wallet", walletSchema);
