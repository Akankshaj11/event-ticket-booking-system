import type {
  Request,
  Response,
  NextFunction,
} from "express";

import mongoose from "mongoose";

import { AppError } from "../utils/AppError";
import { env } from "../config/env";

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): void => {

  // 1. Handle already-sent responses
  if (res.headersSent) {
    next(error);
    return;
  }

  // 2. Handle custom application errors
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });

    return;
  }

  // 3. Handle duplicate MongoDB records
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    res.status(409).json({
      success: false,
      message: "A record with this value already exists",
    });

    return;
  }

  // 4. Handle Mongoose validation errors
  if (
    error instanceof mongoose.Error.ValidationError
  ) {
    res.status(400).json({
      success: false,
      message: "Database validation failed",

      errors: Object.values(error.errors).map(
        (item) => ({
          field: item.path,
          message: item.message,
        })
      ),
    });

    return;
  }

  // 5. Handle invalid MongoDB IDs
  if (
    error instanceof mongoose.Error.CastError
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid resource identifier",
    });

    return;
  }

  // 6. Handle malformed JSON
  if (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON request body",
    });

    return;
  }

  // 7. Handle oversized request bodies
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    error.status === 413
  ) {
    res.status(413).json({
      success: false,
      message: "Request body is too large",
    });

    return;
  }

  // 8. Log unexpected errors
  if (env.NODE_ENV === "development") {
    console.error(error);
  } else {
    console.error("Unexpected application error");
  }

  // 9. Return safe internal server error
  res.status(500).json({
    success: false,
    message: "Internal server error",
  });

};