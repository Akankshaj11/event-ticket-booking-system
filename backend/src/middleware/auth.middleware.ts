import type {
  Request,
  Response,
  NextFunction,
} from "express";

import mongoose from "mongoose";

import User from "../models/User";
import { verifyToken } from "../utils/jwt";
import { AppError } from "../utils/AppError";

import type {
  AuthTokenPayload,
} from "../types/auth.types";

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Step 1: Get authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new AppError(
        401,
        "Authentication token is required"
      );
    }

    // Step 2: Validate Bearer token format
    const parts = authHeader.trim().split(/\s+/);

    if (
      parts.length !== 2 ||
      parts[0].toLowerCase() !== "bearer" ||
      !parts[1]
    ) {
      throw new AppError(
        401,
        "Invalid authorization format"
      );
    }

    // Step 3: Extract token
    const token = parts[1];

    // Step 4: Verify JWT token
    let decoded: AuthTokenPayload;

    try {
      decoded = verifyToken(token);
    } catch {
      throw new AppError(
        401,
        "Invalid or expired token"
      );
    }

    // Step 5: Validate MongoDB user ID
    if (!mongoose.isValidObjectId(decoded.sub)) {
      throw new AppError(401, "Invalid token");
    }

    // Step 6: Find authenticated user
    const user = await User.findById(decoded.sub);

    if (!user) {
      throw new AppError(
        401,
        "User no longer exists"
      );
    }

    // Step 7: Attach user to request
    req.user = {
      id: user._id.toString(),
      role: user.role,
    };

    // Step 8: Continue to the controller
    next();

  } catch (error) {
    next(error);
  }
};