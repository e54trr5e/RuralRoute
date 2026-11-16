
import express from "express";

import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/roleMiddleware.js";

import {
  createWarehouse,
  getWarehouses,
  getWarehouseById,
  updateWarehouse,
  deleteWarehouse,
} from "../controllers/warehouseController.js";

const router = express.Router();

// All warehouse routes require authentication
router.use(protect);

// Get all warehouses
router.get("/", getWarehouses);

// Get warehouse by ID
router.get("/:id", getWarehouseById);

// Create warehouse
router.post(
  "/",
  authorize("admin", "warehouse_manager"),
  createWarehouse
);

// Update warehouse
router.put(
  "/:id",
  authorize("admin", "warehouse_manager"),
  updateWarehouse
);

// Delete warehouse
router.delete(
  "/:id",
  authorize("admin"),
  deleteWarehouse
);

export default router;
