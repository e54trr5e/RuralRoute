
import express from "express";

import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/roleMiddleware.js";

import {
  createShipment,
  getShipments,
  getMyShipments,
  getShipmentById,
  updateShipmentStatus,
  assignShipmentResources,
  getMyDriverShipments,
  getMyDriverShipmentById,
  startDriverShipment,
  updateDriverStop,
} from "../controllers/shipmentController.js";

const router = express.Router();

router.use(protect);

// Retailer
router.get("/my", authorize("retailer"), getMyShipments);

// Driver routes
router.get(
  "/driver/my",
  authorize("driver"),
  getMyDriverShipments
);

router.get(
  "/driver/:id",
  authorize("driver"),
  getMyDriverShipmentById
);

router.patch(
  "/driver/:id/status",
  authorize("driver"),
  startDriverShipment
);

router.patch(
  "/driver/:id/stops/:stopId",
  authorize("driver"),
  updateDriverStop
);

// Admin and warehouse manager routes
router.get("/", authorize("admin", "warehouse_manager"), getShipments);

router.get(
  "/:id",
  authorize("admin", "warehouse_manager"),
  getShipmentById
);

router.post(
  "/",
  authorize("admin", "warehouse_manager"),
  createShipment
);

router.patch(
  "/:id/assign",
  authorize("admin", "warehouse_manager"),
  assignShipmentResources
);

router.patch(
  "/:id/status",
  authorize("admin", "warehouse_manager"),
  updateShipmentStatus
);

export default router;
