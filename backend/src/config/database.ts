import mongoose from "mongoose";

import { env } from "./env";

let connectionPromise: Promise<typeof mongoose> | null = null;

export const connectDatabase = async (): Promise<void> => {

  // Reuse an existing active connection
  if (mongoose.connection.readyState === 1) {
    return;
  }

  // Reuse an ongoing connection attempt
  if (!connectionPromise) {

    connectionPromise = mongoose.connect(
      env.MONGODB_URI,
      {
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
        maxPoolSize: 5,
        minPoolSize: 0,
      }
    )
    .then((connection) => {

      console.log("MongoDB connected successfully");

      console.log(`Environment: ${env.NODE_ENV}`);

      console.log(`Database: ${mongoose.connection.name}`);

      return connection;

    })
    .finally(() => {
      connectionPromise = null;
    });

  }

  await connectionPromise;

};

export const disconnectDatabase = async (): Promise<void> => {

  await mongoose.disconnect();

  connectionPromise = null;

  console.log("MongoDB disconnected successfully");

};