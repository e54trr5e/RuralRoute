
import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    retailer: {
      name: {
        type: String,
        required: true,
        trim: true,
      },
      phone: {
        type: String,
        default: "",
      },
      shopName: {
        type: String,
        default: "",
      },
    },

    deliveryAddress: {
      village: {
        type: String,
        required: true,
      },
      district: {
        type: String,
        required: true,
      },
      state: {
        type: String,
        required: true,
      },
      country: {
        type: String,
        default: "India",
      },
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
        validate: {
          validator: (coordinates) =>
            Array.isArray(coordinates) &&
            coordinates.length === 2 &&
            coordinates[0] >= -180 &&
            coordinates[0] <= 180 &&
            coordinates[1] >= -90 &&
            coordinates[1] <= 90,
          message: "Invalid longitude or latitude.",
        },
      },
    },

    products: [
      {
        name: {
          type: String,
          required: true,
        },
        category: {
          type: String,
          default: "FMCG",
        },
        quantity: {
          type: Number,
          required: true,
          min: 0.01,
        },
        unit: {
          type: String,
          enum: ["kg", "ton", "box", "carton", "piece"],
          default: "kg",
        },
      },
    ],

    totalWeightTons: {
      type: Number,
      required: true,
      min: 0,
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Consolidated",
        "In Transit",
        "Delivered",
        "Cancelled",
      ],
      default: "Pending",
    },

    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: true,
    },

    assignedVehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      default: null,
    },

    expectedDeliveryDate: {
      type: Date,
    },

    deliveredAt: {
      type: Date,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// Geospatial and query indexes
orderSchema.index({ location: "2dsphere" });
orderSchema.index({ status: 1 });
orderSchema.index({ warehouse: 1 });

// IMPORTANT: Register as Order, NOT Warehouse
const Order =
  mongoose.models.Order || mongoose.model("Order", orderSchema);

export default Order;
