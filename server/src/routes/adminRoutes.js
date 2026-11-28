import express from "express";
import {
  getAuditLogs,
  getUsers,
  createPrivilegedUser,
  updateUserStatus,
  getKPIs,
  getCustomerAnalytics,
  getEscalations,
  reviewEscalation,
  getFraudRules,
  createFraudRule,
  updateFraudRule,
  deleteFraudRule,
} from "../controllers/adminController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);

// Analytics accessible to analyst & admin
router.get("/analytics/kpis", authorize("analyst", "admin"), getKPIs);

// Strictly admin
router.use(authorize("admin"));
router.get("/audit-logs", getAuditLogs);
router.get("/users", getUsers);
router.post("/users", createPrivilegedUser);
router.patch("/users/:id/status", updateUserStatus);
router.get("/customers/analytics", getCustomerAnalytics);
router.get("/escalations", getEscalations);
router.patch("/escalations/:id", reviewEscalation);

router.get("/rules", getFraudRules);
router.post("/rules", createFraudRule);
router.patch("/rules/:id", updateFraudRule);
router.delete("/rules/:id", deleteFraudRule);

export default router;
