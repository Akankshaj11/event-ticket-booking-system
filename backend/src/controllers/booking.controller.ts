import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  bookTickets as bookTicketsService,
} from "../services/booking.service";

import { AppError } from "../utils/AppError";

export const bookTickets = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Retrieve authenticated user
    if (!req.user) {
      throw new AppError(
        401,
        "Authentication required"
      );
    }

    const userId = req.user.id;

    // Retrieve event ID
    const eventId = req.params.id;

    if (typeof eventId !== "string") {
      throw new AppError(
        400,
        "Invalid event ID"
      );
    }

    // Execute booking service
    const booking = await bookTicketsService(
      userId,
      eventId,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: booking,
    });

  } catch (error) {
    next(error);
  }
};