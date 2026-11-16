import mongoose from "mongoose";

const locationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["Point"],
      required: true,
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (coordinates) =>
          coordinates.length === 2 &&
          coordinates[0] >= -180 &&
          coordinates[0] <= 180 &&
          coordinates[1] >= -90 &&
          coordinates[1] <= 90,
        message: "Invalid vehicle coordinates.",
      },
    },
  },
  { _id: false },
);

const vehicleSchema = new mongoose.Schema(
  {
    vehicleId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },

    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },

    vehicleType: {
      type: String,
      enum: [
        "Mini Truck",
        "Pickup",
        "Light Commercial Vehicle",
        "Medium Truck",
        "Heavy Truck",
      ],
      required: true,
    },

    capacityTons: {
      type: Number,
      required: true,
      min: 0.1,
    },

    currentLoadTons: {
      type: Number,
      default: 0,
      min: 0,
    },

    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    driverName: {
      type: String,
      default: "",
    },

    driverPhone: {
      type: String,
      default: "",
    },

    fuelType: {
      type: String,
      enum: ["Diesel", "Petrol", "CNG", "Electric"],
      default: "Diesel",
    },

    fuelCostPerKm: {
      type: Number,
      default: 0,
      min: 0,
    },

    averageSpeedKmph: {
      type: Number,
      default: 35,
      min: 1,
    },

    status: {
      type: String,
      enum: ["Available", "On Delivery", "Maintenance", "Inactive"],
      default: "Available",
    },

    currentLocation: {
      type: locationSchema,
      default: undefined,
    },

    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Geographical queries for vehicle locations
vehicleSchema.index({ currentLocation: "2dsphere" });

const Vehicle = mongoose.model("Vehicle", vehicleSchema);

export default Vehicle;
