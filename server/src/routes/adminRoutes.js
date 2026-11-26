import express from "express";
import {
  getAuditLogs,
  getUsers,
  updateUserStatus,
  getKPIs,
  getCustomerAnalytics,
  getEscalations,
  reviewEscalation,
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
router.patch("/users/:id/status", updateUserStatus);
router.get("/customers/analytics", getCustomerAnalytics);
router.get("/escalations", getEscalations);
router.patch("/escalations/:id", reviewEscalation);

export default router;
