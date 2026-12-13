import mongoose from "mongoose";

import { env } from "./env";

export const connectDatabase = async (): Promise<void> => {

  await mongoose.connect(
    env.MONGODB_URI,
    {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    }
  );

  console.log("MongoDB connected successfully");

  console.log(
    `Environment: ${env.NODE_ENV}`
  );

  console.log(
    `Database: ${mongoose.connection.name}`
  );

};

export const disconnectDatabase = async (): Promise<void> => {

  await mongoose.disconnect();

  console.log("MongoDB disconnected successfully");

};