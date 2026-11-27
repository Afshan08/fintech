import express from "express";
import { runSimulation, listScenarios } from "../controllers/simulatorController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);
router.use(authorize("analyst", "admin"));

router.post("/run", runSimulation);
router.get("/scenarios", listScenarios);

export default router;
