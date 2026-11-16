
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Warehouse from "../models/Warehouse.js";
import User from "../models/User.js";
import getManagerWarehouse from "../utils/getManagerWarehouse.js";

// ============================================
// HELPERS
// ============================================

const isManager = (user) => user?.role === "warehouse_manager";
const isAdmin = (user) => user?.role === "admin";
const isRetailer = (user) => user?.role === "retailer";

// ============================================
// CREATE ORDER
// ============================================

export const createOrder = async (req, res) => {
  try {
    const {
      retailer,
      shopName,
      deliveryAddress,
      coordinates,
      products,
      totalWeightTons,
      priority,
      warehouse,
      expectedDeliveryDate,
    } = req.body;

    if (
      !deliveryAddress?.village?.trim() ||
      !deliveryAddress?.district?.trim() ||
      !deliveryAddress?.state?.trim() ||
      !Array.isArray(coordinates) ||
      coordinates.length !== 2 ||
      !coordinates.every(Number.isFinite) ||
      coordinates[0] < -180 ||
      coordinates[0] > 180 ||
      coordinates[1] < -90 ||
      coordinates[1] > 90 ||
      !Array.isArray(products) ||
      products.length === 0 ||
      !Number.isFinite(Number(totalWeightTons)) ||
      Number(totalWeightTons) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid order and delivery details.",
      });
    }

    if (!["retailer", "warehouse_manager", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to create orders.",
      });
    }

    let selectedWarehouse;

    // Retailer: automatically select nearest active warehouse.
    if (isRetailer(req.user)) {
      selectedWarehouse = await Warehouse.findOne({
        status: "Active",
        location: {
          $near: {
            $geometry: {
              type: "Point",
              coordinates,
            },
          },
        },
      });

      if (!selectedWarehouse) {
        return res.status(404).json({
          success: false,
          message:
            "No active warehouse is available for this delivery location.",
        });
      }
    }

    // Warehouse Manager: resolve and force their own warehouse.
    if (isManager(req.user)) {
      const managerWarehouseId = await getManagerWarehouse(req.user);

      if (!managerWarehouseId) {
        return res.status(403).json({
          success: false,
          message: "No active warehouse is assigned to your account.",
        });
      }

      selectedWarehouse = await Warehouse.findOne({
        _id: managerWarehouseId,
        status: "Active",
        manager: req.user._id,
      });

      if (!selectedWarehouse) {
        return res.status(404).json({
          success: false,
          message: "Your assigned active warehouse was not found.",
        });
      }
    }

    // Admin: can select any active warehouse.
    if (isAdmin(req.user)) {
      if (!mongoose.isValidObjectId(warehouse)) {
        return res.status(400).json({
          success: false,
          message: "Please select a valid warehouse.",
        });
      }

      selectedWarehouse = await Warehouse.findOne({
        _id: warehouse,
        status: "Active",
      });

      if (!selectedWarehouse) {
        return res.status(404).json({
          success: false,
          message: "Active warehouse not found.",
        });
      }
    }

    // Get retailer identity from logged-in account.
    let retailerDetails = retailer;

    if (isRetailer(req.user)) {
      const account = await User.findById(req.user._id).select("name phone");

      if (!account) {
        return res.status(404).json({
          success: false,
          message: "Customer account not found.",
        });
      }

      retailerDetails = {
        name: account.name,
        phone: account.phone || "",
        shopName: shopName?.trim() || "",
      };
    }

    if (!retailerDetails?.name?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Retailer details are required.",
      });
    }

    const orderId = `ORD-${Date.now()}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    const order = await Order.create({
      orderId,
      retailer: retailerDetails,
      deliveryAddress,
      location: {
        type: "Point",
        coordinates,
      },
      products,
      totalWeightTons: Number(totalWeightTons),
      priority: isRetailer(req.user) ? "Medium" : priority || "Medium",
      warehouse: selectedWarehouse._id,
      expectedDeliveryDate,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Order created successfully.",
      order,
      selectedWarehouse: {
        name: selectedWarehouse.name,
        warehouseCode: selectedWarehouse.warehouseCode,
        city: selectedWarehouse.city,
      },
    });
  } catch (error) {
    console.error("Create order error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to create order.",
    });
  }
};

// ============================================
// GET ALL ORDERS
// ============================================

export const getOrders = async (req, res) => {
  try {
    const {
      status,
      priority,
      warehouse,
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};

    if (isRetailer(req.user)) {
      filter.createdBy = req.user._id;
    } else if (isManager(req.user)) {
      const managerWarehouseId = await getManagerWarehouse(req.user);

      if (!managerWarehouseId) {
        return res.status(403).json({
          success: false,
          message: "No active warehouse is assigned to your account.",
        });
      }

      filter.warehouse = managerWarehouseId;

      if (
        warehouse &&
        warehouse.toString() !== managerWarehouseId.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "You cannot access another warehouse's orders.",
        });
      }
    } else if (!isAdmin(req.user)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to view orders.",
      });
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    if (warehouse && isAdmin(req.user)) {
      if (!mongoose.isValidObjectId(warehouse)) {
        return res.status(400).json({
          success: false,
          message: "Invalid warehouse ID.",
        });
      }

      filter.warehouse = warehouse;
    }

    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate("warehouse", "name warehouseCode city state")
        .populate("assignedVehicle", "vehicleId registrationNumber")
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * pageSize)
        .limit(pageSize),

      Order.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: orders.length,
      total,
      currentPage,
      totalPages: Math.ceil(total / pageSize),
      orders,
    });
  } catch (error) {
    console.error("Get orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve orders.",
    });
  }
};

// ============================================
// GET SINGLE ORDER
// ============================================

export const getOrderById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const filter = { _id: req.params.id };

    if (isRetailer(req.user)) {
      filter.createdBy = req.user._id;
    } else if (isManager(req.user)) {
      const managerWarehouseId = await getManagerWarehouse(req.user);

      if (!managerWarehouseId) {
        return res.status(403).json({
          success: false,
          message: "No active warehouse is assigned to your account.",
        });
      }

      filter.warehouse = managerWarehouseId;
    } else if (!isAdmin(req.user)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to access this order.",
      });
    }

    const order = await Order.findOne(filter)
      .populate("warehouse", "name warehouseCode city state")
      .populate("assignedVehicle", "vehicleId registrationNumber");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found or you do not have access to it.",
      });
    }

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    console.error("Get order error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve order.",
    });
  }
};

// ============================================
// UPDATE ORDER
// ============================================

export const updateOrder = async (req, res) => {
  try {
    if (!["admin", "warehouse_manager"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to update orders.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const allowedFields = [
      "retailer",
      "deliveryAddress",
      "products",
      "totalWeightTons",
      "priority",
      "expectedDeliveryDate",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (req.body.coordinates !== undefined) {
      const coordinates = req.body.coordinates;

      if (
        !Array.isArray(coordinates) ||
        coordinates.length !== 2 ||
        !coordinates.every(Number.isFinite) ||
        coordinates[0] < -180 ||
        coordinates[0] > 180 ||
        coordinates[1] < -90 ||
        coordinates[1] > 90
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Please provide valid longitude and latitude coordinates.",
        });
      }

      updates.location = {
        type: "Point",
        coordinates,
      };
    }

    if (
      updates.totalWeightTons !== undefined &&
      (!Number.isFinite(Number(updates.totalWeightTons)) ||
        Number(updates.totalWeightTons) <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Order weight must be greater than zero.",
      });
    }

    const filter = { _id: req.params.id };

    if (isManager(req.user)) {
      const managerWarehouseId = await getManagerWarehouse(req.user);

      if (!managerWarehouseId) {
        return res.status(403).json({
          success: false,
          message: "No active warehouse is assigned to your account.",
        });
      }

      filter.warehouse = managerWarehouseId;
    }

    const order = await Order.findOneAndUpdate(filter, updates, {
      new: true,
      runValidators: true,
    })
      .populate("warehouse", "name warehouseCode city state")
      .populate("assignedVehicle", "vehicleId registrationNumber");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found or you do not have access to it.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order updated successfully.",
      order,
    });
  } catch (error) {
    console.error("Update order error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to update order.",
    });
  }
};

// ============================================
// CANCEL ORDER
// ============================================

export const cancelOrder = async (req, res) => {
  try {
    if (!["admin", "warehouse_manager", "retailer"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to cancel orders.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const filter = { _id: req.params.id };

    if (isRetailer(req.user)) {
      filter.createdBy = req.user._id;
    } else if (isManager(req.user)) {
      const managerWarehouseId = await getManagerWarehouse(req.user);

      if (!managerWarehouseId) {
        return res.status(403).json({
          success: false,
          message: "No active warehouse is assigned to your account.",
        });
      }

      filter.warehouse = managerWarehouseId;
    }

    const order = await Order.findOne(filter);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found or you do not have access to it.",
      });
    }

    // Retailers can only cancel Pending or Confirmed orders.
    if (
      isRetailer(req.user) &&
      !["Pending", "Confirmed"].includes(order.status)
    ) {
      return res.status(400).json({
        success: false,
        message: "You can only cancel pending or confirmed orders.",
      });
    }

    if (["Delivered", "Cancelled"].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: "This order cannot be cancelled.",
      });
    }

    order.status = "Cancelled";
    await order.save();

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      order,
    });
  } catch (error) {
    console.error("Cancel order error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel order.",
    });
  }
};
