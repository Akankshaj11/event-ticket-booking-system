import type {
  Request,
  Response,
  NextFunction,
} from "express";

import type { UserRole } from "../types/auth.types";
import { AppError } from "../utils/AppError";

export const authorize = (...allowedRoles: UserRole[]) => {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    try {
      // Check whether the user is authenticated
      if (!req.user) {
        throw new AppError(
          401,
          "Authentication required"
        );
      }

      // Check whether the user has the required role
      if (!allowedRoles.includes(req.user.role)) {
        throw new AppError(
          403,
          "You do not have permission to perform this action"
        );
      }

      // Allow access
      next();

    } catch (error) {
      next(error);
    }
  };
};