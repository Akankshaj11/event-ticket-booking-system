import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";

import { env } from "./config/env";

import authRoutes from "./routes/auth.routes";
import eventRoutes from "./routes/event.routes";
import bookingRoutes from "./routes/booking.routes";
import recommendationRoutes from "./routes/recommendation.routes";

import {
  errorHandler,
} from "./middleware/error.middleware";

import {
  notFoundHandler,
} from "./middleware/notFound.middleware";

const app = express();

// ==========================================
// SECURITY CONFIGURATION
// ==========================================

app.disable("x-powered-by");

app.use(helmet());

const allowedOrigins = Array.from(
  new Set(
    [
      env.FRONTEND_URL,
      process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : undefined,
      process.env.VERCEL_BRANCH_URL
        ? `https://${process.env.VERCEL_BRANCH_URL}`
        : undefined,
      process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : undefined,
    ].filter((origin): origin is string => Boolean(origin))
  )
);

app.use(
  cors({
    origin: allowedOrigins,

    methods: [
      "GET",
      "POST",
      "PUT",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
  })
);

// ==========================================
// REQUEST BODY PARSING
// ==========================================

app.use(
  express.json({
    limit: "100kb",
  })
);

// ==========================================
// ROOT ENDPOINT
// ==========================================

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Event Ticket Booking System API is running",
    version: "1.0.0",
  });
});

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (_req, res) => {

  const isDatabaseConnected =
    mongoose.connection.readyState === 1;

  res.status(
    isDatabaseConnected ? 200 : 503
  ).json({
    success: isDatabaseConnected,

    status: isDatabaseConnected
      ? "healthy"
      : "unhealthy",

    database: isDatabaseConnected
      ? "connected"
      : "disconnected",

    timestamp: new Date().toISOString(),
  });

});

// ==========================================
// API ROUTES
// ==========================================

app.use("/api/auth", authRoutes);

app.use("/api/events", eventRoutes);

app.use("/api/bookings", bookingRoutes);

app.use("/api/recommendations", recommendationRoutes);

// ==========================================
// GLOBAL ERROR HANDLING
// ==========================================

app.use(notFoundHandler);

app.use(errorHandler);

export default app;
