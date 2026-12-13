import app from "./app";

import { env } from "./config/env";

import {
  connectDatabase,
} from "./config/database";

import User from "./models/User";
import Event from "./models/Event";
import Booking from "./models/Booking";

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();

    // Initialize database indexes
    await User.init();
    await Event.init();

    app.listen(env.PORT, () => {
      console.log(
        `Server running on port ${env.PORT}`
      );

      console.log(
        `Environment: ${env.NODE_ENV}`
      );
    });

  } catch (error) {
    console.error("Server startup failed:", error);

    process.exit(1);
  }
};

startServer();