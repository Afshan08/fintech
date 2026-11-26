import express from "express";
import {
  createTransfer,
  getMyTransactions,
  getAllTransactions,
} from "../controllers/transactionController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);

// Customer endpoints
router.post("/transfers", createTransfer);
router.get("/transactions/me", getMyTransactions);

// Analyst & Admin endpoints
router.get("/transactions", authorize("analyst", "admin"), getAllTransactions);

export default router;
