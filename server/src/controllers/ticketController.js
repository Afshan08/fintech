import { ComplaintTicket } from "../models/ComplaintTicket.js";
import { logAuditEvent } from "../services/auditService.js";

export const createTicket = async (req, res, next) => {
  try {
    const { category, subject, description, priority } = req.body;

    if (!subject?.trim() || !description?.trim()) {
      return res.status(400).json({ message: "Subject and description are required" });
    }

    const ticket = await ComplaintTicket.create({
      ticketNumber: `TKT-${Date.now().toString().slice(-6)}`,
      createdBy: req.user._id,
      creatorRole: req.user.role,
      category: category || "other",
      subject: subject.trim(),
      description: description.trim(),
      priority: priority || "medium",
    });

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "COMPLAINT_TICKET_CREATED",
      targetEntity: "ComplaintTicket",
      targetId: ticket._id.toString(),
      metadata: { ticketNumber: ticket.ticketNumber, category: ticket.category },
    });

    res.status(201).json(ticket);
  } catch (error) {
    next(error);
  }
};

export const getMyTickets = async (req, res, next) => {
  try {
    const tickets = await ComplaintTicket.find({ createdBy: req.user._id })
      .populate("resolvedBy", "fullName email")
      .sort({ createdAt: -1 });

    res.json(tickets);
  } catch (error) {
    next(error);
  }
};

export const getAllTickets = async (req, res, next) => {
  try {
    const { role, status } = req.query;
    const query = {};
    if (role && ["customer", "analyst"].includes(role)) query.creatorRole = role;
    if (status) query.status = status;

    const tickets = await ComplaintTicket.find(query)
      .populate("createdBy", "fullName email role")
      .populate("resolvedBy", "fullName email")
      .sort({ createdAt: -1 });

    res.json(tickets);
  } catch (error) {
    next(error);
  }
};

export const updateTicket = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, adminResponse } = req.body;

    const ticket = await ComplaintTicket.findById(id);
    if (!ticket) {
      return res.status(404).json({ message: "Complaint ticket not found" });
    }

    if (status && ["open", "in_progress", "resolved", "closed"].includes(status)) {
      ticket.status = status;
    }
    if (adminResponse !== undefined) {
      ticket.adminResponse = adminResponse.trim();
    }
    if (status === "resolved" || status === "closed") {
      ticket.resolvedBy = req.user._id;
    }

    await ticket.save();

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "COMPLAINT_TICKET_UPDATED",
      targetEntity: "ComplaintTicket",
      targetId: id,
      metadata: { ticketNumber: ticket.ticketNumber, status: ticket.status },
    });

    const populated = await ComplaintTicket.findById(id)
      .populate("createdBy", "fullName email role")
      .populate("resolvedBy", "fullName email");

    res.json(populated);
  } catch (error) {
    next(error);
  }
};
