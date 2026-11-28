import { User } from "../models/User.js";
import { Wallet } from "../models/Wallet.js";
import { AuditLog } from "../models/AuditLog.js";
import { Transaction } from "../models/Transaction.js";
import { Alert } from "../models/Alert.js";
import { InvestigationCase } from "../models/InvestigationCase.js";
import { EscalationRequest } from "../models/EscalationRequest.js";
import { FraudRule } from "../models/FraudRule.js";
import { logAuditEvent } from "../services/auditService.js";
import { ensureDefaultRules } from "../services/fraudEngine.js";
import { broadcastThreatEvent } from "../services/threatStream.js";

export const getAuditLogs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;

    const total = await AuditLog.countDocuments();
    const logs = await AuditLog.find()
      .populate("actorId", "fullName email role")
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      logs,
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

export const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().select("-passwordHash").sort({ createdAt: -1 });
    const wallets = await Wallet.find();

    const userWithWallets = users.map((u) => {
      const wallet = wallets.find((w) => w.userId.toString() === u._id.toString());
      return {
        ...u.toObject(),
        wallet: wallet || null,
      };
    });

    res.json(userWithWallets);
  } catch (error) {
    next(error);
  }
};

export const createPrivilegedUser = async (req, res, next) => {
  try {
    const { fullName, email, password, role } = req.body;

    if (!fullName || !email || !password || !role) {
      return res.status(400).json({ message: "Full name, email, password, and role are required" });
    }

    if (!["analyst", "admin", "customer"].includes(role)) {
      return res.status(400).json({ message: "Role must be 'analyst', 'admin', or 'customer'" });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    const bcrypt = (await import("bcryptjs")).default;
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      fullName: fullName.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role,
      status: "active",
      region: "North America",
    });

    // Create a wallet for customer or analyst if needed
    const accountNumber = "ACC" + Math.floor(10000000 + Math.random() * 90000000);
    const wallet = await Wallet.create({
      userId: user._id,
      accountNumber,
      balance: role === "customer" ? 5000 : 1000,
    });

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "PRIVILEGED_USER_CREATED",
      targetEntity: "User",
      targetId: user._id.toString(),
      metadata: { createdEmail: user.email, role: user.role },
    });

    res.status(201).json({
      message: `Successfully created ${role} account for ${user.email}`,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        status: user.status,
      },
      wallet,
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, isFrozen } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (status && ["active", "suspended"].includes(status)) {
      user.status = status;
      await user.save();
    }

    let wallet = null;
    if (typeof isFrozen === "boolean") {
      wallet = await Wallet.findOneAndUpdate(
        { userId: id },
        { isFrozen },
        { new: true }
      );
    }

    if (req.body.adjustBalance && !isNaN(Number(req.body.adjustBalance))) {
      const adjustment = Number(req.body.adjustBalance);
      wallet = await Wallet.findOne({ userId: id });
      if (wallet) {
        wallet.balance = Math.max(0, wallet.balance + adjustment);
        await wallet.save();
      }
    }

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "ADMIN_USER_UPDATED",
      targetEntity: "User",
      targetId: id,
      metadata: { status, isFrozen },
    });

    res.json({
      message: "User status updated successfully",
      user,
      wallet,
    });
  } catch (error) {
    next(error);
  }
};

export const getKPIs = async (req, res, next) => {
  try {
    const totalTransactions = await Transaction.countDocuments();
    const flaggedTransactions = await Transaction.countDocuments({ status: "flagged" });
    const totalAlerts = await Alert.countDocuments();
    const openCases = await InvestigationCase.countDocuments({ status: { $in: ["open", "under_review"] } });
    const resolvedCases = await InvestigationCase.countDocuments({ status: "resolved" });

    // Calculate volume
    const volumeAgg = await Transaction.aggregate([
      { $group: { _id: null, totalVolume: { $sum: "$amount" } } },
    ]);
    const totalVolume = volumeAgg[0]?.totalVolume || 0;

    const flaggedVolumeAgg = await Transaction.aggregate([
      { $match: { status: "flagged" } },
      { $group: { _id: null, flaggedVolume: { $sum: "$amount" } } },
    ]);
    const flaggedVolume = flaggedVolumeAgg[0]?.flaggedVolume || 0;

    const alertSeverityAgg = await Alert.aggregate([
      { $group: { _id: "$severity", count: { $sum: 1 } } },
    ]);

    res.json({
      totalTransactions,
      flaggedTransactions,
      flaggedPercentage: totalTransactions ? ((flaggedTransactions / totalTransactions) * 100).toFixed(1) : 0,
      totalAlerts,
      openCases,
      resolvedCases,
      totalVolume,
      flaggedVolume,
      alertSeverity: alertSeverityAgg,
    });
  } catch (error) {
    next(error);
  }
};

export const getCustomerAnalytics = async (req, res, next) => {
  try {
    // 1. Total customers
    const totalCustomers = await User.countDocuments({ role: "customer" });

    // 2. Customers joined today (midnight to midnight)
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const customersToday = await User.countDocuments({
      role: "customer",
      createdAt: { $gte: startOfToday, $lte: endOfToday },
    });

    // 3. Customers grouped by region
    const regionAggregation = await User.aggregate([
      { $match: { role: "customer" } },
      {
        $group: {
          _id: { $ifNull: ["$region", "North America"] },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]);

    // 4. Customers who have at least one flagged transaction
    const flaggedCustomerIds = await Transaction.distinct("senderUserId", {
      status: "flagged",
    });

    const flaggedCustomersCount = flaggedCustomerIds.length;
    const flaggedPercentageOfCustomers = totalCustomers
      ? ((flaggedCustomersCount / totalCustomers) * 100).toFixed(1)
      : 0;

    // 5. Recent registered customer listing with their wallet & fraud status
    const customers = await User.find({ role: "customer" })
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .limit(50);

    const wallets = await Wallet.find({
      userId: { $in: customers.map((c) => c._id) },
    });

    const enrichedCustomers = customers.map((c) => {
      const wallet = wallets.find((w) => w.userId.toString() === c._id.toString());
      const hasFraudFlag = flaggedCustomerIds.some(
        (id) => id.toString() === c._id.toString()
      );
      return {
        _id: c._id,
        fullName: c.fullName,
        email: c.email,
        region: c.region || "North America",
        status: c.status,
        createdAt: c.createdAt,
        walletBalance: wallet ? wallet.balance : 0,
        isFrozen: wallet ? wallet.isFrozen : false,
        hasFraudFlag,
      };
    });

    res.json({
      totalCustomers,
      customersToday,
      flaggedCustomersCount,
      flaggedPercentageOfCustomers,
      regionBreakdown: regionAggregation.map((r) => ({
        region: r._id,
        count: r.count,
        percentage: totalCustomers ? ((r.count / totalCustomers) * 100).toFixed(1) : 0,
      })),
      recentCustomers: enrichedCustomers,
    });
  } catch (error) {
    next(error);
  }
};

export const getEscalations = async (req, res, next) => {
  try {
    const escalations = await EscalationRequest.find()
      .populate("caseId", "caseNumber status outcome priority notes")
      .populate({
        path: "transactionId",
        populate: [
          { path: "senderUserId", select: "fullName email" },
          { path: "receiverUserId", select: "fullName email" },
        ],
      })
      .populate("targetUserId", "fullName email status")
      .populate("requestedBy", "fullName email")
      .populate("reviewedBy", "fullName email")
      .sort({ createdAt: -1 });

    res.json(escalations);
  } catch (error) {
    next(error);
  }
};

export const reviewEscalation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { decision, adminNotes } = req.body;

    if (!["approved", "rejected"].includes(decision)) {
      return res.status(400).json({ message: "Decision must be 'approved' or 'rejected'" });
    }

    const escalation = await EscalationRequest.findById(id);
    if (!escalation) {
      return res.status(404).json({ message: "Escalation request not found" });
    }
    if (escalation.status !== "pending") {
      return res.status(400).json({ message: "Escalation request has already been reviewed" });
    }

    const invCase = await InvestigationCase.findById(escalation.caseId);

    if (decision === "approved") {
      if (escalation.recommendedAction === "freeze_wallet" || escalation.recommendedAction === "freeze_and_refund") {
        await Wallet.findOneAndUpdate(
          { userId: escalation.targetUserId },
          { isFrozen: true }
        );
      }

      if (escalation.recommendedAction === "suspend_account") {
        await User.findByIdAndUpdate(escalation.targetUserId, { status: "suspended" });
        await Wallet.findOneAndUpdate(
          { userId: escalation.targetUserId },
          { isFrozen: true }
        );
      }

      if (escalation.recommendedAction === "freeze_and_refund" && escalation.transactionId) {
        const tx = await Transaction.findById(escalation.transactionId);
        if (tx && tx.status === "flagged") {
          // Return held escrow funds back to the sender
          await Wallet.findByIdAndUpdate(tx.senderWalletId, {
            $inc: { balance: tx.amount },
          });
          tx.status = "reversed";
          await tx.save();

          await Transaction.create({
            senderWalletId: tx.receiverWalletId,
            receiverWalletId: tx.senderWalletId,
            senderUserId: tx.receiverUserId,
            receiverUserId: tx.senderUserId,
            amount: tx.amount,
            type: "refund",
            status: "completed",
            reference: `Escrow refund for flagged tx ${tx._id.toString().slice(-6)}`,
          });
        }
      }

      if (invCase) {
        invCase.status = "resolved";
        invCase.outcome = "account_locked";
        if (adminNotes && adminNotes.trim()) {
          invCase.notes.push({
            analystId: req.user._id,
            analystName: `${req.user.fullName} (Admin)`,
            text: `[ADMIN APPROVED] ${adminNotes.trim()}`,
            timestamp: new Date(),
          });
        }
        await invCase.save();
      }
    } else {
      if (invCase) {
        invCase.status = "under_review";
        if (adminNotes && adminNotes.trim()) {
          invCase.notes.push({
            analystId: req.user._id,
            analystName: `${req.user.fullName} (Admin)`,
            text: `[ADMIN REJECTED] ${adminNotes.trim()}`,
            timestamp: new Date(),
          });
        }
        await invCase.save();
      }
    }

    escalation.status = decision;
    escalation.reviewedBy = req.user._id;
    escalation.adminNotes = adminNotes?.trim() || "";
    escalation.reviewedAt = new Date();
    await escalation.save();

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: `ESCALATION_${decision.toUpperCase()}`,
      targetEntity: "EscalationRequest",
      targetId: escalation._id.toString(),
      metadata: {
        requestNumber: escalation.requestNumber,
        recommendedAction: escalation.recommendedAction,
        adminNotes: escalation.adminNotes,
      },
    });

    res.json(escalation);
  } catch (error) {
    next(error);
  }
};

export const getFraudRules = async (req, res, next) => {
  try {
    await ensureDefaultRules();
    const rules = await FraudRule.find()
      .populate("updatedBy", "fullName email")
      .sort({ ruleType: 1, thresholdValue: -1 });
    res.json({ rules });
  } catch (error) {
    next(error);
  }
};

export const createFraudRule = async (req, res, next) => {
  try {
    const { key, name, description, ruleType, thresholdValue, windowSeconds, severity, enabled } =
      req.body;

    if (!key || !name || !ruleType || thresholdValue === undefined) {
      return res.status(400).json({
        message: "key, name, ruleType, and thresholdValue are required",
      });
    }

    const numericThreshold = Number(thresholdValue);
    if (isNaN(numericThreshold) || numericThreshold < 1) {
      return res.status(400).json({ message: "thresholdValue must be a number >= 1" });
    }

    const normalizedKey = key.trim().toUpperCase().replace(/\s+/g, "_");
    const existing = await FraudRule.findOne({ key: normalizedKey });
    if (existing) {
      return res.status(409).json({ message: `Fraud rule with key '${normalizedKey}' already exists` });
    }

    const rule = await FraudRule.create({
      key: normalizedKey,
      name: name.trim(),
      description: description?.trim() || "",
      ruleType,
      thresholdValue: numericThreshold,
      windowSeconds: windowSeconds ? Number(windowSeconds) : 60,
      severity: severity || "high",
      enabled: typeof enabled === "boolean" ? enabled : true,
      updatedBy: req.user._id,
    });

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "FRAUD_RULE_CREATED",
      targetEntity: "FraudRule",
      targetId: rule._id.toString(),
      metadata: { key: rule.key, ruleType: rule.ruleType, thresholdValue: rule.thresholdValue },
    });

    broadcastThreatEvent("rule_updated", { action: "created", rule });

    res.status(201).json({ rule });
  } catch (error) {
    next(error);
  }
};

export const updateFraudRule = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, ruleType, thresholdValue, windowSeconds, severity, enabled } =
      req.body;

    const rule = await FraudRule.findById(id);
    if (!rule) {
      return res.status(404).json({ message: "Fraud rule not found" });
    }

    if (name !== undefined) rule.name = name.trim();
    if (description !== undefined) rule.description = description.trim();
    if (ruleType !== undefined) rule.ruleType = ruleType;
    if (thresholdValue !== undefined) {
      const numericThreshold = Number(thresholdValue);
      if (isNaN(numericThreshold) || numericThreshold < 1) {
        return res.status(400).json({ message: "thresholdValue must be a number >= 1" });
      }
      rule.thresholdValue = numericThreshold;
    }
    if (windowSeconds !== undefined) {
      const numericWindow = Number(windowSeconds);
      if (isNaN(numericWindow) || numericWindow < 1) {
        return res.status(400).json({ message: "windowSeconds must be a number >= 1" });
      }
      rule.windowSeconds = numericWindow;
    }
    if (severity !== undefined) rule.severity = severity;
    if (typeof enabled === "boolean") rule.enabled = enabled;
    rule.updatedBy = req.user._id;

    await rule.save();

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "FRAUD_RULE_UPDATED",
      targetEntity: "FraudRule",
      targetId: rule._id.toString(),
      metadata: {
        key: rule.key,
        thresholdValue: rule.thresholdValue,
        enabled: rule.enabled,
        severity: rule.severity,
      },
    });

    broadcastThreatEvent("rule_updated", { action: "updated", rule });

    res.json({ rule });
  } catch (error) {
    next(error);
  }
};

export const deleteFraudRule = async (req, res, next) => {
  try {
    const { id } = req.params;
    const rule = await FraudRule.findByIdAndDelete(id);
    if (!rule) {
      return res.status(404).json({ message: "Fraud rule not found" });
    }

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "FRAUD_RULE_DELETED",
      targetEntity: "FraudRule",
      targetId: id,
      metadata: { key: rule.key },
    });

    broadcastThreatEvent("rule_updated", { action: "deleted", ruleId: id, key: rule.key });

    res.json({ message: "Fraud rule deleted", id });
  } catch (error) {
    next(error);
  }
};
