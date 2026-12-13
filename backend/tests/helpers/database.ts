import mongoose from "mongoose";
import { env } from "../../src/config/env";

export const connectTestDatabase = async (): Promise<void> => {
  if (env.NODE_ENV !== "test") {
    throw new Error(
      "Database connection is not in test mode"
    );
  }

  await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 20000,
  });

  if (mongoose.connection.name !== "event_booking_test") {
    await mongoose.disconnect();

    throw new Error(
      "Unsafe database connection: Expected event_booking_test"
    );
  }

  console.log(
    "Connected to database:",
    mongoose.connection.name
  );
};

export const clearTestDatabase = async (): Promise<void> => {
  if (
    env.NODE_ENV !== "test" ||
    mongoose.connection.name !== "event_booking_test"
  ) {
    throw new Error(
      "Refusing to clear a non-test database"
    );
  }

  const collections = mongoose.connection.collections;

  for (const collection of Object.values(collections)) {
    await collection.deleteMany({});
  }
};

export const disconnectTestDatabase = async (): Promise<void> => {
  await mongoose.disconnect();
};