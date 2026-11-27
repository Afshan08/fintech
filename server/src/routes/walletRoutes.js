import express from "express";
import {
  getMyWallet,
  depositFunds,
  updateCardControls,
  getVaults,
  createVault,
  fundVault,
  withdrawVault,
  resolveRecipient,
} from "../controllers/walletController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);

router.get("/me", getMyWallet);
router.get("/resolve-recipient", resolveRecipient);
// Only administrator can deposit / credit balance
router.post("/deposit", authorize("admin"), depositFunds);

// Customer Virtual Card Controls & Savings Vaults
router.patch("/card-controls", updateCardControls);
router.get("/vaults", getVaults);
router.post("/vaults", createVault);
router.post("/vaults/:id/fund", fundVault);
router.post("/vaults/:id/withdraw", withdrawVault);

export default router;
