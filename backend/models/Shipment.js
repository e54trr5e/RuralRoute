
import mongoose from "mongoose";

const shipmentSchema = new mongoose.Schema(
  {
    shipmentId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: true,
    },

    orders: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
        required: true,
      },
    ],

    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      default: null,
    },

    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    stops: [
      {
        order: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Order",
        },

        village: {
          type: String,
          required: true,
        },

        location: {
          type: {
            type: String,
            enum: ["Point"],
            default: "Point",
          },
          coordinates: {
            type: [Number],
            required: true,
          },
        },

        sequence: {
          type: Number,
          required: true,
        },

        status: {
          type: String,
          enum: ["Pending", "Reached", "Delivered", "Skipped"],
          default: "Pending",
        },

        estimatedArrival: Date,
        actualArrival: Date,
        deliveredAt: Date,
      },
    ],

    routeGeometry: {
      type: {
        type: String,
        enum: ["LineString"],
      },
      coordinates: {
        type: [[Number]],
        default: [],
      },
    },

    totalWeightTons: {
      type: Number,
      required: true,
      min: 0,
    },

    routeDistanceKm: {
      type: Number,
      default: 0,
      min: 0,
    },

    estimatedDurationMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },

    actualDurationMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },

    estimatedFuelCost: {
      type: Number,
      default: 0,
      min: 0,
    },

    actualCost: {
      type: Number,
      default: 0,
      min: 0,
    },

    status: {
      type: String,
      enum: [
        "Planned",
        "Assigned",
        "In Transit",
        "Partially Delivered",
        "Delivered",
        "Delayed",
        "Cancelled",
      ],
      default: "Planned",
    },

    dispatchedAt: Date,
    estimatedDeliveryAt: Date,
    completedAt: Date,

    optimizationDetails: {
      algorithm: {
        type: String,
        default: "OR-Tools",
      },
      fuelSavedLiters: {
        type: Number,
        default: 0,
      },
      costSaved: {
        type: Number,
        default: 0,
      },
      loadUtilizationPercentage: {
        type: Number,
        default: 0,
      },
    },
  },
  { timestamps: true }
);

shipmentSchema.index({ status: 1 });
shipmentSchema.index({ warehouse: 1 });
shipmentSchema.index({ vehicle: 1 });
shipmentSchema.index({ "stops.location": "2dsphere" });

const Shipment = mongoose.model("Shipment", shipmentSchema);

export default Shipment;
