import { AuditLog } from "../models/AuditLog.js";

export const logAuditEvent = async ({
  actorId = null,
  actorRole = "system",
  action,
  targetEntity,
  targetId = "",
  ipAddress = "127.0.0.1",
  metadata = {},
}) => {
  try {
    await AuditLog.create({
      actorId,
      actorRole,
      action,
      targetEntity,
      targetId,
      ipAddress,
      metadata,
      timestamp: new Date(),
    });
  } catch (err) {
    console.error("Failed to log audit event:", err.message);
  }
};
