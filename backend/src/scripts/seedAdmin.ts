import mongoose from "mongoose";

import { env } from "../config/env";
import { connectDatabase } from "../config/database";
import User from "../models/User";
import { hashPassword } from "../utils/password";

const seedAdmin = async (): Promise<void> => {
  try {
    if (env.NODE_ENV !== "development") {
      throw new Error(
        "This admin seeding script is restricted to development"
      );
    }

    const adminEmail = process.env.ADMIN_EMAIL
      ?.trim()
      .toLowerCase();

    const adminPassword = process.env.ADMIN_PASSWORD;

    const adminName =
      process.env.ADMIN_NAME?.trim() || "Administrator";

    if (!adminEmail || !adminPassword) {
      throw new Error(
        "ADMIN_EMAIL and ADMIN_PASSWORD are required"
      );
    }

    if (
      adminPassword.length < 8 ||
      Buffer.byteLength(adminPassword, "utf8") > 72
    ) {
      throw new Error("Invalid admin password length");
    }

    console.log("Connecting to MongoDB...");

    await connectDatabase();

    if (mongoose.connection.name !== "event_booking_dev") {
      throw new Error("Unexpected database");
    }

    await User.init();

    console.log("Database:", mongoose.connection.name);

    const existingUser = await User.findOne({
      email: adminEmail,
    });

    if (existingUser) {
      console.log("An account with this email already exists");
      console.log("Existing role:", existingUser.role);

      if (existingUser.role !== "ADMIN") {
        throw new Error(
          "Existing account is not an administrator. " +
          "Use a separate admin email."
        );
      }

      console.log("Administrator already exists");
      return;
    }

    const passwordHash = await hashPassword(adminPassword);

    const admin = await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
    });

    console.log("Administrator created successfully");
    console.log("Email:", admin.email);
    console.log("Role:", admin.role);

  } catch (error) {
    console.error("Admin seeding failed:", error);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
    console.log("Database disconnected");
  }
};

seedAdmin();