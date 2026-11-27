import { Wallet } from "../models/Wallet.js";
import { User } from "../models/User.js";
import { SavingsVault } from "../models/SavingsVault.js";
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

export const updateCardControls = async (req, res, next) => {
  try {
    const { cardFrozen, dailyLimit } = req.body;
    const updates = {};

    if (cardFrozen !== undefined) {
      if (typeof cardFrozen !== "boolean") {
        return res.status(400).json({ message: "cardFrozen must be a boolean" });
      }
      updates.cardFrozen = cardFrozen;
    }

    if (dailyLimit !== undefined) {
      const numericLimit = Number(dailyLimit);
      if (isNaN(numericLimit) || numericLimit < 100) {
        return res.status(400).json({ message: "dailyLimit must be a number >= 100" });
      }
      updates.dailyLimit = numericLimit;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No valid card control fields provided" });
    }

    const wallet = await Wallet.findOneAndUpdate(
      { userId: req.user._id },
      { $set: updates },
      { new: true }
    );

    if (!wallet) {
      return res.status(404).json({ message: "Wallet not found" });
    }

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "CARD_CONTROLS_UPDATED",
      targetEntity: "Wallet",
      targetId: wallet._id.toString(),
      metadata: updates,
    });

    res.json({ wallet });
  } catch (error) {
    next(error);
  }
};

export const getVaults = async (req, res, next) => {
  try {
    const vaults = await SavingsVault.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ vaults });
  } catch (error) {
    next(error);
  }
};

export const createVault = async (req, res, next) => {
  try {
    const { name, targetAmount, color } = req.body;
    const numericTarget = Number(targetAmount);

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Vault name is required" });
    }
    if (isNaN(numericTarget) || numericTarget < 1) {
      return res.status(400).json({ message: "targetAmount must be a positive number" });
    }

    const vault = await SavingsVault.create({
      userId: req.user._id,
      name: name.trim(),
      targetAmount: numericTarget,
      currentAmount: 0,
      color: color || "#6366f1",
    });

    res.status(201).json({ vault });
  } catch (error) {
    next(error);
  }
};

export const fundVault = async (req, res, next) => {
  try {
    const { id } = req.params;
    const fundAmount = Number(req.body.amount);

    if (isNaN(fundAmount) || fundAmount <= 0) {
      return res.status(400).json({ message: "Valid positive amount is required" });
    }

    const existingVault = await SavingsVault.findOne({ _id: id, userId: req.user._id });
    if (!existingVault) {
      return res.status(404).json({ message: "Savings vault not found" });
    }

    // Atomically deduct from Wallet with balance & freeze guards
    const wallet = await Wallet.findOneAndUpdate(
      { userId: req.user._id, balance: { $gte: fundAmount }, isFrozen: false },
      { $inc: { balance: -fundAmount } },
      { new: true }
    );

    if (!wallet) {
      return res.status(400).json({
        message: "Insufficient wallet balance or wallet is frozen",
      });
    }

    const vault = await SavingsVault.findOneAndUpdate(
      { _id: id, userId: req.user._id },
      { $inc: { currentAmount: fundAmount } },
      { new: true }
    );

    res.json({ vault, wallet });
  } catch (error) {
    next(error);
  }
};

export const withdrawVault = async (req, res, next) => {
  try {
    const { id } = req.params;
    const withdrawAmount = Number(req.body.amount);

    if (isNaN(withdrawAmount) || withdrawAmount <= 0) {
      return res.status(400).json({ message: "Valid positive amount is required" });
    }

    // Atomically deduct from SavingsVault with currentAmount guard
    const vault = await SavingsVault.findOneAndUpdate(
      { _id: id, userId: req.user._id, currentAmount: { $gte: withdrawAmount } },
      { $inc: { currentAmount: -withdrawAmount } },
      { new: true }
    );

    if (!vault) {
      const exists = await SavingsVault.findOne({ _id: id, userId: req.user._id });
      if (!exists) {
        return res.status(404).json({ message: "Savings vault not found" });
      }
      return res.status(400).json({
        message: `Insufficient vault balance. Available: $${exists.currentAmount.toLocaleString()}`,
      });
    }

    const wallet = await Wallet.findOneAndUpdate(
      { userId: req.user._id },
      { $inc: { balance: withdrawAmount } },
      { new: true }
    );

    res.json({ vault, wallet });
  } catch (error) {
    next(error);
  }
};

function maskName(fullName = "") {
  return fullName
    .trim()
    .split(/\s+/)
    .map((part) => (part.length <= 1 ? part : `${part[0]}${"*".repeat(Math.min(part.length - 1, 5))}`))
    .join(" ");
}

// Confirmation of Payee (CoP): resolves email or accountNumber to masked recipient info
export const resolveRecipient = async (req, res, next) => {
  try {
    const raw = String(req.query.identifier || "").trim();
    if (!raw) {
      return res.status(400).json({ message: "Recipient email or account number is required" });
    }

    // Reject 13-19 digit card numbers per PCI-DSS security policy
    const digitsOnly = raw.replace(/[\s-]/g, "");
    if (/^\d{13,19}$/.test(digitsOnly)) {
      return res.status(400).json({
        message: "Card numbers cannot be used for P2P transfers (PCI-DSS policy). Use an email address or account number.",
      });
    }

    let user = null;
    let wallet = null;

    if (raw.includes("@")) {
      user = await User.findOne({ email: raw.toLowerCase(), status: "active" }).select("fullName status");
      if (user) {
        wallet = await Wallet.findOne({ userId: user._id }).select("accountNumber isFrozen userId");
      }
    } else {
      wallet = await Wallet.findOne({ accountNumber: raw }).select("accountNumber isFrozen userId");
      if (wallet) {
        user = await User.findOne({ _id: wallet.userId, status: "active" }).select("fullName status");
      }
    }

    if (!user || !wallet) {
      return res.status(404).json({ found: false, message: "No active recipient found matching that identifier" });
    }

    if (wallet.userId.toString() === req.user._id.toString()) {
      return res.status(400).json({ found: false, message: "Cannot transfer funds to your own wallet" });
    }

    if (wallet.isFrozen) {
      return res.status(403).json({ found: false, message: "Recipient wallet is currently restricted" });
    }

    const last4 = wallet.accountNumber.slice(-4);
    res.json({
      found: true,
      maskedName: maskName(user.fullName),
      maskedAccount: `****${last4}`,
      verified: true,
    });
  } catch (error) {
    next(error);
  }
};
