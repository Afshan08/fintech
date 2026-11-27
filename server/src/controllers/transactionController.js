import { Wallet } from "../models/Wallet.js";
import { User } from "../models/User.js";
import { Transaction } from "../models/Transaction.js";
import { evaluateFraudRules, handleFraudAlertsAndCases } from "../services/fraudEngine.js";
import { logAuditEvent } from "../services/auditService.js";

export const createTransfer = async (req, res, next) => {
  try {
    const { receiverIdentifier, amount, reference } = req.body;
    const transferAmount = Number(amount);

    if (isNaN(transferAmount) || transferAmount <= 0) {
      return res.status(400).json({ message: "Valid positive amount is required" });
    }

    if (!receiverIdentifier) {
      return res.status(400).json({ message: "Receiver email or account number is required" });
    }

    const digitsOnly = String(receiverIdentifier).replace(/[\s-]/g, "");
    if (/^\d{13,19}$/.test(digitsOnly)) {
      return res.status(400).json({
        message: "Card numbers cannot be used for P2P transfers (PCI-DSS policy). Use an email address or account number.",
      });
    }

    // Fetch Sender Wallet
    const senderWallet = await Wallet.findOne({ userId: req.user._id });
    if (!senderWallet) {
      return res.status(404).json({ message: "Sender wallet not found" });
    }

    if (senderWallet.isFrozen) {
      return res.status(403).json({ message: "Your wallet is frozen. Transfers are prohibited." });
    }

    if (senderWallet.cardFrozen) {
      return res
        .status(403)
        .json({ message: "Virtual card is frozen. Unfreeze your card to send transfers." });
    }

    const dailyLimit = senderWallet.dailyLimit ?? 5000;
    if (transferAmount > dailyLimit) {
      return res.status(400).json({
        message: `Transfer exceeds your virtual card daily limit ($${dailyLimit.toLocaleString()})`,
      });
    }

    if (senderWallet.balance < transferAmount) {
      return res.status(400).json({
        message: `Insufficient funds. Current balance: $${senderWallet.balance.toLocaleString()}`,
      });
    }

    // Find Receiver (by email or account number)
    let receiverUser = null;
    let receiverWallet = null;

    if (receiverIdentifier.includes("@")) {
      receiverUser = await User.findOne({ email: receiverIdentifier.toLowerCase().trim() });
      if (receiverUser) {
        receiverWallet = await Wallet.findOne({ userId: receiverUser._id });
      }
    } else {
      receiverWallet = await Wallet.findOne({ accountNumber: receiverIdentifier.trim() });
      if (receiverWallet) {
        receiverUser = await User.findById(receiverWallet.userId);
      }
    }

    if (!receiverWallet || !receiverUser) {
      return res.status(404).json({ message: "Recipient wallet/user not found" });
    }

    if (receiverWallet._id.toString() === senderWallet._id.toString()) {
      return res.status(400).json({ message: "Cannot transfer funds to your own wallet" });
    }

    if (receiverUser.status === "suspended" || receiverWallet.isFrozen) {
      return res.status(403).json({ message: "Recipient account is restricted and cannot receive transfers" });
    }

    // Evaluate Fraud Rules
    const fraudFlags = await evaluateFraudRules({
      senderUserId: req.user._id,
      amount: transferAmount,
    });

    const isFlagged = fraudFlags.length > 0;
    const txStatus = isFlagged ? "flagged" : "completed";

    // Atomic debit from sender; credit receiver immediately only if not flagged (escrow hold if flagged)
    const debitedSender = await Wallet.findOneAndUpdate(
      {
        _id: senderWallet._id,
        isFrozen: false,
        cardFrozen: { $ne: true },
        balance: { $gte: transferAmount },
      },
      { $inc: { balance: -transferAmount } },
      { new: true }
    );

    if (!debitedSender) {
      return res.status(400).json({
        message: "Insufficient funds or wallet/card is restricted",
      });
    }

    if (!isFlagged) {
      await Wallet.findByIdAndUpdate(receiverWallet._id, {
        $inc: { balance: transferAmount },
      });
    }

    // Create Transaction Record
    const transaction = await Transaction.create({
      senderWalletId: senderWallet._id,
      receiverWalletId: receiverWallet._id,
      senderUserId: req.user._id,
      receiverUserId: receiverUser._id,
      amount: transferAmount,
      type: "transfer",
      status: txStatus,
      reference: reference || "Simulated transfer",
    });

    // Handle alerts and automated cases if flagged
    let openedCase = null;
    if (isFlagged) {
      openedCase = await handleFraudAlertsAndCases({
        transaction,
        flags: fraudFlags,
      });
    }

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: isFlagged ? "TRANSFER_FLAGGED_BY_FRAUD_ENGINE" : "TRANSFER_COMPLETED",
      targetEntity: "Transaction",
      targetId: transaction._id.toString(),
      metadata: {
        amount: transferAmount,
        recipientEmail: receiverUser.email,
        status: txStatus,
        flags: fraudFlags.map((f) => f.rule),
      },
    });

    res.status(201).json({
      message: isFlagged
        ? "Transfer placed on escrow hold and flagged for analyst review"
        : "Transfer completed successfully",
      transaction,
      isFlagged,
      flags: fraudFlags,
      caseNumber: openedCase ? openedCase.caseNumber : null,
      currentBalance: debitedSender.balance,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyTransactions = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";
    const status = req.query.status || "";

    const query = {
      $or: [{ senderUserId: req.user._id }, { receiverUserId: req.user._id }],
    };

    if (status) {
      query.status = status;
    }

    if (search) {
      query.reference = { $regex: search, $options: "i" };
    }

    const total = await Transaction.countDocuments(query);
    const transactions = await Transaction.find(query)
      .populate("senderUserId", "fullName email")
      .populate("receiverUserId", "fullName email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllTransactions = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 15;
    const status = req.query.status || "";
    const minAmount = req.query.minAmount ? Number(req.query.minAmount) : 0;

    const query = {};
    if (status) query.status = status;
    if (minAmount > 0) query.amount = { $gte: minAmount };

    const total = await Transaction.countDocuments(query);
    const transactions = await Transaction.find(query)
      .populate("senderUserId", "fullName email")
      .populate("receiverUserId", "fullName email")
      .populate("senderWalletId", "accountNumber")
      .populate("receiverWalletId", "accountNumber")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getTransactionGraph = async (req, res, next) => {
  try {
    const wallets = await Wallet.find();
    const users = await User.find({
      _id: { $in: wallets.map((w) => w.userId) },
    }).select("fullName email role status");

    const userMap = new Map(users.map((u) => [u._id.toString(), u]));

    const statsAgg = await Transaction.aggregate([
      {
        $group: {
          _id: "$senderUserId",
          totalVolume: { $sum: "$amount" },
          flaggedCount: {
            $sum: { $cond: [{ $eq: ["$status", "flagged"] }, 1, 0] },
          },
        },
      },
    ]);

    const statsMap = new Map(
      statsAgg.map((s) => [
        s._id.toString(),
        { totalVolume: s.totalVolume, flaggedCount: s.flaggedCount },
      ])
    );

    const nodes = wallets
      .map((wallet) => {
        const user = userMap.get(wallet.userId.toString());
        if (!user) return null;
        const stats = statsMap.get(user._id.toString()) || { totalVolume: 0, flaggedCount: 0 };
        return {
          id: user._id.toString(),
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          status: user.status,
          accountNumber: wallet.accountNumber,
          balance: wallet.balance,
          isFrozen: wallet.isFrozen,
          flaggedCount: stats.flaggedCount,
          totalVolume: stats.totalVolume,
        };
      })
      .filter(Boolean);

    const recentTransactions = await Transaction.find()
      .sort({ createdAt: -1 })
      .limit(150);

    const edges = recentTransactions.map((tx) => ({
      id: tx._id.toString(),
      source: tx.senderUserId.toString(),
      target: tx.receiverUserId.toString(),
      amount: tx.amount,
      status: tx.status,
      type: tx.type,
      reference: tx.reference,
      createdAt: tx.createdAt,
    }));

    res.json({ nodes, edges });
  } catch (error) {
    next(error);
  }
};
