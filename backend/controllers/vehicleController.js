
import mongoose from "mongoose";
import Vehicle from "../models/Vehicle.js";
import User from "../models/User.js";
import Warehouse from "../models/Warehouse.js";

// ==========================================
// HELPER: GET MANAGER'S WAREHOUSE
// ==========================================

const getManagerWarehouse = async (userId) => {
  const warehouse = await Warehouse.findOne({
    manager: userId,
    status: "Active",
  });

  if (!warehouse) {
    throw new Error("No active warehouse assigned to this manager.");
  }

  return warehouse;
};

// ==========================================
// HELPER: VALIDATE WAREHOUSE
// ==========================================

const validateWarehouseAccess = async (req, warehouseId) => {
  if (!warehouseId) {
    throw new Error("A warehouse must be selected.");
  }

  if (!mongoose.isValidObjectId(warehouseId)) {
    throw new Error("Invalid warehouse ID.");
  }

  const warehouse = await Warehouse.findById(warehouseId);

  if (!warehouse) {
    throw new Error("Warehouse not found.");
  }

  if (warehouse.status !== "Active") {
    throw new Error("Selected warehouse is not active.");
  }

  if (req.user.role === "warehouse_manager") {
    const managedWarehouse = await getManagerWarehouse(req.user._id);

    if (String(managedWarehouse._id) !== String(warehouse._id)) {
      throw new Error("You can only manage vehicles in your warehouse.");
    }
  }

  return warehouse;
};

// ==========================================
// HELPER: VALIDATE DRIVER
// ==========================================

const validateDriver = async (
  driverId,
  warehouseId,
  excludeVehicleId = null
) => {
  if (!driverId) return null;

  if (!mongoose.isValidObjectId(driverId)) {
    throw new Error("Invalid driver ID.");
  }

  if (!warehouseId) {
    throw new Error("Assign a warehouse before assigning a driver.");
  }

  const driver = await User.findOne({
    _id: driverId,
    role: "driver",
    isActive: true,
  });

  if (!driver) {
    throw new Error("Active driver account not found.");
  }

  if (String(driver.warehouse) !== String(warehouseId)) {
    throw new Error(
      "Driver and vehicle must belong to the same warehouse."
    );
  }

  const existingAssignment = await Vehicle.findOne({
    driver: driver._id,
    ...(excludeVehicleId && {
      _id: { $ne: excludeVehicleId },
    }),
  });

  if (existingAssignment) {
    throw new Error(
      `This driver is already assigned to vehicle ${existingAssignment.vehicleId}.`
    );
  }

  return driver;
};

// ==========================================
// CREATE VEHICLE
// ==========================================

export const createVehicle = async (req, res) => {
  try {
    const {
      vehicleId,
      registrationNumber,
      vehicleType,
      capacityTons,
      driver,
      fuelType,
      fuelCostPerKm,
      averageSpeedKmph,
      warehouse,
      currentLocation,
    } = req.body;

    if (
      !vehicleId ||
      !registrationNumber ||
      !vehicleType ||
      capacityTons === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required vehicle details.",
      });
    }

    const existingVehicle = await Vehicle.findOne({
      $or: [
        { vehicleId: vehicleId.toUpperCase() },
        { registrationNumber: registrationNumber.toUpperCase() },
      ],
    });

    if (existingVehicle) {
      return res.status(409).json({
        success: false,
        message: "Vehicle ID or registration number already exists.",
      });
    }

    let selectedWarehouse = null;

    if (req.user.role === "warehouse_manager") {
      selectedWarehouse = await getManagerWarehouse(req.user._id);

      if (
        warehouse &&
        String(warehouse) !== String(selectedWarehouse._id)
      ) {
        return res.status(403).json({
          success: false,
          message: "You can only create vehicles in your warehouse.",
        });
      }
    } else if (warehouse) {
      selectedWarehouse = await validateWarehouseAccess(req, warehouse);
    }

    const selectedDriver = driver
      ? await validateDriver(driver, selectedWarehouse?._id)
      : null;

    const vehicle = await Vehicle.create({
      vehicleId,
      registrationNumber,
      vehicleType,
      capacityTons,
      driver: selectedDriver?._id || null,
      driverName: selectedDriver?.name || "",
      driverPhone: selectedDriver?.phone || "",
      fuelType,
      fuelCostPerKm,
      averageSpeedKmph,
      warehouse: selectedWarehouse?._id || null,
      currentLocation: currentLocation
        ? {
            type: "Point",
            coordinates: currentLocation,
          }
        : undefined,
    });

    return res.status(201).json({
      success: true,
      message: "Vehicle registered successfully.",
      vehicle,
    });
  } catch (error) {
    console.error("Create vehicle error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to register vehicle.",
    });
  }
};

// ==========================================
// GET ALL VEHICLES
// ==========================================

export const getVehicles = async (req, res) => {
  try {
    const filter = {};

    if (req.query.status) {
      filter.status = req.query.status;
    }

    if (req.query.vehicleType) {
      filter.vehicleType = req.query.vehicleType;
    }

    if (req.user.role === "warehouse_manager") {
      const managedWarehouse = await getManagerWarehouse(req.user._id);
      filter.warehouse = managedWarehouse._id;
    } else if (req.query.warehouse) {
      if (!mongoose.isValidObjectId(req.query.warehouse)) {
        return res.status(400).json({
          success: false,
          message: "Invalid warehouse ID.",
        });
      }

      filter.warehouse = req.query.warehouse;
    }

    const vehicles = await Vehicle.find(filter)
      .populate("driver", "name email phone")
      .populate("warehouse", "name warehouseCode city")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: vehicles.length,
      vehicles,
    });
  } catch (error) {
    console.error("Get vehicles error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve vehicles.",
    });
  }
};

// ==========================================
// GET SINGLE VEHICLE
// ==========================================

export const getVehicleById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid vehicle ID.",
      });
    }

    const vehicle = await Vehicle.findById(req.params.id)
      .populate("driver", "name email phone")
      .populate("warehouse", "name warehouseCode city");

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found.",
      });
    }

    if (req.user.role === "warehouse_manager") {
      const managedWarehouse = await getManagerWarehouse(req.user._id);

      if (
        String(vehicle.warehouse?._id || vehicle.warehouse) !==
        String(managedWarehouse._id)
      ) {
        return res.status(403).json({
          success: false,
          message: "You cannot access vehicles outside your warehouse.",
        });
      }
    }

    return res.status(200).json({
      success: true,
      vehicle,
    });
  } catch (error) {
    console.error("Get vehicle error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve vehicle.",
    });
  }
};

// ==========================================
// UPDATE VEHICLE
// ==========================================

export const updateVehicle = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid vehicle ID.",
      });
    }

    const vehicle = await Vehicle.findById(req.params.id);

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found.",
      });
    }

    // Warehouse manager access restriction
    if (req.user.role === "warehouse_manager") {
      const managedWarehouse = await getManagerWarehouse(req.user._id);

      if (String(vehicle.warehouse) !== String(managedWarehouse._id)) {
        return res.status(403).json({
          success: false,
          message: "You cannot update vehicles outside your warehouse.",
        });
      }
    }

    // Prevent critical changes while vehicle is on delivery
    if (vehicle.status === "On Delivery") {
      const restrictedFields = [
        "capacityTons",
        "driver",
        "warehouse",
        "vehicleType",
      ];

      if (
        restrictedFields.some(
          (field) => req.body[field] !== undefined
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Cannot change these details while vehicle is on delivery.",
        });
      }
    }

    // Update allowed fields
    const allowedFields = [
      "vehicleType",
      "capacityTons",
      "fuelType",
      "fuelCostPerKm",
      "averageSpeedKmph",
      "status",
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        vehicle[field] = req.body[field];
      }
    }

    // Resolve target warehouse first
    let targetWarehouse = vehicle.warehouse
      ? await Warehouse.findById(vehicle.warehouse)
      : null;

    if (req.body.warehouse !== undefined) {
      targetWarehouse = req.body.warehouse
        ? await validateWarehouseAccess(req, req.body.warehouse)
        : null;
    }

    // Validate driver against target warehouse
    if (req.body.driver !== undefined) {
      const selectedDriver = req.body.driver
        ? await validateDriver(
            req.body.driver,
            targetWarehouse?._id,
            vehicle._id
          )
        : null;

      vehicle.driver = selectedDriver?._id || null;
      vehicle.driverName = selectedDriver?.name || "";
      vehicle.driverPhone = selectedDriver?.phone || "";
    }

    // Changing warehouse requires compatible driver
    if (req.body.warehouse !== undefined) {
      if (
        vehicle.driver &&
        (!targetWarehouse ||
          String(targetWarehouse._id) === "" ||
          !(await User.exists({
            _id: vehicle.driver,
            warehouse: targetWarehouse._id,
          })))
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Reassign or remove the driver before changing warehouses.",
        });
      }

      vehicle.warehouse = targetWarehouse?._id || null;
    }

    // Update current location
    if (req.body.currentLocation !== undefined) {
      const coordinates = req.body.currentLocation;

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
            "Current location must contain valid longitude and latitude.",
        });
      }

      vehicle.currentLocation = {
        type: "Point",
        coordinates,
      };
    }

    await vehicle.save();

    return res.status(200).json({
      success: true,
      message: "Vehicle updated successfully.",
      vehicle,
    });
  } catch (error) {
    console.error("Update vehicle error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to update vehicle.",
    });
  }
};

// ==========================================
// DELETE VEHICLE
// ==========================================

export const deleteVehicle = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid vehicle ID.",
      });
    }

    const vehicle = await Vehicle.findById(req.params.id);

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found.",
      });
    }

    if (req.user.role === "warehouse_manager") {
      const managedWarehouse = await getManagerWarehouse(req.user._id);

      if (String(vehicle.warehouse) !== String(managedWarehouse._id)) {
        return res.status(403).json({
          success: false,
          message: "You cannot delete vehicles outside your warehouse.",
        });
      }
    }

    if (vehicle.status === "On Delivery") {
      return res.status(400).json({
        success: false,
        message: "Cannot delete a vehicle currently on delivery.",
      });
    }

    await vehicle.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Vehicle deleted successfully.",
    });
  } catch (error) {
    console.error("Delete vehicle error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete vehicle.",
    });
  }
};
