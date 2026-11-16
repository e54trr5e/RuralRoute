
import express from "express";
import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/roleMiddleware.js";

import {
  getProfile,
  updateProfile,
  getDrivers,
  createDriver,
  createWarehouseManager,
  getManagedUsers,
  updateManagedUserStatus,
  updateManagedDriver,
} from "../controllers/userController.js";

const router = express.Router();

router.use(protect);

// Profile
router.get("/profile", getProfile);
router.put("/profile", updateProfile);

// Driver management
router.get(
  "/drivers",
  authorize("admin", "warehouse_manager"),
  getDrivers
);

router.post(
  "/drivers",
  authorize("admin"),
  createDriver
);

// Warehouse Manager management
router.post(
  "/warehouse-managers",
  authorize("admin"),
  createWarehouseManager
);

// Admin managed users
router.get(
  "/managed",
  authorize("admin"),
  getManagedUsers
);

router.patch(
  "/managed/:id/status",
  authorize("admin"),
  updateManagedUserStatus
);

// Update driver details
router.put(
  "/managed/:id",
  authorize("admin"),
  updateManagedDriver
);

export default router;
