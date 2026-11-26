import { Wallet } from "../models/Wallet.js";
import { logAuditEvent } from "../services/auditService.js";

export const getMyWallet = async (req, res, next) => {
  try {
    let wallet = await Wallet.findOne({ userId: req.user._id });
    if (!wallet) {
      const accountNumber = "ACC" + Math.floor(10000000 + Math.random() * 90000000);
      wallet = await Wallet.create({
        userId: req.user._id,
        accountNumber,
        balance: 1000,
      });
    }
    res.json(wallet);
  } catch (error) {
    next(error);
  }
};

export const depositFunds = async (req, res, next) => {
  try {
    const { amount } = req.body;
    const depositAmount = Number(amount);

    if (isNaN(depositAmount) || depositAmount <= 0) {
      return res.status(400).json({ message: "Valid positive amount is required" });
    }

    const wallet = await Wallet.findOne({ userId: req.user._id });
    if (!wallet) {
      return res.status(404).json({ message: "Wallet not found" });
    }

    if (wallet.isFrozen) {
      return res.status(403).json({ message: "Wallet is frozen by administrator" });
    }

    wallet.balance += depositAmount;
    await wallet.save();

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "WALLET_DEPOSIT",
      targetEntity: "Wallet",
      targetId: wallet._id.toString(),
      metadata: { amount: depositAmount, newBalance: wallet.balance },
    });

    res.json({
      message: `Successfully deposited $${depositAmount.toLocaleString()}`,
      wallet,
    });
  } catch (error) {
    next(error);
  }
};
