
import express from "express";

import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/roleMiddleware.js";

import {
  createVehicle,
  getVehicles,
  getVehicleById,
  updateVehicle,
  deleteVehicle,
} from "../controllers/vehicleController.js";

const router = express.Router();

// All vehicle routes require authentication
router.use(protect);

// Get all vehicles
router.get("/", getVehicles);

// Get vehicle by ID
router.get("/:id", getVehicleById);

// Register vehicle
router.post(
  "/",
  authorize("admin", "warehouse_manager"),
  createVehicle
);

// Update vehicle
router.put(
  "/:id",
  authorize("admin", "warehouse_manager"),
  updateVehicle
);

// Delete vehicle
router.delete(
  "/:id",
  authorize("admin"),
  deleteVehicle
);

export default router;
