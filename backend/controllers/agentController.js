
import mongoose from "mongoose";
import { optimizeRoadRoute } from "../services/routeOptimizationService.js";
import Order from "../models/Order.js";
import Vehicle from "../models/Vehicle.js";
import Warehouse from "../models/Warehouse.js";
import AgentLog from "../models/AgentLog.js";
import Shipment from "../models/Shipment.js";
import { consolidateOrders } from "../services/orderConsolidationService.js";

export const runOrderConsolidationAgent = async (req, res) => {
  const startedAt = Date.now();

  try {
    const { warehouseId, vehicleId, maxDistanceKm = 15 } = req.body;

    if (!mongoose.isValidObjectId(warehouseId)) {
      return res.status(400).json({
        success: false,
        message: "A valid warehouseId is required.",
      });
    }

    if (
      !Number.isFinite(Number(maxDistanceKm)) ||
      Number(maxDistanceKm) <= 0 ||
      Number(maxDistanceKm) > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "maxDistanceKm must be between 0 and 100.",
      });
    }

    const warehouse = await Warehouse.findById(warehouseId);

    if (!warehouse || warehouse.status !== "Active") {
      return res.status(404).json({
        success: false,
        message: "Active warehouse not found.",
      });
    }

    const vehicleFilter = {
      status: "Available",
      warehouse: warehouseId,
    };

    if (vehicleId) {
      if (!mongoose.isValidObjectId(vehicleId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid vehicleId.",
        });
      }

      vehicleFilter._id = vehicleId;
    }

    const vehicles = await Vehicle.find(vehicleFilter).sort({
      capacityTons: -1,
    });

    if (vehicles.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No available vehicle found for this warehouse.",
      });
    }

    // Use the largest available vehicle capacity for initial grouping.
    const selectedVehicle = vehicles[0];

    const orders = await Order.find({
      warehouse: warehouseId,
      status: { $in: ["Pending", "Confirmed"] },
    }).sort({ createdAt: 1 });

    if (orders.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No pending orders available for consolidation.",
        data: {
          warehouse: warehouse.name,
          groups: [],
          totalOrdersAnalyzed: 0,
        },
      });
    }

    for (const order of orders) {
      const coordinates = order.location?.coordinates;

      if (
        !Array.isArray(coordinates) ||
        coordinates.length !== 2 ||
        !coordinates.every(Number.isFinite)
      ) {
        return res.status(400).json({
          success: false,
          message: `Order ${order.orderId} has invalid delivery coordinates.`,
        });
      }

      if (order.totalWeightTons > selectedVehicle.capacityTons) {
        return res.status(400).json({
          success: false,
          message: `Order ${order.orderId} exceeds the selected vehicle's capacity.`,
        });
      }
    }

    const groups = consolidateOrders({
      orders,
      maxCapacityTons: selectedVehicle.capacityTons,
      maxDistanceKm: Number(maxDistanceKm),
    });

    const totalGroupedOrders = groups.reduce(
      (total, group) => total + group.totalOrders,
      0
    );

    const totalWeight = groups.reduce(
      (total, group) => total + group.totalWeightTons,
      0
    );

    const executionTimeMs = Date.now() - startedAt;

    await AgentLog.create({
      agentId: "ORDER-CONSOLIDATION-01",
      agentName: "Order Consolidation Agent",
      agentType: "Order Consolidation",
      task: "Analyze and group nearby pending rural delivery orders.",
      input: {
        warehouseId,
        vehicleId: selectedVehicle._id,
        maxDistanceKm: Number(maxDistanceKm),
        totalOrdersAnalyzed: orders.length,
      },
      decision: `Created ${groups.length} proposed delivery groups using geographic proximity and vehicle capacity.`,
      output: {
        groups,
        totalGroupedOrders,
        totalWeightTons: Number(totalWeight.toFixed(3)),
      },
      status: "Completed",
      executionTimeMs,
      startedAt: new Date(Date.now() - executionTimeMs),
      completedAt: new Date(),
      relatedOrders: orders.map((order) => order._id),
    });

    return res.status(200).json({
      success: true,
      message: "Order Consolidation Agent executed successfully.",
      data: {
        warehouse: warehouse.name,
        vehicle: {
          id: selectedVehicle._id,
          vehicleId: selectedVehicle.vehicleId,
          capacityTons: selectedVehicle.capacityTons,
        },
        totalOrdersAnalyzed: orders.length,
        totalGroupsCreated: groups.length,
        totalGroupedOrders,
        totalWeightTons: Number(totalWeight.toFixed(3)),
        groups,
      },
    });
  } catch (error) {
    console.error("Order Consolidation Agent error:", error);

    try {
      await AgentLog.create({
        agentId: "ORDER-CONSOLIDATION-01",
        agentName: "Order Consolidation Agent",
        agentType: "Order Consolidation",
        task: "Analyze and group nearby pending rural delivery orders.",
        status: "Failed",
        errorMessage: error.message,
        executionTimeMs: Date.now() - startedAt,
        startedAt: new Date(startedAt),
        completedAt: new Date(),
      });
    } catch (logError) {
      console.error("Agent failure logging error:", logError.message);
    }

    return res.status(500).json({
      success: false,
      message: "Order Consolidation Agent failed.",
    });
  }
};


export const getAgentLogs = async (req, res) => {
  try {
    const {
      agentType,
      status,
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {};

    if (agentType) {
      filter.agentType = agentType;
    }

    if (status) {
      filter.status = status;
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));

    const [logs, total] = await Promise.all([
      AgentLog.find(filter)
        .populate("relatedShipment", "shipmentId status")
        .populate("relatedOrders", "orderId status")
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),

      AgentLog.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: pageNumber,
      pages: Math.ceil(total / pageSize),
      data: logs,
    });
  } catch (error) {
    console.error("Get agent logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve agent logs.",
    });
  }
};

// GET AGENT SUMMARY
export const getAgentSummary = async (req, res) => {
  try {
    const summary = await AgentLog.aggregate([
      {
        $group: {
          _id: "$agentType",
          totalExecutions: { $sum: 1 },
          completed: {
            $sum: {
              $cond: [{ $eq: ["$status", "Completed"] }, 1, 0],
            },
          },
          failed: {
            $sum: {
              $cond: [{ $eq: ["$status", "Failed"] }, 1, 0],
            },
          },
          averageExecutionTimeMs: {
            $avg: "$executionTimeMs",
          },
        },
      },
      {
        $sort: { totalExecutions: -1 },
      },
    ]);

    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error("Agent summary error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve agent summary.",
    });
  }
};

export const runRouteOptimizationAgent = async (req, res) => {
  const startedAt = Date.now();
  const startedTime = new Date();

  let shipment = null;

  try {
    const { shipmentId } = req.body;

    if (!shipmentId) {
      return res.status(400).json({
        success: false,
        message: "Please provide a shipmentId.",
      });
    }

    shipment = await Shipment.findById(shipmentId).populate("warehouse");

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found.",
      });
    }

    if (!shipment.warehouse?.location?.coordinates) {
      return res.status(400).json({
        success: false,
        message: "The shipment warehouse does not have valid coordinates.",
      });
    }

    if (!["Planned", "Assigned"].includes(shipment.status)) {
      return res.status(400).json({
        success: false,
        message: "Only Planned or Assigned shipments can be optimized.",
      });
    }

    if (!shipment.stops || shipment.stops.length === 0) {
      return res.status(400).json({
        success: false,
        message: "This shipment has no delivery stops.",
      });
    }

    const originalStops = [...shipment.stops];

    // First coordinate is the warehouse.
    // Remaining coordinates are the delivery stops.
    const coordinates = [
      shipment.warehouse.location.coordinates,
      ...originalStops.map((stop) => stop.location?.coordinates),
    ];

    if (
      coordinates.some(
        (coordinate) =>
          !Array.isArray(coordinate) ||
          coordinate.length !== 2 ||
          !Number.isFinite(coordinate[0]) ||
          !Number.isFinite(coordinate[1])
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "One or more delivery stops have invalid coordinates.",
      });
    }

    const result = await optimizeRoadRoute(coordinates);

    // Index 0 represents the warehouse.
    // Index 1 onwards represents the original delivery stops.
    const reorderedStops = result.optimizedIndexes
      .slice(1)
      .map((coordinateIndex, index) => {
        const originalStop = originalStops[coordinateIndex - 1];

        return {
          ...originalStop.toObject(),
          sequence: index + 1,
        };
      });

    shipment.stops = reorderedStops;
    shipment.routeGeometry = result.routeGeometry;
    shipment.routeDistanceKm = result.distanceKm;
    shipment.estimatedDurationMinutes = result.durationMinutes;

    shipment.optimizationDetails = {
      ...(shipment.optimizationDetails?.toObject?.() ||
        shipment.optimizationDetails ||
        {}),
      algorithm: result.algorithm,
    };

    await shipment.save();

    const executionTimeMs = Date.now() - startedAt;

    await AgentLog.create({
      agentId: "ROUTE-OPTIMIZATION-01",
      agentName: "Route Optimization Agent",
      agentType: "Route Optimization",
      task: "Optimize shipment delivery sequence using road-network travel times.",
      input: {
        shipmentId: shipment._id,
        totalStops: originalStops.length,
      },
      output: {
        optimizedIndexes: result.optimizedIndexes,
        distanceKm: result.distanceKm,
        durationMinutes: result.durationMinutes,
        timeSavedMinutes: result.timeSavedMinutes,
        algorithm: result.algorithm,
      },
      decision: `Optimized the delivery sequence for ${originalStops.length} stops.`,
      status: "Completed",
      executionTimeMs,
      startedAt: startedTime,
      completedAt: new Date(),
      relatedShipment: shipment._id,
      relatedOrders: originalStops
        .map((stop) => stop.order)
        .filter(Boolean),
    });

    return res.status(200).json({
      success: true,
      message: "Route optimized successfully.",
      data: {
        shipmentId: shipment._id,
        algorithm: result.algorithm,
        optimizedIndexes: result.optimizedIndexes,
        stops: shipment.stops,
        routeDistanceKm: result.distanceKm,
        estimatedDurationMinutes: result.durationMinutes,
        originalDurationMinutes: result.originalDurationMinutes,
        optimizedDurationMinutes: result.optimizedDurationMinutes,
        timeSavedMinutes: result.timeSavedMinutes,
        routeGeometry: result.routeGeometry,
      },
    });
  } catch (error) {
    console.error("Route Optimization Agent Error:", error.message);

    try {
      await AgentLog.create({
        agentId: "ROUTE-OPTIMIZATION-01",
        agentName: "Route Optimization Agent",
        agentType: "Route Optimization",
        task: "Optimize shipment delivery route.",
        input: {
          shipmentId: req.body.shipmentId || null,
        },
        decision: "Route optimization failed.",
        status: "Failed",
        executionTimeMs: Date.now() - startedAt,
        errorMessage: error.message,
        startedAt: startedTime,
        completedAt: new Date(),
        relatedShipment: shipment?._id || undefined,
      });
    } catch (logError) {
      console.error("Failed to save agent log:", logError.message);
    }

    return res.status(500).json({
      success: false,
      message: "Route optimization failed.",
      error: error.message,
    });
  }
};


export const runFleetManagementAgent = async (req, res) => {
  const startedAt = Date.now();
  const startedTime = new Date();

  let shipment = null;

  try {
    const { shipmentId } = req.body;

    // Validate shipment ID
    if (!mongoose.isValidObjectId(shipmentId)) {
      return res.status(400).json({
        success: false,
        message: "A valid shipmentId is required.",
      });
    }

    // Fetch shipment
    shipment = await Shipment.findById(shipmentId);

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found.",
      });
    }

    if (!shipment.warehouse) {
      return res.status(400).json({
        success: false,
        message: "Shipment has no assigned warehouse.",
      });
    }

    if (shipment.vehicle) {
      return res.status(400).json({
        success: false,
        message: "Shipment already has a vehicle assigned.",
      });
    }

    if (!["Planned", "Assigned"].includes(shipment.status)) {
      return res.status(400).json({
        success: false,
        message: "Only Planned or unassigned shipments can be evaluated.",
      });
    }

    // Fetch available vehicles from the same warehouse
    const vehicles = await Vehicle.find({
      warehouse: shipment.warehouse,
      status: "Available",
    }).lean();

    if (vehicles.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No available vehicles found.",
        data: {
          shipmentId: shipment._id,
          recommendations: [],
        },
      });
    }

    // Send MongoDB data to Python Flask
    const aiResponse = await fetch(
      `${process.env.AI_SERVICE_URL || "http://127.0.0.1:8000"}/api/fleet/recommendations`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          shipment: {
            totalWeightTons: shipment.totalWeightTons,
            warehouse: String(shipment.warehouse),
          },
          vehicles: vehicles.map((vehicle) => ({
            ...vehicle,
            _id: String(vehicle._id),
            warehouse: String(vehicle.warehouse),
            driver: vehicle.driver ? String(vehicle.driver) : null,
          })),
        }),
        signal: AbortSignal.timeout(15000),
      }
    );

    const result = await aiResponse.json();

    if (!aiResponse.ok || !result.success) {
      throw new Error(
        result.message || "Python Fleet Agent returned an error."
      );
    }

    const executionTimeMs = Date.now() - startedAt;

    // Save execution history
    await AgentLog.create({
      agentId: "FLEET-MANAGEMENT-01",
      agentName: "Fleet Management Agent",
      agentType: "Fleet Management",
      task: "Analyze available vehicles and recommend the best vehicle for a shipment.",
      input: {
        shipmentId: shipment._id,
        shipmentWeightTons: shipment.totalWeightTons,
        warehouseId: shipment.warehouse,
        vehiclesAnalyzed: vehicles.length,
      },
      decision: `Found ${result.suitableVehiclesFound} suitable vehicles for the shipment.`,
      output: result,
      status: "Completed",
      executionTimeMs,
      startedAt: startedTime,
      completedAt: new Date(),
      relatedShipment: shipment._id,
    });

    return res.status(200).json({
      success: true,
      message: "Fleet Management Agent executed successfully.",
      data: {
        shipmentId: shipment._id,
        ...result,
      },
    });

  } catch (error) {
    console.error("Fleet Management Agent Error:", error.message);

    try {
      await AgentLog.create({
        agentId: "FLEET-MANAGEMENT-01",
        agentName: "Fleet Management Agent",
        agentType: "Fleet Management",
        task: "Recommend a suitable vehicle for a shipment.",
        input: {
          shipmentId: req.body.shipmentId || null,
        },
        decision: "Fleet management analysis failed.",
        status: "Failed",
        executionTimeMs: Date.now() - startedAt,
        errorMessage: error.message,
        startedAt: startedTime,
        completedAt: new Date(),
        relatedShipment: shipment?._id || undefined,
      });
    } catch (logError) {
      console.error("Fleet Agent logging error:", logError.message);
    }

    return res.status(500).json({
      success: false,
      message: "Fleet Management Agent failed.",
      error: error.message,
    });
  }
};
