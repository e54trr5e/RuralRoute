
import mongoose from "mongoose";

const agentLogSchema = new mongoose.Schema(
  {
    agentId: {
      type: String,
      required: true,
      trim: true,
    },

    agentName: {
      type: String,
      required: true,
      trim: true,
    },

    agentType: {
      type: String,
      enum: [
        "Order Consolidation",
        "Route Optimization",
        "Fleet Management",
        "Demand Prediction",
        "Delivery Monitoring",
        "Orchestrator",
      ],
      required: true,
    },

    task: {
      type: String,
      required: true,
    },

    input: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    decision: {
      type: String,
      default: "",
    },

    output: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    status: {
      type: String,
      enum: ["Pending", "Running", "Completed", "Failed"],
      default: "Pending",
    },

    executionTimeMs: {
      type: Number,
      default: 0,
    },

    errorMessage: {
      type: String,
      default: "",
    },

    relatedShipment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shipment",
      default: null,
    },

    relatedOrders: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
      },
    ],

    startedAt: Date,
    completedAt: Date,
  },
  { timestamps: true }
);

agentLogSchema.index({ agentType: 1 });
agentLogSchema.index({ status: 1 });
agentLogSchema.index({ createdAt: -1 });

const AgentLog = mongoose.model("AgentLog", agentLogSchema);

export default AgentLog;
