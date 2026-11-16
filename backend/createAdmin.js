
import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import User from "./models/User.js";

dotenv.config();

const createAdmin = async () => {
  try {
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
      throw new Error("Admin credentials are missing from .env");
    }

    await connectDB();

    let admin = await User.findOne({
      email: process.env.ADMIN_EMAIL.toLowerCase().trim(),
    });

    if (admin) {
      admin.role = "admin";
      admin.isActive = true;
      await admin.save();

      console.log("Existing account promoted to admin.");
    } else {
      admin = await User.create({
        name: process.env.ADMIN_NAME || "RuralRoute Admin",
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
        role: "admin",
      });

      console.log("Admin account created successfully.");
    }

    console.log("Admin email:", admin.email);
    console.log("Admin role:", admin.role);
  } catch (error) {
    console.error("Admin setup failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
