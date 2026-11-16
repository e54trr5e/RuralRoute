
import mongoose from "mongoose";
import Shipment from "../models/Shipment.js";
import Order from "../models/Order.js";
import Vehicle from "../models/Vehicle.js";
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
// CREATE SHIPMENT
// ============================================

export const createShipment = async (req, res) => {
  try {
    if (!["admin", "warehouse_manager"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to create shipments.",
      });
    }

    const {
      warehouse,
      orders,
      vehicle,
      routeGeometry,
      routeDistanceKm,
      estimatedDurationMinutes,
      estimatedFuelCost,
    } = req.body;

    if (!warehouse || !mongoose.isValidObjectId(warehouse)) {
      return res.status(400).json({
        success: false,
        message: "A valid warehouse ID is required.",
      });
    }

    let selectedWarehouseId = warehouse;

    // Warehouse managers can only use their own warehouse.
    if (isManager(req.user)) {
      const managerWarehouseId = await getManagerWarehouse(req.user);

      if (!managerWarehouseId) {
        return res.status(403).json({
          success: false,
          message: "No active warehouse is assigned to your account.",
        });
      }

      if (warehouse.toString() !== managerWarehouseId.toString()) {
        return res.status(403).json({
          success: false,
          message: "You cannot create shipments for another warehouse.",
        });
      }

      selectedWarehouseId = managerWarehouseId;
    }

    // Validate order IDs.
    if (!Array.isArray(orders) || orders.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one order is required.",
      });
    }

    if (orders.some((id) => !mongoose.isValidObjectId(id))) {
      return res.status(400).json({
        success: false,
        message: "One or more order IDs are invalid.",
      });
    }

    const uniqueOrderIds = [...new Set(orders.map(String))];

    if (uniqueOrderIds.length !== orders.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate orders are not allowed.",
      });
    }

    // Verify active warehouse.
    const warehouseExists = await Warehouse.findOne({
      _id: selectedWarehouseId,
      status: "Active",
    });

    if (!warehouseExists) {
      return res.status(404).json({
        success: false,
        message: "Active warehouse not found.",
      });
    }

    // Fetch only orders belonging to this warehouse.
    const selectedOrders = await Order.find({
      _id: { $in: uniqueOrderIds },
      warehouse: selectedWarehouseId,
    });

    if (selectedOrders.length !== uniqueOrderIds.length) {
      return res.status(400).json({
        success: false,
        message:
          "Some orders do not exist or belong to another warehouse.",
      });
    }

    // Validate order statuses.
    const unavailableOrder = selectedOrders.find(
      (order) => !["Pending", "Confirmed"].includes(order.status)
    );

    if (unavailableOrder) {
      return res.status(400).json({
        success: false,
        message: `Order ${unavailableOrder.orderId} cannot be included in a shipment.`,
      });
    }

    // Calculate total shipment weight.
    const totalWeightTons = selectedOrders.reduce(
      (total, order) => total + order.totalWeightTons,
      0
    );

    // Validate optional vehicle.
    let selectedVehicle = null;
    let selectedDriver = null;

    if (vehicle) {
      if (!mongoose.isValidObjectId(vehicle)) {
        return res.status(400).json({
          success: false,
          message: "Invalid vehicle ID.",
        });
      }

      selectedVehicle = await Vehicle.findById(vehicle);

      if (!selectedVehicle || selectedVehicle.status !== "Available") {
        return res.status(400).json({
          success: false,
          message: "Vehicle is unavailable.",
        });
      }

      if (
        !selectedVehicle.warehouse ||
        selectedVehicle.warehouse.toString() !==
          selectedWarehouseId.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "Vehicle does not belong to this warehouse.",
        });
      }

      if (
        selectedVehicle.currentLoadTons + totalWeightTons >
        selectedVehicle.capacityTons
      ) {
        return res.status(400).json({
          success: false,
          message: "Shipment weight exceeds vehicle capacity.",
        });
      }

      // A vehicle selected during shipment creation must have
      // an active driver assigned to this warehouse.
      if (selectedVehicle.driver) {
        selectedDriver = await User.findOne({
          _id: selectedVehicle.driver,
          role: "driver",
          isActive: true,
          warehouse: selectedWarehouseId,
        });
      }

      if (!selectedDriver) {
        return res.status(400).json({
          success: false,
          message:
            "The selected vehicle must have an active driver assigned to this warehouse.",
        });
      }

      // Prevent assigning a driver already handling another shipment.
      const occupiedDriverShipment = await Shipment.findOne({
        driver: selectedDriver._id,
        status: {
          $in: [
            "Assigned",
            "In Transit",
            "Partially Delivered",
            "Delayed",
          ],
        },
      });

      if (occupiedDriverShipment) {
        return res.status(400).json({
          success: false,
          message:
            "The vehicle's driver is already assigned to another active shipment.",
        });
      }
    }

    // Create delivery stops.
    const stops = selectedOrders.map((order, index) => ({
      order: order._id,
      village: order.deliveryAddress.village,
      location: {
        type: "Point",
        coordinates: order.location.coordinates,
      },
      sequence: index + 1,
      status: "Pending",
    }));

    // Create shipment.
    const shipment = await Shipment.create({
      shipmentId: `SHP-${Date.now()}`,
      warehouse: selectedWarehouseId,
      orders: selectedOrders.map((order) => order._id),
      vehicle: selectedVehicle?._id || null,
      driver: selectedDriver?._id || null,
      stops,
      totalWeightTons,
      status: selectedVehicle ? "Assigned" : "Planned",
      routeGeometry: routeGeometry || undefined,
      routeDistanceKm: Number(routeDistanceKm) || 0,
      estimatedDurationMinutes:
        Number(estimatedDurationMinutes) || 0,
      estimatedFuelCost: Number(estimatedFuelCost) || 0,

      optimizationDetails: {
        algorithm: "OR-Tools",
        loadUtilizationPercentage: selectedVehicle
          ? Number(
              (
                (totalWeightTons / selectedVehicle.capacityTons) *
                100
              ).toFixed(2)
            )
          : 0,
      },
    });

    // Update selected orders to Consolidated.
    await Order.updateMany(
      {
        _id: { $in: selectedOrders.map((order) => order._id) },
      },
      {
        $set: { status: "Consolidated" },
      }
    );

    // Reserve vehicle and update its load.
    if (selectedVehicle) {
      const reservedVehicle = await Vehicle.findOneAndUpdate(
        {
          _id: selectedVehicle._id,
          warehouse: selectedWarehouseId,
          status: "Available",
          $expr: {
            $lte: [
              {
                $add: ["$currentLoadTons", totalWeightTons],
              },
              "$capacityTons",
            ],
          },
        },
        {
          $inc: {
            currentLoadTons: totalWeightTons,
          },
          $set: {
            status: "On Delivery",
            driver: selectedDriver._id,
            driverName: selectedDriver.name,
            driverPhone: selectedDriver.phone || "",
          },
        },
        { new: true }
      );

      if (!reservedVehicle) {
        // Roll back shipment and order consolidation.
        await Shipment.findByIdAndDelete(shipment._id);

        await Order.updateMany(
          { _id: { $in: selectedOrders.map((order) => order._id) } },
          { $set: { status: "Confirmed" } }
        );

        return res.status(409).json({
          success: false,
          message:
            "Vehicle is no longer available or has insufficient capacity.",
        });
      }
    }

    const populatedShipment = await Shipment.findById(shipment._id)
      .populate("warehouse")
      .populate("orders")
      .populate("vehicle")
      .populate("driver");

    return res.status(201).json({
      success: true,
      message: "Shipment created successfully.",
      data: populatedShipment,
    });
  } catch (error) {
    console.error("Create shipment error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create shipment.",
    });
  }
};

// ============================================
// GET ALL SHIPMENTS (ADMIN / WAREHOUSE MANAGER)
// ============================================

export const getShipments = async (req, res) => {
  try {
    if (!["admin", "warehouse_manager"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to view all shipments.",
      });
    }

    const { status, warehouse, page = 1, limit = 10 } = req.query;

    const filter = {};

    // Restrict managers to their own warehouse.
    if (isManager(req.user)) {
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
          message: "You cannot access another warehouse's shipments.",
        });
      }
    }

    if (status) {
      filter.status = status;
    }

    if (warehouse && isAdmin(req.user)) {
      if (!mongoose.isValidObjectId(warehouse)) {
        return res.status(400).json({
          success: false,
          message: "Invalid warehouse ID.",
        });
      }

      filter.warehouse = warehouse;
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));

    const [shipments, total] = await Promise.all([
      Shipment.find(filter)
        .populate("warehouse", "name warehouseCode city")
        .populate(
          "orders",
          "orderId retailer deliveryAddress totalWeightTons status"
        )
        .populate("vehicle", "vehicleId registrationNumber vehicleType")
        .populate("driver", "name phone")
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),

      Shipment.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: shipments.length,
      total,
      page: pageNumber,
      pages: Math.ceil(total / pageSize),
      data: shipments,
    });
  } catch (error) {
    console.error("Get shipments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve shipments.",
    });
  }
};

// ============================================
// GET SHIPMENTS BELONGING TO LOGGED-IN RETAILER
// ============================================

export const getMyShipments = async (req, res) => {
  try {
    if (!isRetailer(req.user)) {
      return res.status(403).json({
        success: false,
        message: "This endpoint is only available to retailers.",
      });
    }

    // Find only this retailer's orders.
    const retailerOrders = await Order.find({
      createdBy: req.user._id,
    }).select("_id");

    const orderIds = retailerOrders.map((order) => order._id);

    const ownOrderIds = new Set(orderIds.map((id) => String(id)));

    if (orderIds.length === 0) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
      });
    }

    // Find shipments containing this retailer's orders.
    const shipments = await Shipment.find({
      orders: { $in: orderIds },
    })
      .populate({
        path: "orders",
        match: { createdBy: req.user._id },
        select: "orderId retailer deliveryAddress totalWeightTons status",
      })
      .populate("warehouse", "name warehouseCode city state location")
      .populate("vehicle", "vehicleId registrationNumber vehicleType")
      .populate("driver", "name phone")
      .sort({ createdAt: -1 });

    // Prepare customer-specific shipment information.
    const customerShipments = shipments
      .map((shipment) => {
        const shipmentData = shipment.toObject();

        // Keep only this retailer's orders.
        shipmentData.orders = shipmentData.orders.filter(Boolean);

        // Keep only this retailer's delivery stops.
        shipmentData.stops = shipmentData.stops
          .filter((stop) => ownOrderIds.has(String(stop.order)))
          .sort((a, b) => a.sequence - b.sequence);

        // Prepare coordinates for the customer map.
        const customerCoordinates = [];

        const warehouseCoordinates =
          shipmentData.warehouse?.location?.coordinates;

        if (
          Array.isArray(warehouseCoordinates) &&
          warehouseCoordinates.length === 2 &&
          warehouseCoordinates.every(Number.isFinite)
        ) {
          customerCoordinates.push(warehouseCoordinates);
        }

        shipmentData.stops.forEach((stop) => {
          const stopCoordinates = stop.location?.coordinates;

          if (
            Array.isArray(stopCoordinates) &&
            stopCoordinates.length === 2 &&
            stopCoordinates.every(Number.isFinite)
          ) {
            customerCoordinates.push(stopCoordinates);
          }
        });

        shipmentData.customerRoute = {
          coordinates: customerCoordinates,
          routeType: "customer-specific-direct",
        };

        // Never expose the full shared shipment route.
        delete shipmentData.routeGeometry;

        return shipmentData;
      })
      .filter((shipment) => shipment.orders.length > 0);

    return res.status(200).json({
      success: true,
      count: customerShipments.length,
      data: customerShipments,
    });
  } catch (error) {
    console.error("Get customer shipments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve your shipments.",
    });
  }
};

// ============================================
// GET SINGLE SHIPMENT (ADMIN / WAREHOUSE MANAGER)
// ============================================

export const getShipmentById = async (req, res) => {
  try {
    if (!["admin", "warehouse_manager"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to access this shipment.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment ID.",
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

    const shipment = await Shipment.findOne(filter)
      .populate("warehouse")
      .populate("orders")
      .populate("vehicle")
      .populate("driver")
      .populate("stops.order");

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found or you do not have access to it.",
      });
    }

    return res.status(200).json({
      success: true,
      data: shipment,
    });
  } catch (error) {
    console.error("Get shipment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve shipment.",
    });
  }
};

// ============================================
// UPDATE SHIPMENT STATUS
// ============================================

export const updateShipmentStatus = async (req, res) => {
  try {
    if (!["admin", "warehouse_manager"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to update shipment status.",
      });
    }

    const { status } = req.body;

    const allowedStatuses = [
      "Planned",
      "Assigned",
      "In Transit",
      "Partially Delivered",
      "Delivered",
      "Delayed",
      "Cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment status.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment ID.",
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

    const shipment = await Shipment.findOne(filter);

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found or you do not have access to it.",
      });
    }

    if (["Delivered", "Cancelled"].includes(shipment.status)) {
      return res.status(400).json({
        success: false,
        message: "This shipment is already completed or cancelled.",
      });
    }

    // Dispatch shipment.
    if (status === "In Transit") {
      if (!shipment.vehicle || !shipment.driver) {
        return res.status(400).json({
          success: false,
          message: "Assign both a vehicle and a driver before dispatching.",
        });
      }

      if (shipment.status !== "Assigned") {
        return res.status(400).json({
          success: false,
          message: "Only assigned shipments can be dispatched.",
        });
      }

      shipment.dispatchedAt = new Date();
    }

    // Complete shipment and delivery stops.
    if (status === "Delivered") {
      shipment.completedAt = new Date();

      shipment.stops.forEach((stop) => {
        if (stop.status !== "Delivered") {
          stop.status = "Delivered";
          stop.deliveredAt = new Date();
        }
      });

      await Order.updateMany(
        { _id: { $in: shipment.orders } },
        {
          $set: {
            status: "Delivered",
            deliveredAt: new Date(),
          },
        }
      );

      // Release assigned vehicle.
      if (shipment.vehicle) {
        await Vehicle.findByIdAndUpdate(shipment.vehicle, {
          $set: {
            status: "Available",
            currentLoadTons: 0,
            driver: null,
            driverName: "",
            driverPhone: "",
          },
        });
      }
    }

    // Cancel shipment and release vehicle.
    if (status === "Cancelled") {
      if (shipment.vehicle) {
        await Vehicle.findByIdAndUpdate(shipment.vehicle, {
          $set: {
            status: "Available",
            currentLoadTons: 0,
            driver: null,
            driverName: "",
            driverPhone: "",
          },
        });
      }
    }

    shipment.status = status;

    await shipment.save();

    return res.status(200).json({
      success: true,
      message: "Shipment status updated successfully.",
      data: shipment,
    });
  } catch (error) {
    console.error("Update shipment status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update shipment status.",
    });
  }
};

// ============================================
// ASSIGN VEHICLE AND DRIVER TO SHIPMENT
// ============================================

export const assignShipmentResources = async (req, res) => {
  try {
    if (!["admin", "warehouse_manager"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to assign shipment resources.",
      });
    }

    const { vehicleId, driverId } = req.body;
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment ID.",
      });
    }

    if (
      !mongoose.isValidObjectId(vehicleId) ||
      !mongoose.isValidObjectId(driverId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid vehicle and driver IDs are required.",
      });
    }

    const shipmentFilter = { _id: id };

    if (isManager(req.user)) {
      const managerWarehouseId = await getManagerWarehouse(req.user);

      if (!managerWarehouseId) {
        return res.status(403).json({
          success: false,
          message: "No active warehouse is assigned to your account.",
        });
      }

      shipmentFilter.warehouse = managerWarehouseId;
    }

    const shipment = await Shipment.findOne(shipmentFilter);

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found or you do not have access to it.",
      });
    }

    if (shipment.status !== "Planned") {
      return res.status(400).json({
        success: false,
        message: "Only planned shipments can be assigned.",
      });
    }

    if (shipment.vehicle || shipment.driver) {
      return res.status(400).json({
        success: false,
        message: "This shipment already has assigned resources.",
      });
    }

    // Validate vehicle.
    const vehicle = await Vehicle.findById(vehicleId);

    if (!vehicle || vehicle.status !== "Available") {
      return res.status(400).json({
        success: false,
        message: "Selected vehicle is unavailable.",
      });
    }

    if (
      !vehicle.warehouse ||
      vehicle.warehouse.toString() !== shipment.warehouse.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "Vehicle does not belong to this shipment's warehouse.",
      });
    }

    if (
      vehicle.currentLoadTons + shipment.totalWeightTons >
      vehicle.capacityTons
    ) {
      return res.status(400).json({
        success: false,
        message: "Shipment weight exceeds vehicle capacity.",
      });
    }

    // Validate driver belongs to the same warehouse.
    const driver = await User.findOne({
      _id: driverId,
      role: "driver",
      isActive: true,
      warehouse: shipment.warehouse,
    });

    if (!driver) {
      return res.status(400).json({
        success: false,
        message:
          "Selected driver is invalid, inactive, or belongs to another warehouse.",
      });
    }

    // Prevent assigning a driver already handling another active shipment.
    const occupiedDriverShipment = await Shipment.findOne({
      driver: driver._id,
      status: {
        $in: [
          "Assigned",
          "In Transit",
          "Partially Delivered",
          "Delayed",
        ],
      },
    });

    if (occupiedDriverShipment) {
      return res.status(400).json({
        success: false,
        message:
          "This driver is already assigned to another active shipment.",
      });
    }

    // Reserve the vehicle atomically.
    const reservedVehicle = await Vehicle.findOneAndUpdate(
      {
        _id: vehicle._id,
        warehouse: shipment.warehouse,
        status: "Available",
        $expr: {
          $lte: [
            {
              $add: ["$currentLoadTons", shipment.totalWeightTons],
            },
            "$capacityTons",
          ],
        },
      },
      {
        $inc: {
          currentLoadTons: shipment.totalWeightTons,
        },
        $set: {
          status: "On Delivery",
          driver: driver._id,
          driverName: driver.name,
          driverPhone: driver.phone || "",
        },
      },
      { new: true }
    );

    if (!reservedVehicle) {
      return res.status(409).json({
        success: false,
        message:
          "Vehicle is no longer available or has insufficient capacity.",
      });
    }

    // Assign resources to shipment.
    shipment.vehicle = reservedVehicle._id;
    shipment.driver = driver._id;
    shipment.status = "Assigned";

    shipment.optimizationDetails.loadUtilizationPercentage = Number(
      (
        (shipment.totalWeightTons / reservedVehicle.capacityTons) *
        100
      ).toFixed(2)
    );

    try {
      await shipment.save();
    } catch (saveError) {
      // Release the reserved vehicle if shipment saving fails.
      await Vehicle.findByIdAndUpdate(reservedVehicle._id, {
        $inc: {
          currentLoadTons: -shipment.totalWeightTons,
        },
        $set: {
          status: "Available",
          driver: null,
          driverName: "",
          driverPhone: "",
        },
      });

      throw saveError;
    }

    const populatedShipment = await Shipment.findById(shipment._id)
      .populate("warehouse")
      .populate("orders")
      .populate("vehicle")
      .populate("driver");

    return res.status(200).json({
      success: true,
      message: "Vehicle and driver assigned successfully.",
      data: populatedShipment,
    });
  } catch (error) {
    console.error("Assign shipment resources error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to assign vehicle and driver.",
    });
  }
};

// ============================================
// DRIVER: GET MY ASSIGNED SHIPMENTS
// ============================================

export const getMyDriverShipments = async (req, res) => {
  try {
    const shipments = await Shipment.find({
      driver: req.user._id,
      status: {
        $in: ["Assigned", "In Transit", "Partially Delivered", "Delayed"],
      },
    })
      .populate("warehouse", "name warehouseCode city state")
      .populate(
        "orders",
        "orderId retailer deliveryAddress totalWeightTons status"
      )
      .populate("vehicle", "vehicleId registrationNumber vehicleType")
      .populate("stops.order", "orderId retailer deliveryAddress status")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: shipments.length,
      data: shipments,
    });
  } catch (error) {
    console.error("Get driver shipments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve assigned shipments.",
    });
  }
};


// ============================================
// DRIVER: GET ONE ASSIGNED SHIPMENT
// ============================================

export const getMyDriverShipmentById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment ID.",
      });
    }

    const shipment = await Shipment.findOne({
      _id: req.params.id,
      driver: req.user._id,
    })
      .populate("warehouse", "name warehouseCode city state location")
      .populate("orders")
      .populate("vehicle")
      .populate("stops.order");

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found or not assigned to you.",
      });
    }

    return res.status(200).json({
      success: true,
      data: shipment,
    });
  } catch (error) {
    console.error("Get driver shipment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve shipment.",
    });
  }
};


// ============================================
// DRIVER: START ASSIGNED SHIPMENT
// ============================================

export const startDriverShipment = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment ID.",
      });
    }

    const shipment = await Shipment.findOne({
      _id: req.params.id,
      driver: req.user._id,
    });

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found or not assigned to you.",
      });
    }

    if (shipment.status !== "Assigned") {
      return res.status(400).json({
        success: false,
        message: "Only assigned shipments can be started.",
      });
    }

    if (!shipment.vehicle) {
      return res.status(400).json({
        success: false,
        message: "A vehicle must be assigned before starting delivery.",
      });
    }

    shipment.status = "In Transit";
    shipment.dispatchedAt = new Date();

    await shipment.save();

    return res.status(200).json({
      success: true,
      message: "Delivery started successfully.",
      data: shipment,
    });
  } catch (error) {
    console.error("Start driver shipment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to start delivery.",
    });
  }
};


// ============================================
// DRIVER: UPDATE AN ASSIGNED DELIVERY STOP
// ============================================

export const updateDriverStop = async (req, res) => {
  try {
    const { id, stopId } = req.params;
    const { status } = req.body;

    if (
      !mongoose.isValidObjectId(id) ||
      !mongoose.isValidObjectId(stopId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment or stop ID.",
      });
    }

    if (!["Reached", "Delivered"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Stop status must be Reached or Delivered.",
      });
    }

    const shipment = await Shipment.findOne({
      _id: id,
      driver: req.user._id,
    });

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found or not assigned to you.",
      });
    }

    if (!["In Transit", "Partially Delivered"].includes(shipment.status)) {
      return res.status(400).json({
        success: false,
        message: "Start the shipment before updating delivery stops.",
      });
    }

    const stop = shipment.stops.id(stopId);

    if (!stop) {
      return res.status(404).json({
        success: false,
        message: "Delivery stop not found.",
      });
    }

    if (stop.status === "Delivered") {
      return res.status(400).json({
        success: false,
        message: "This delivery stop is already completed.",
      });
    }

    if (status === "Reached") {
      stop.status = "Reached";
      stop.actualArrival = new Date();
    }

    if (status === "Delivered") {
      stop.status = "Delivered";
      stop.deliveredAt = new Date();

      await Order.findByIdAndUpdate(stop.order, {
        $set: {
          status: "Delivered",
          deliveredAt: new Date(),
        },
      });
    }

    const allStopsDelivered = shipment.stops.every(
      (item) => item.status === "Delivered"
    );

    const someStopsDelivered = shipment.stops.some(
      (item) => item.status === "Delivered"
    );

    if (allStopsDelivered) {
      shipment.status = "Delivered";
      shipment.completedAt = new Date();

      // Release the vehicle after the final delivery.
      if (shipment.vehicle) {
        await Vehicle.findByIdAndUpdate(shipment.vehicle, {
          $inc: {
            currentLoadTons: -shipment.totalWeightTons,
          },
          $set: {
            status: "Available",
            driver: null,
            driverName: "",
            driverPhone: "",
          },
        });
      }
    } else if (someStopsDelivered) {
      shipment.status = "Partially Delivered";
    }

    await shipment.save();

    return res.status(200).json({
      success: true,
      message: allStopsDelivered
        ? "All deliveries completed successfully."
        : status === "Reached"
          ? "You have reached the delivery location."
          : "Delivery stop marked as delivered.",
      data: shipment,
    });
  } catch (error) {
    console.error("Update driver stop error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update delivery stop.",
    });
  }
};
