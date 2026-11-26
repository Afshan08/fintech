import { InvestigationCase } from "../models/InvestigationCase.js";
import { Wallet } from "../models/Wallet.js";
import { Transaction } from "../models/Transaction.js";
import { EscalationRequest } from "../models/EscalationRequest.js";
import { logAuditEvent } from "../services/auditService.js";

const casePopulate = [
  { path: "targetUserId", select: "fullName email status" },
  { path: "assignedTo", select: "fullName email" },
  {
    path: "alerts",
    populate: {
      path: "transactionId",
      populate: [
        { path: "senderUserId", select: "fullName email" },
        { path: "receiverUserId", select: "fullName email" },
      ],
    },
  },
];

export const getCases = async (req, res, next) => {
  try {
    const { status, priority } = req.query;
    const query = {};

    if (status) query.status = status;
    if (priority) query.priority = priority;

    const cases = await InvestigationCase.find(query)
      .populate(casePopulate)
      .sort({ createdAt: -1 });

    res.json(cases);
  } catch (error) {
    next(error);
  }
};

export const getCaseById = async (req, res, next) => {
  try {
    const invCase = await InvestigationCase.findById(req.params.id).populate(casePopulate);

    if (!invCase) {
      return res.status(404).json({ message: "Investigation case not found" });
    }

    res.json(invCase);
  } catch (error) {
    next(error);
  }
};

export const createCase = async (req, res, next) => {
  try {
    const { targetUserId, priority, description } = req.body;
    const caseNumber = `CASE-${Date.now().toString().slice(-6)}`;

    const invCase = await InvestigationCase.create({
      caseNumber,
      targetUserId,
      assignedTo: req.user._id,
      priority: priority || "medium",
      status: "open",
      notes: [
        {
          analystId: req.user._id,
          analystName: req.user.fullName,
          text: description || "Manually initiated case",
          timestamp: new Date(),
        },
      ],
    });

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "CASE_CREATED",
      targetEntity: "InvestigationCase",
      targetId: invCase._id.toString(),
      metadata: { caseNumber, targetUserId },
    });

    res.status(201).json(invCase);
  } catch (error) {
    next(error);
  }
};

export const updateCase = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, priority, assignedTo, outcome } = req.body;

    const invCase = await InvestigationCase.findById(id).populate({
      path: "alerts",
      populate: { path: "transactionId" },
    });
    if (!invCase) {
      return res.status(404).json({ message: "Investigation case not found" });
    }

    if (status) invCase.status = status;
    if (priority) invCase.priority = priority;
    if (assignedTo !== undefined) invCase.assignedTo = assignedTo;
    if (outcome) {
      if (outcome === "account_locked" && req.user.role !== "admin") {
        return res.status(403).json({
          message: "Analysts cannot lock accounts directly. Please escalate to Admin.",
        });
      }
      invCase.outcome = outcome;

      // If cleared or false positive, release any escrow-held flagged transactions to the receiver
      if (outcome === "cleared" || outcome === "false_positive") {
        const seenTxIds = new Set();
        for (const alert of invCase.alerts || []) {
          const tx = alert.transactionId;
          if (tx && tx.status === "flagged" && !seenTxIds.has(tx._id.toString())) {
            seenTxIds.add(tx._id.toString());
            await Wallet.findByIdAndUpdate(tx.receiverWalletId, {
              $inc: { balance: tx.amount },
            });
            await Transaction.findByIdAndUpdate(tx._id, { status: "completed" });
            await logAuditEvent({
              actorId: req.user._id,
              actorRole: req.user.role,
              action: "ESCROW_FUNDS_RELEASED",
              targetEntity: "Transaction",
              targetId: tx._id.toString(),
              metadata: { caseNumber: invCase.caseNumber, amount: tx.amount, outcome },
            });
          }
        }
      }
    }

    await invCase.save();

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "CASE_UPDATED",
      targetEntity: "InvestigationCase",
      targetId: id,
      metadata: { status, outcome },
    });

    const populated = await InvestigationCase.findById(id).populate(casePopulate);
    res.json(populated);
  } catch (error) {
    next(error);
  }
};

export const addCaseNote = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    if (!text || text.trim() === "") {
      return res.status(400).json({ message: "Note text is required" });
    }

    const invCase = await InvestigationCase.findById(id);
    if (!invCase) {
      return res.status(404).json({ message: "Case not found" });
    }

    invCase.notes.push({
      analystId: req.user._id,
      analystName: req.user.fullName,
      text: text.trim(),
      timestamp: new Date(),
    });

    await invCase.save();

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "CASE_NOTE_ADDED",
      targetEntity: "InvestigationCase",
      targetId: id,
      metadata: { noteLength: text.length },
    });

    const populated = await InvestigationCase.findById(id).populate(casePopulate);
    res.json(populated);
  } catch (error) {
    next(error);
  }
};

export const escalateCase = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { recommendedAction, reason } = req.body;

    if (!["freeze_wallet", "suspend_account", "freeze_and_refund"].includes(recommendedAction)) {
      return res.status(400).json({ message: "Valid recommendedAction is required" });
    }

    const invCase = await InvestigationCase.findById(id).populate({
      path: "alerts",
      populate: { path: "transactionId" },
    });
    if (!invCase) {
      return res.status(404).json({ message: "Investigation case not found" });
    }

    const existingPending = await EscalationRequest.findOne({
      caseId: invCase._id,
      status: "pending",
    });
    if (existingPending) {
      return res.status(400).json({ message: "A pending escalation request already exists for this case" });
    }

    const linkedTx = invCase.alerts?.find((a) => a.transactionId)?.transactionId || null;

    if (reason && reason.trim()) {
      invCase.notes.push({
        analystId: req.user._id,
        analystName: req.user.fullName,
        text: `[ESCALATION - ${recommendedAction.replace(/_/g, " ").toUpperCase()}] ${reason.trim()}`,
        timestamp: new Date(),
      });
    }
    invCase.status = "escalated";
    await invCase.save();

    const escalation = await EscalationRequest.create({
      requestNumber: `ESC-${Date.now().toString().slice(-6)}`,
      caseId: invCase._id,
      transactionId: linkedTx ? linkedTx._id : null,
      targetUserId: invCase.targetUserId,
      requestedBy: req.user._id,
      recommendedAction,
      reason: reason?.trim() || "Escalated by analyst for admin enforcement",
    });

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "CASE_ESCALATED_TO_ADMIN",
      targetEntity: "EscalationRequest",
      targetId: escalation._id.toString(),
      metadata: {
        caseNumber: invCase.caseNumber,
        requestNumber: escalation.requestNumber,
        recommendedAction,
      },
    });

    const populatedCase = await InvestigationCase.findById(id).populate(casePopulate);
    res.status(201).json({ case: populatedCase, escalation });
  } catch (error) {
    next(error);
  }
};
