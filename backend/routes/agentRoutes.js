
import express from "express";
import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/roleMiddleware.js";

import {
  runOrderConsolidationAgent,
  getAgentLogs,
  getAgentSummary,
  runRouteOptimizationAgent,
  runFleetManagementAgent,
} from "../controllers/agentController.js";

import { runOrchestrator } from "../controllers/orchestratorController.js";

const router = express.Router();

router.use(protect);

// Agent history and analytics
router.get(
  "/logs",
  authorize("admin", "warehouse_manager"),
  getAgentLogs
);

router.get(
  "/summary",
  authorize("admin", "warehouse_manager"),
  getAgentSummary
);

// Existing agents
router.post(
  "/consolidate-orders",
  authorize("admin", "warehouse_manager"),
  runOrderConsolidationAgent
);

router.post(
  "/optimize-route",
  authorize("admin", "warehouse_manager"),
  runRouteOptimizationAgent
);

// Gemini AI Orchestrator
router.post(
  "/orchestrate",
  authorize("admin", "warehouse_manager"),
  runOrchestrator
);

// Fleet Management AI Agent
router.post(
  "/fleet-management",
  authorize("admin", "warehouse_manager"),
  runFleetManagementAgent
);

export default router;
