
import express from "express";

import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/roleMiddleware.js";

import {
  createOrder,
  getOrders,
  getOrderById,
  updateOrder,
  cancelOrder,
} from "../controllers/orderController.js";

const router = express.Router();

// All order routes require authentication
router.use(protect);

// Get all orders (with filters)
router.get("/", getOrders);

// Get a specific order
router.get("/:id", getOrderById);

// Create order
router.post(
  "/",
  authorize("admin", "warehouse_manager", "retailer"),
  createOrder
);

// Update order (staff only)
router.put(
  "/:id",
  authorize("admin", "warehouse_manager"),
  updateOrder
);

// Cancel order
router.patch("/:id/cancel", cancelOrder);

export default router;
