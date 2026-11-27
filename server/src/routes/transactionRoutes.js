import express from "express";
import {
  createTransfer,
  getMyTransactions,
  getAllTransactions,
  getTransactionGraph,
} from "../controllers/transactionController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);

// Customer endpoints
router.post("/transfers", createTransfer);
router.get("/transactions/me", getMyTransactions);

// Analyst & Admin endpoints
router.get("/transactions", authorize("analyst", "admin"), getAllTransactions);
router.get("/transactions/graph", authorize("analyst", "admin"), getTransactionGraph);

export default router;
