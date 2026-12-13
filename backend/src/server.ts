import app from "./app";

import { env } from "./config/env";

import {
  connectDatabase,
  disconnectDatabase,
} from "./config/database";

import User from "./models/User";
import Event from "./models/Event";
import Booking from "./models/Booking";

const startServer = async (): Promise<void> => {

  try {

    // Connect MongoDB
    await connectDatabase();

    // Initialize models and indexes
    await User.init();
    await Event.init();
    await Booking.init();

    // Start HTTP server
    const server = app.listen(env.PORT, () => {

      console.log(
        `Server running on port ${env.PORT}`
      );

      console.log(
        `Environment: ${env.NODE_ENV}`
      );

    });

    let isShuttingDown = false;

    // Graceful shutdown
    const shutdown = (signal: string): void => {

      if (isShuttingDown) {
        return;
      }

      isShuttingDown = true;

      console.log(
        `${signal} received. Shutting down server...`
      );

      const timeout = setTimeout(() => {
        console.error("Graceful shutdown timed out");
        process.exit(1);
      }, 10000);

      timeout.unref();

      server.close(async (error) => {

        try {

          if (error) {
            throw error;
          }

          await disconnectDatabase();

          clearTimeout(timeout);

          console.log(
            "Server stopped successfully"
          );

          process.exit(0);

        } catch (error) {

          console.error(
            "Error during shutdown",
            error
          );

          process.exit(1);

        }

      });

    };

    process.on("SIGINT", () => {
      shutdown("SIGINT");
    });

    process.on("SIGTERM", () => {
      shutdown("SIGTERM");
    });

  } catch (error) {

    console.error(
      "Failed to start server:",
      error
    );

    process.exit(1);

  }

};

void startServer();