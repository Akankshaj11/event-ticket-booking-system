import express from "express";
import cors from "cors";
import helmet from "helmet";

import { env } from "./config/env";

import authRoutes from "./routes/auth.routes";
import eventRoutes from "./routes/event.routes";

import {
  errorHandler,
} from "./middleware/error.middleware";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: env.FRONTEND_URL,
  })
);

app.use(express.json());

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Event Ticket Booking System API is running",
  });
});

// Health endpoint
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "healthy",
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Event routes
app.use("/api/events", eventRoutes);

// Global error handler
app.use(errorHandler);

export default app;