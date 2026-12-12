import mongoose from "mongoose";
import { env } from "./env";

export const connectDatabase = async (): Promise<void> => {
  await mongoose.connect(env.MONGODB_URI);

  console.log("MongoDB connected successfully");
  console.log(`Environment: ${env.NODE_ENV}`);
  console.log(`Database: ${mongoose.connection.name}`);
};