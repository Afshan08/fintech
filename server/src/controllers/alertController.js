import { Alert } from "../models/Alert.js";
import { logAuditEvent } from "../services/auditService.js";

export const getAlerts = async (req, res, next) => {
  try {
    const { status, severity } = req.query;
    const query = {};

    if (status) query.status = status;
    if (severity) query.severity = severity;

    const alerts = await Alert.find(query)
      .populate("transactionId")
      .populate("userId", "fullName email")
      .sort({ createdAt: -1 });

    res.json(alerts);
  } catch (error) {
    next(error);
  }
};

export const updateAlertStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!["new", "linked_to_case", "dismissed"].includes(status)) {
      return res.status(400).json({ message: "Invalid alert status" });
    }

    const alert = await Alert.findByIdAndUpdate(id, { status }, { new: true });
    if (!alert) {
      return res.status(404).json({ message: "Alert not found" });
    }

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "ALERT_STATUS_UPDATED",
      targetEntity: "Alert",
      targetId: id,
      metadata: { status },
    });

    res.json(alert);
  } catch (error) {
    next(error);
  }
};
