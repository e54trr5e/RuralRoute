
import mongoose from "mongoose";
import Warehouse from "../models/Warehouse.js";

// ==========================================
// CREATE WAREHOUSE
// ==========================================
export const createWarehouse = async (req, res) => {
  try {
    const {
      name,
      warehouseCode,
      address,
      city,
      state,
      country,
      capacityTons,
      manager,
    } = req.body;

    // Accept both GeoJSON and the older coordinates format.
    const coordinates =
      req.body.location?.coordinates ?? req.body.coordinates;

    // Validate required fields.
    if (
      !name?.trim() ||
      !warehouseCode?.trim() ||
      !address?.trim() ||
      !city?.trim() ||
      !state?.trim() ||
      !Array.isArray(coordinates) ||
      coordinates.length !== 2 ||
      !coordinates.every((value) => Number.isFinite(Number(value))) ||
      capacityTons === undefined ||
      !Number.isFinite(Number(capacityTons)) ||
      Number(capacityTons) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required warehouse details.",
      });
    }

    // GeoJSON order: [longitude, latitude]
    const [longitude, latitude] = coordinates.map(Number);

    if (
      longitude < -180 ||
      longitude > 180 ||
      latitude < -90 ||
      latitude > 90
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid longitude or latitude.",
      });
    }

    const normalizedCode = warehouseCode.trim().toUpperCase();

    // Check duplicate warehouse code.
    const existingWarehouse = await Warehouse.findOne({
      warehouseCode: normalizedCode,
    });

    if (existingWarehouse) {
      return res.status(409).json({
        success: false,
        message: "Warehouse code already exists.",
      });
    }

    const warehouse = await Warehouse.create({
      name: name.trim(),
      warehouseCode: normalizedCode,
      address: address.trim(),
      city: city.trim(),
      state: state.trim(),
      country: country?.trim() || "India",
      location: {
        type: "Point",
        coordinates: [longitude, latitude],
      },
      capacityTons: Number(capacityTons),
      manager: manager || undefined,
    });

    return res.status(201).json({
      success: true,
      message: "Warehouse created successfully.",
      warehouse,
    });
  } catch (error) {
    console.error("Create warehouse error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Warehouse code already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create warehouse.",
      error: error.message,
    });
  }
};

// ==========================================
// GET ALL WAREHOUSES
// ==========================================
export const getWarehouses = async (req, res) => {
  try {
    const warehouses = await Warehouse.find()
      .populate("manager", "name email phone")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: warehouses.length,
      warehouses,
    });
  } catch (error) {
    console.error("Get warehouses error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch warehouses.",
      error: error.message,
    });
  }
};

// ==========================================
// GET WAREHOUSE BY ID
// ==========================================
export const getWarehouseById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid warehouse ID.",
      });
    }

    const warehouse = await Warehouse.findById(id).populate(
      "manager",
      "name email phone"
    );

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: "Warehouse not found.",
      });
    }

    return res.status(200).json({
      success: true,
      warehouse,
    });
  } catch (error) {
    console.error("Get warehouse by ID error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch warehouse.",
      error: error.message,
    });
  }
};

// ==========================================
// UPDATE WAREHOUSE
// ==========================================
export const updateWarehouse = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid warehouse ID.",
      });
    }

    const warehouse = await Warehouse.findById(id);

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: "Warehouse not found.",
      });
    }

    const {
      name,
      address,
      city,
      state,
      country,
      capacityTons,
      currentLoadTons,
      status,
      manager,
    } = req.body;

    // Update only fields that were provided.
    if (name !== undefined) warehouse.name = name.trim();
    if (address !== undefined) warehouse.address = address.trim();
    if (city !== undefined) warehouse.city = city.trim();
    if (state !== undefined) warehouse.state = state.trim();
    if (country !== undefined) {
      warehouse.country = country.trim() || "India";
    }

    if (capacityTons !== undefined) {
      const capacity = Number(capacityTons);

      if (!Number.isFinite(capacity) || capacity <= 0) {
        return res.status(400).json({
          success: false,
          message: "Capacity must be greater than zero.",
        });
      }

      warehouse.capacityTons = capacity;
    }

    if (currentLoadTons !== undefined) {
      const currentLoad = Number(currentLoadTons);

      if (!Number.isFinite(currentLoad) || currentLoad < 0) {
        return res.status(400).json({
          success: false,
          message: "Current load cannot be negative.",
        });
      }

      warehouse.currentLoadTons = currentLoad;
    }

    if (status !== undefined) {
      warehouse.status = status;
    }

    if (manager !== undefined) {
      warehouse.manager = manager || null;
    }

    // Accept both location.coordinates and coordinates.
    const coordinates =
      req.body.location?.coordinates ?? req.body.coordinates;

    if (coordinates !== undefined) {
      if (
        !Array.isArray(coordinates) ||
        coordinates.length !== 2 ||
        !coordinates.every((value) => Number.isFinite(Number(value)))
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide valid longitude and latitude.",
        });
      }

      const [longitude, latitude] = coordinates.map(Number);

      if (
        longitude < -180 ||
        longitude > 180 ||
        latitude < -90 ||
        latitude > 90
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid longitude or latitude.",
        });
      }

      warehouse.location = {
        type: "Point",
        coordinates: [longitude, latitude],
      };
    }

    await warehouse.save();

    await warehouse.populate("manager", "name email phone");

    return res.status(200).json({
      success: true,
      message: "Warehouse updated successfully.",
      warehouse,
    });
  } catch (error) {
    console.error("Update warehouse error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Warehouse code already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update warehouse.",
      error: error.message,
    });
  }
};

// ==========================================
// DELETE WAREHOUSE
// ==========================================
export const deleteWarehouse = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid warehouse ID.",
      });
    }

    const warehouse = await Warehouse.findById(id);

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: "Warehouse not found.",
      });
    }

    await warehouse.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Warehouse deleted successfully.",
    });
  } catch (error) {
    console.error("Delete warehouse error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete warehouse.",
      error: error.message,
    });
  }
};
