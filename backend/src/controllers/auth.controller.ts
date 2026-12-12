import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  registerUser,
  loginUser,
  getCurrentUser,
} from "../services/auth.service";

import { AppError } from "../utils/AppError";

// Registration controller
export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = await registerUser(req.body);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user,
    });

  } catch (error) {
    next(error);
  }
};

// Login controller
export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await loginUser(req.body);

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });

  } catch (error) {
    next(error);
  }
};


export const getMe = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError(
        401,
        "Authentication required"
      );
    }

    const user = await getCurrentUser(req.user.id);

    res.status(200).json({
      success: true,
      message: "User retrieved successfully",
      data: user,
    });

  } catch (error) {
    next(error);
  }
};