import mongoose from "mongoose";
import User from "../models/User.js";
import Warehouse from "../models/Warehouse.js";
import Shipment from "../models/Shipment.js";
import Vehicle from "../models/Vehicle.js";
// ==========================================
// GET LOGGED-IN USER PROFILE
// ==========================================
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate("warehouse", "name warehouseCode city state");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    let managedWarehouse = null;

    if (user.role === "warehouse_manager") {
      managedWarehouse = await Warehouse.findOne({
        manager: user._id,
      }).select("name warehouseCode city state");
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        location: user.location,
        role: user.role,
        warehouse:
          user.warehouse || managedWarehouse || null,
        notificationPreferences: user.notificationPreferences,
      },
    });
  } catch (error) {
    console.error("Get profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch profile.",
    });
  }
};


// ==========================================
// UPDATE LOGGED-IN USER PROFILE
// ==========================================
export const updateProfile = async (req, res) => {
  try {
    const {
      name,
      phone,
      location,
      notificationPreferences,
    } = req.body;

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty.",
        });
      }

      user.name = name.trim();
    }

    if (phone !== undefined) {
      user.phone = String(phone).trim();
    }

    if (location !== undefined) {
      user.location = String(location).trim();
    }

    if (notificationPreferences !== undefined) {
      if (
        !notificationPreferences ||
        typeof notificationPreferences !== "object" ||
        Array.isArray(notificationPreferences)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid notification preferences.",
        });
      }

      const allowedKeys = [
        "delivery",
        "orderConfirmation",
        "delay",
        "email",
      ];

      for (const key of allowedKeys) {
        if (Object.hasOwn(notificationPreferences, key)) {
          if (typeof notificationPreferences[key] !== "boolean") {
            return res.status(400).json({
              success: false,
              message: `Invalid value for ${key}.`,
            });
          }

          user.notificationPreferences[key] =
            notificationPreferences[key];
        }
      }
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        location: user.location,
        role: user.role,
        notificationPreferences: user.notificationPreferences,
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update profile.",
    });
  }
};


// ==========================================
// GET ACTIVE DRIVERS
// ADMIN: All drivers
// WAREHOUSE MANAGER: Own warehouse drivers
// ==========================================
export const getDrivers = async (req, res) => {
  try {
    const filter = {
      role: "driver",
      isActive: true,
    };

    if (req.user.role === "warehouse_manager") {
      const warehouse = await Warehouse.findOne({
        manager: req.user._id,
      }).select("_id");

      if (!warehouse) {
        return res.status(200).json({
          success: true,
          count: 0,
          drivers: [],
        });
      }

      filter.warehouse = warehouse._id;
    }

    const drivers = await User.find(filter)
      .select("name email phone role isActive warehouse")
      .populate("warehouse", "name warehouseCode city")
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      count: drivers.length,
      drivers,
    });
  } catch (error) {
    console.error("Get drivers error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve drivers.",
    });
  }
};


// ==========================================
// CREATE WAREHOUSE MANAGER ACCOUNT
// ADMIN ONLY
// ==========================================
export const createWarehouseManager = async (req, res) => {
  try {
    const { name, email, password, phone, warehouseId } = req.body;

    if (!name || !email || !password || !warehouseId) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password and warehouse are required.",
      });
    }

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      password.length < 6
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter valid details. Password must contain at least 6 characters.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const warehouse = await Warehouse.findById(warehouseId);

    if (!mongoose.isValidObjectId(warehouseId)) {
  return res.status(400).json({
    success: false,
    message: "Invalid warehouse ID.",
  });
}

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: "Warehouse not found.",
      });
    }

    if (warehouse.status !== "Active") {
      return res.status(400).json({
        success: false,
        message: "Cannot assign a manager to an inactive warehouse.",
      });
    }

    if (warehouse.manager) {
      return res.status(409).json({
        success: false,
        message: "This warehouse already has a manager.",
      });
    }

    const manager = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone || "",
      role: "warehouse_manager",
      isActive: true,
    });

    try {
      warehouse.manager = manager._id;
      await warehouse.save();
    } catch (error) {
      await User.findByIdAndDelete(manager._id);
      throw error;
    }

    return res.status(201).json({
      success: true,
      message: "Warehouse Manager account created successfully.",
      manager: {
        id: manager._id,
        name: manager.name,
        email: manager.email,
        phone: manager.phone,
        role: manager.role,
        isActive: manager.isActive,
        warehouse: {
          id: warehouse._id,
          name: warehouse.name,
          warehouseCode: warehouse.warehouseCode,
        },
      },
    });
  } catch (error) {
    console.error("Create warehouse manager error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create Warehouse Manager account.",
    });
  }
};


// ==========================================
// CREATE DRIVER ACCOUNT
// ADMIN ONLY
// ==========================================
export const createDriver = async (req, res) => {
  try {
    const { name, email, password, phone, warehouseId } = req.body;

    if (!name || !email || !password || !warehouseId) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password and warehouse are required.",
      });
    }

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      password.length < 6
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter valid details. Password must contain at least 6 characters.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const warehouse = await Warehouse.findById(warehouseId);

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: "Warehouse not found.",
      });
    }

    if (warehouse.status !== "Active") {
      return res.status(400).json({
        success: false,
        message: "Cannot assign a driver to an inactive warehouse.",
      });
    }

    const driver = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone || "",
      role: "driver",
      warehouse: warehouse._id,
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      message: "Driver account created successfully.",
      driver: {
        id: driver._id,
        name: driver.name,
        email: driver.email,
        phone: driver.phone,
        role: driver.role,
        isActive: driver.isActive,
        warehouse: {
          id: warehouse._id,
          name: warehouse.name,
          warehouseCode: warehouse.warehouseCode,
        },
      },
    });
  } catch (error) {
    console.error("Create driver error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create driver account.",
    });
  }
};

// ==========================================
// GET ALL MANAGERS AND DRIVERS
// ADMIN ONLY
// ==========================================
export const getManagedUsers = async (req, res) => {
  try {
    const users = await User.find({
      role: { $in: ["warehouse_manager", "driver"] },
    })
      .select("name email phone role isActive warehouse createdAt")
      .populate("warehouse", "name warehouseCode city")
      .sort({ createdAt: -1 });

    // Warehouse Managers are linked through Warehouse.manager.
    const warehouses = await Warehouse.find({
      manager: { $ne: null },
    })
      .select("name warehouseCode city manager")
      .populate("manager", "_id");

    const managerWarehouseMap = new Map();

    warehouses.forEach((warehouse) => {
      if (warehouse.manager) {
        managerWarehouseMap.set(
          String(warehouse.manager._id),
          {
            id: warehouse._id,
            name: warehouse.name,
            warehouseCode: warehouse.warehouseCode,
            city: warehouse.city,
          }
        );
      }
    });

    const formattedUsers = users.map((user) => {
      const userObject = user.toObject();

      if (user.role === "warehouse_manager") {
        userObject.warehouse =
          managerWarehouseMap.get(String(user._id)) || null;
      }

      return userObject;
    });

    return res.status(200).json({
      success: true,
      count: formattedUsers.length,
      users: formattedUsers,
    });
  } catch (error) {
    console.error("Get managed users error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve users.",
    });
  }
};


// ==========================================
// ACTIVATE / DEACTIVATE MANAGER OR DRIVER
// ADMIN ONLY
// ==========================================

export const updateManagedUserStatus = async (req, res) => {
  try {
    const { isActive } = req.body;
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false.",
      });
    }

    const user = await User.findOne({
      _id: id,
      role: { $in: ["warehouse_manager", "driver"] },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Warehouse Manager or Driver not found.",
      });
    }

    // Prevent deactivating a driver during an active delivery.
    if (!isActive && user.role === "driver" && user.isActive) {
      const activeShipment = await Shipment.findOne({
        driver: user._id,
        status: {
          $in: [
            "Planned",
            "Assigned",
            "In Transit",
            "Partially Delivered",
            "Delayed",
          ],
        },
      });

      const assignedVehicle = await Vehicle.findOne({
        driver: user._id,
      });

      if (
        activeShipment ||
        assignedVehicle?.status === "On Delivery"
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Cannot deactivate this driver while they have an active delivery. Complete the delivery first.",
        });
      }

      // Release the driver from any vehicle before deactivation.
      await Vehicle.updateMany(
        { driver: user._id },
        {
          $set: {
            driver: null,
            driverName: "",
            driverPhone: "",
          },
        }
      );
    }

    user.isActive = isActive;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `Account ${isActive ? "activated" : "deactivated"} successfully.`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("Update managed user status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update account status.",
    });
  }
};


// ==========================================
// UPDATE DRIVER DETAILS
// ADMIN ONLY
// ==========================================
export const updateManagedDriver = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, warehouseId } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid driver ID.",
      });
    }

    const driver = await User.findOne({
      _id: id,
      role: "driver",
    });

    if (!driver) {
      return res.status(404).json({
        success: false,
        message: "Driver not found.",
      });
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Driver name cannot be empty.",
        });
      }

      driver.name = name.trim();
    }

    if (phone !== undefined) {
      driver.phone = String(phone).trim();
    }

    let newWarehouse = null;

    if (warehouseId !== undefined) {
      if (!mongoose.isValidObjectId(warehouseId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid warehouse ID.",
        });
      }

      newWarehouse = await Warehouse.findById(warehouseId);

      if (!newWarehouse || newWarehouse.status !== "Active") {
        return res.status(400).json({
          success: false,
          message: "Please select an active warehouse.",
        });
      }

      const warehouseChanged =
        String(driver.warehouse) !== String(newWarehouse._id);

      if (warehouseChanged) {
        const activeShipment = await Shipment.findOne({
          driver: driver._id,
          status: {
            $in: [
              "Planned",
              "Assigned",
              "In Transit",
              "Partially Delivered",
              "Delayed",
            ],
          },
        });

        const assignedVehicle = await Vehicle.findOne({
          driver: driver._id,
        });

        if (activeShipment || assignedVehicle?.status === "On Delivery") {
          return res.status(400).json({
            success: false,
            message:
              "Cannot change warehouse while the driver has an active delivery.",
          });
        }

        if (assignedVehicle) {
          assignedVehicle.warehouse = newWarehouse._id;
          await assignedVehicle.save();
        }

        driver.warehouse = newWarehouse._id;
      }
    }

    await driver.save();

    // Keep assigned vehicle contact details synchronized.
    await Vehicle.updateMany(
      { driver: driver._id },
      {
        driverName: driver.name,
        driverPhone: driver.phone,
      }
    );

    await driver.populate("warehouse", "name warehouseCode city");

    return res.status(200).json({
      success: true,
      message: "Driver details updated successfully.",
      driver: {
        id: driver._id,
        name: driver.name,
        email: driver.email,
        phone: driver.phone,
        role: driver.role,
        isActive: driver.isActive,
        warehouse: driver.warehouse,
      },
    });
  } catch (error) {
    console.error("Update driver error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update driver details.",
    });
  }
};