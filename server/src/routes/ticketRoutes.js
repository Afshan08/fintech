import express from "express";
import {
  createTicket,
  getMyTickets,
  getAllTickets,
  updateTicket,
} from "../controllers/ticketController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);

// Customer & Analyst routes
router.post("/", authorize("customer", "analyst"), createTicket);
router.get("/me", authorize("customer", "analyst"), getMyTickets);

// Admin routes
router.get("/", authorize("admin"), getAllTickets);
router.patch("/:id", authorize("admin"), updateTicket);

export default router;
