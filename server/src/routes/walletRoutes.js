import express from "express";
import { getMyWallet, depositFunds } from "../controllers/walletController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);

router.get("/me", getMyWallet);
// Only administrator can deposit / credit balance
router.post("/deposit", authorize("admin"), depositFunds);

export default router;
