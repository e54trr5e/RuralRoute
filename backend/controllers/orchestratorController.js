import mongoose from "mongoose";
import ai from "../config/gemini.js";

import Shipment from "../models/Shipment.js";
import Warehouse from "../models/Warehouse.js";
import Vehicle from "../models/Vehicle.js";
import Order from "../models/Order.js";
import AgentLog from "../models/AgentLog.js";

import { optimizeRoadRoute } from "../services/routeOptimizationService.js";
import { consolidateOrders } from "../services/orderConsolidationService.js";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

const SYSTEM_INSTRUCTION = `
You are the Gemini AI Orchestrator for RuralRoute AI, a rural logistics platform.

Your job is to understand the administrator's logistics request, select the correct
available backend function, execute it through function calling, and explain the
actual result.

AVAILABLE ACTIONS:

1. optimize_shipment_route
   Use this when the user asks to optimize, improve, or calculate a delivery route.
   The user can provide a public shipment ID such as SHP-123 or a MongoDB ID.

2. list_active_warehouses
   Use this to find active warehouses when order consolidation is requested.
   If the user specifies a warehouse name, search for that name.
   If several warehouses match and the correct one is unclear, ask the user.

3. consolidate_orders
   Use this when the user asks to group or consolidate pending orders.
   You must first obtain a valid warehouse ID using list_active_warehouses.
   Pass the selected warehouse ID and any explicitly requested options.

IMPORTANT RULES:
- Only use the functions provided to you.
- Never invent shipment IDs, warehouse IDs, vehicle IDs, or logistics data.
- Never claim an action succeeded unless its function result confirms success.
- Order consolidation creates proposed groups only. It does not create shipments,
  dispatch vehicles, or update order statuses.
- Route optimization updates the shipment's stop sequence and route information.
- Do not claim that an unavailable action has been performed.
- If essential information is missing or ambiguous, ask a concise follow-up question.
- Explain results using the actual function output.
- Keep responses clear and useful for a logistics administrator.
`;

const toolDeclarations = [
  {
    name: "optimize_shipment_route",
    description:
      "Optimize the road route and delivery stop sequence for an existing shipment.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        shipmentId: {
          type: "string",
          description:
            "Public shipment ID (such as SHP-123) or MongoDB shipment ObjectId.",
        },
      },
      required: ["shipmentId"],
    },
  },
  {
    name: "list_active_warehouses",
    description:
      "Find active warehouses. Use this before consolidating orders when the warehouse ID is not known.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        searchTerm: {
          type: "string",
          description: "Optional warehouse name or part of its name.",
        },
      },
    },
  },
  {
    name: "consolidate_orders",
    description:
      "Group pending and confirmed orders by proximity and vehicle capacity. This creates proposed groups only.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        warehouseId: {
          type: "string",
          description: "MongoDB ID of the selected active warehouse.",
        },
        vehicleId: {
          type: "string",
          description: "Optional MongoDB ID of a specific available vehicle.",
        },
        maxDistanceKm: {
          type: "number",
          description: "Maximum distance between orders in a group. Defaults to 15 km.",
        },
      },
      required: ["warehouseId"],
    },
  },
];

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// --------------------------------------------------
// TOOL 1: FIND ACTIVE WAREHOUSES
// --------------------------------------------------

const findActiveWarehouses = async ({ searchTerm = "" }) => {
  const filter = { status: "Active" };

  if (searchTerm.trim()) {
    filter.name = {
      $regex: escapeRegex(searchTerm.trim()),
      $options: "i",
    };
  }

  const warehouses = await Warehouse.find(filter)
    .select("_id name status")
    .sort({ name: 1 })
    .limit(20)
    .lean();

  return {
    success: true,
    total: warehouses.length,
    warehouses: warehouses.map((warehouse) => ({
      id: warehouse._id.toString(),
      name: warehouse.name,
      status: warehouse.status,
    })),
  };
};

// --------------------------------------------------
// TOOL 2: OPTIMIZE AN EXISTING SHIPMENT
// --------------------------------------------------

const optimizeShipment = async ({ shipmentId }) => {
  if (!shipmentId || typeof shipmentId !== "string") {
    throw new Error("A valid shipment ID is required.");
  }

  const normalizedId = shipmentId.trim().toUpperCase();

  let shipment = await Shipment.findOne({
    shipmentId: normalizedId,
  }).populate("warehouse");

  // Also support MongoDB ObjectIds.
  if (!shipment && mongoose.isValidObjectId(shipmentId)) {
    shipment = await Shipment.findById(shipmentId).populate("warehouse");
  }

  if (!shipment) {
    throw new Error(`Shipment ${shipmentId} was not found.`);
  }

  if (!shipment.warehouse?.location?.coordinates) {
    throw new Error("The shipment warehouse does not have valid coordinates.");
  }

  if (!["Planned", "Assigned"].includes(shipment.status)) {
    throw new Error(
      "Only Planned or Assigned shipments can be optimized."
    );
  }

  if (!shipment.stops?.length) {
    throw new Error("This shipment has no delivery stops.");
  }

  const originalStops = [...shipment.stops];

  const coordinates = [
    shipment.warehouse.location.coordinates,
    ...originalStops.map((stop) => stop.location?.coordinates),
  ];

  const hasInvalidCoordinates = coordinates.some(
    (coordinate) =>
      !Array.isArray(coordinate) ||
      coordinate.length !== 2 ||
      !coordinate.every(Number.isFinite)
  );

  if (hasInvalidCoordinates) {
    throw new Error("One or more shipment locations have invalid coordinates.");
  }

  const result = await optimizeRoadRoute(coordinates);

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

  return {
    success: true,
    shipmentMongoId: shipment._id.toString(),
    shipmentId: shipment.shipmentId,
    status: shipment.status,
    totalStops: reorderedStops.length,
    optimizedStopSequence: reorderedStops.map((stop) => ({
      village: stop.village,
      sequence: stop.sequence,
    })),
    routeDistanceKm: result.distanceKm,
    estimatedDurationMinutes: result.durationMinutes,
    originalDurationMinutes: result.originalDurationMinutes,
    optimizedDurationMinutes: result.optimizedDurationMinutes,
    timeSavedMinutes: result.timeSavedMinutes,
    algorithm: result.algorithm,
    relatedOrderIds: originalStops
      .map((stop) => stop.order?.toString())
      .filter(Boolean),
  };
};

// --------------------------------------------------
// TOOL 3: CONSOLIDATE ORDERS
// --------------------------------------------------

const runOrderConsolidation = async ({
  warehouseId,
  vehicleId,
  maxDistanceKm = 15,
}) => {
  if (!mongoose.isValidObjectId(warehouseId)) {
    throw new Error("A valid warehouse ID is required.");
  }

  const distance = Number(maxDistanceKm);

  if (!Number.isFinite(distance) || distance <= 0 || distance > 100) {
    throw new Error("maxDistanceKm must be greater than 0 and at most 100.");
  }

  const warehouse = await Warehouse.findById(warehouseId);

  if (!warehouse || warehouse.status !== "Active") {
    throw new Error("Active warehouse not found.");
  }

  const vehicleFilter = {
    status: "Available",
    warehouse: warehouseId,
  };

  if (vehicleId) {
    if (!mongoose.isValidObjectId(vehicleId)) {
      throw new Error("Invalid vehicle ID.");
    }

    vehicleFilter._id = vehicleId;
  }

  const vehicles = await Vehicle.find(vehicleFilter).sort({
    capacityTons: -1,
  });

  if (!vehicles.length) {
    throw new Error("No available vehicle found for this warehouse.");
  }

  const selectedVehicle = vehicles[0];

  const orders = await Order.find({
    warehouse: warehouseId,
    status: { $in: ["Pending", "Confirmed"] },
  }).sort({ createdAt: 1 });

  if (!orders.length) {
    return {
      success: true,
      message: "No pending orders are available for consolidation.",
      warehouse: warehouse.name,
      totalOrdersAnalyzed: 0,
      totalGroupsCreated: 0,
      groups: [],
      relatedOrderIds: [],
    };
  }

  for (const order of orders) {
    const coordinates = order.location?.coordinates;

    if (
      !Array.isArray(coordinates) ||
      coordinates.length !== 2 ||
      !coordinates.every(Number.isFinite)
    ) {
      throw new Error(
        `Order ${order.orderId} has invalid delivery coordinates.`
      );
    }

    if (order.totalWeightTons > selectedVehicle.capacityTons) {
      throw new Error(
        `Order ${order.orderId} exceeds the selected vehicle's capacity.`
      );
    }
  }

  const groups = consolidateOrders({
    orders,
    maxCapacityTons: selectedVehicle.capacityTons,
    maxDistanceKm: distance,
  });

  const totalGroupedOrders = groups.reduce(
    (total, group) => total + group.totalOrders,
    0
  );

  const totalWeightTons = Number(
    groups
      .reduce((total, group) => total + group.totalWeightTons, 0)
      .toFixed(3)
  );

  return {
    success: true,
    warehouse: warehouse.name,
    vehicle: {
      id: selectedVehicle._id.toString(),
      vehicleId: selectedVehicle.vehicleId,
      capacityTons: selectedVehicle.capacityTons,
    },
    totalOrdersAnalyzed: orders.length,
    totalGroupsCreated: groups.length,
    totalGroupedOrders,
    totalWeightTons,
    maxDistanceKm: distance,
    groups,
    relatedOrderIds: orders.map((order) => order._id.toString()),
    note: "These are proposed groups only. No shipments or order statuses were changed.",
  };
};

// --------------------------------------------------
// TOOL EXECUTION ALLOWLIST
// --------------------------------------------------

const executeTool = async (name, args) => {
  switch (name) {
    case "optimize_shipment_route":
      return optimizeShipment(args);

    case "list_active_warehouses":
      return findActiveWarehouses(args || {});

    case "consolidate_orders":
      return runOrderConsolidation(args);

    default:
      throw new Error(`Unsupported orchestrator function: ${name}`);
  }
};

// --------------------------------------------------
// MAIN GEMINI ORCHESTRATOR CONTROLLER
// --------------------------------------------------

export const runOrchestrator = async (req, res) => {
  const startedAt = Date.now();
  const startedTime = new Date();

  let log = null;
  let response = null;

  const executedTools = [];
  const toolResults = [];

  let relatedShipment = null;
  const relatedOrders = new Set();

  try {
    const message =
      typeof req.body?.message === "string"
        ? req.body.message.trim()
        : "";

    if (!message) {
      return res.status(400).json({
        success: false,
        message: "Please provide a message for the AI orchestrator.",
      });
    }

    if (message.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Message must not exceed 2000 characters.",
      });
    }

    log = await AgentLog.create({
      agentId: "GEMINI-ORCHESTRATOR-01",
      agentName: "Gemini AI Orchestrator",
      agentType: "Orchestrator",
      task: "Understand and coordinate a rural logistics request.",
      input: { message },
      decision: "Analyzing the request and selecting an appropriate action.",
      output: {},
      status: "Running",
      startedAt: startedTime,
    });

    if (!ai) {
      throw new Error(
        "Gemini is not configured. Check GEMINI_API_KEY in backend/.env."
      );
    }

    let contents = [
      {
        role: "user",
        parts: [{ text: message }],
      },
    ];

    response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [
          {
            functionDeclarations: toolDeclarations,
          },
        ],
      },
    });

    // Allow a maximum of five model/tool rounds.
    for (let round = 0; round < 5; round++) {
      const functionCalls = response.functionCalls || [];

      if (!functionCalls.length) {
        break;
      }

      const modelContent = response.candidates?.[0]?.content;

      if (modelContent) {
        contents.push(modelContent);
      }

      const functionResponseParts = [];

      for (const call of functionCalls) {
        let result;

        try {
          result = await executeTool(call.name, call.args || {});

          executedTools.push(call.name);

          if (result.success === false) {
            toolResults.push({
              tool: call.name,
              success: false,
              error: result.error || "The action was unsuccessful.",
            });
          } else {
            toolResults.push({
              tool: call.name,
              success: true,
              result,
            });
          }

          if (result.shipmentMongoId) {
            relatedShipment = result.shipmentMongoId;
          }

          if (Array.isArray(result.relatedOrderIds)) {
            result.relatedOrderIds.forEach((id) => relatedOrders.add(id));
          }
        } catch (toolError) {
          result = {
            success: false,
            error: toolError.message,
          };

          toolResults.push({
            tool: call.name,
            success: false,
            error: toolError.message,
          });
        }

        functionResponseParts.push({
          functionResponse: {
            name: call.name,
            response: {
              output: result,
            },
          },
        });
      }

      contents.push({
        role: "user",
        parts: functionResponseParts,
      });

      response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          tools: [
            {
              functionDeclarations: toolDeclarations,
            },
          ],
        },
      });
    }

    const executionTimeMs = Date.now() - startedAt;

    const hasToolFailure = toolResults.some(
      (result) => result.success === false
    );

    const finalStatus = hasToolFailure ? "Failed" : "Completed";

    const finalAnswer =
      response?.text ||
      "I processed the request, but could not generate a final explanation. Please check the agent execution history.";

    await AgentLog.findByIdAndUpdate(log._id, {
      $set: {
        decision: executedTools.length
          ? `Gemini selected and executed: ${executedTools.join(", ")}.`
          : "Gemini responded without executing a backend action.",
        output: {
          answer: finalAnswer,
          executedTools,
          toolResults,
        },
        status: finalStatus,
        executionTimeMs,
        relatedShipment: relatedShipment || null,
        relatedOrders: [...relatedOrders],
        completedAt: new Date(),
      },
    });

    return res.status(200).json({
      success: !hasToolFailure,
      message: finalAnswer,
      data: {
        executedTools,
        toolResults,
        executionTimeMs,
        status: finalStatus,
      },
    });
  } catch (error) {
    console.error("Gemini Orchestrator Error:", error);

    if (log) {
      try {
        await AgentLog.findByIdAndUpdate(log._id, {
          $set: {
            decision: "Gemini orchestration failed.",
            status: "Failed",
            errorMessage: error.message,
            executionTimeMs: Date.now() - startedAt,
            relatedShipment: relatedShipment || null,
            relatedOrders: [...relatedOrders],
            completedAt: new Date(),
          },
        });
      } catch (logError) {
        console.error("Orchestrator logging error:", logError.message);
      }
    }

    return res.status(500).json({
      success: false,
      message: "Gemini AI Orchestrator failed.",
      error: error.message,
    });
  }
};