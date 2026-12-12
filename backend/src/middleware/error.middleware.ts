import {
  Request,
  Response,
  NextFunction,
} from "express";

import { AppError } from "../utils/AppError";

export const errorHandler = (
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): void => {

  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });

    return;
  }

  // Handle MongoDB duplicate-key errors
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    res.status(409).json({
      success: false,
      message: "A record with this unique value already exists",
    });

    return;
  }

  // Handle malformed JSON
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

  console.error("Unexpected application error");

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};