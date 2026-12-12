import mongoose from "mongoose";
import { env } from "../../src/config/env";

export const connectTestDatabase = async (): Promise<void> => {
  if (env.NODE_ENV !== "test") {
    throw new Error("Test environment is required");
  }

  await mongoose.connect(env.MONGODB_URI);

  if (mongoose.connection.name !== "event_booking_test") {
    await mongoose.disconnect();

    throw new Error(
      "Tests must use the event_booking_test database"
    );
  }
};

export const clearTestDatabase = async (): Promise<void> => {
  if (mongoose.connection.name !== "event_booking_test") {
    throw new Error("Unsafe database cleanup prevented");
  }

  const collections = mongoose.connection.collections;

  for (const collection of Object.values(collections)) {
    await collection.deleteMany({});
  }
};

export const disconnectTestDatabase = async (): Promise<void> => {
  await mongoose.disconnect();
};