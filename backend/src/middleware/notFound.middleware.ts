import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { AppError } from "../utils/AppError";

export const notFoundHandler = (
  _req: Request,
  _res: Response,
  next: NextFunction
): void => {

  next(
    new AppError(
      404,
      "Route not found"
    )
  );

};