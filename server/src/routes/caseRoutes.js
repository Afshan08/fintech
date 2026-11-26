import express from "express";
import {
  getCases,
  getCaseById,
  createCase,
  updateCase,
  addCaseNote,
  escalateCase,
} from "../controllers/caseController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);
router.use(authorize("analyst", "admin"));

router.get("/", getCases);
router.post("/", createCase);
router.get("/:id", getCaseById);
router.patch("/:id", updateCase);
router.post("/:id/notes", addCaseNote);
router.post("/:id/escalate", escalateCase);

export default router;
