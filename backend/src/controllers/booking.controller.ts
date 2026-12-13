import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  bookTickets as bookTicketsService,
  getMyBookings as getMyBookingsService,
  cancelBooking as cancelBookingService,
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




export const getMyBookings = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Check authenticated user
    if (!req.user) {
      throw new AppError(
        401,
        "Authentication required"
      );
    }

    // Retrieve user's booking history
    const bookings = await getMyBookingsService(
      req.user.id
    );

    // Return successful response
    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: bookings,
    });

  } catch (error) {
    next(error);
  }
};




export const cancelBooking = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Verify authenticated user
    if (!req.user) {
      throw new AppError(
        401,
        "Authentication required"
      );
    }

    const userId = req.user.id;

    // Retrieve booking ID
    const bookingId = req.params.id;

    if (typeof bookingId !== "string") {
      throw new AppError(
        400,
        "Invalid booking ID"
      );
    }

    // Execute cancellation service
    const booking = await cancelBookingService(
      userId,
      bookingId
    );

    // Return successful response
    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: booking,
    });

  } catch (error) {
    next(error);
  }
};