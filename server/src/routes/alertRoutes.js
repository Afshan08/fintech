import express from "express";
import { getAlerts, updateAlertStatus } from "../controllers/alertController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);
router.use(authorize("analyst", "admin"));

router.get("/", getAlerts);
router.patch("/:id", updateAlertStatus);

export default router;
