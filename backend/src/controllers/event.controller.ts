import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  createEvent as createEventService,
  getUpcomingEvents as getUpcomingEventsService,
  updateEvent as updateEventService,
  deleteEvent as deleteEventService,
} from "../services/event.service";

import { AppError } from "../utils/AppError";

// Create event
export const createEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const event = await createEventService(req.body);

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });

  } catch (error) {
    next(error);
  }
};

// Get upcoming events
export const getUpcomingEvents = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const events = await getUpcomingEventsService();

    res.status(200).json({
      success: true,
      message: "Upcoming events retrieved successfully",
      data: events,
    });

  } catch (error) {
    next(error);
  }
};



export const updateEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const eventId = req.params.id;

    if (typeof eventId !== "string") {
      throw new AppError(
        400,
        "Invalid event ID"
      );
    }

    const event = await updateEventService(
      eventId,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: event,
    });

  } catch (error) {
    next(error);
  }
};



export const deleteEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const eventId = req.params.id;

    if (typeof eventId !== "string") {
      throw new AppError(
        400,
        "Invalid event ID"
      );
    }

    const event = await deleteEventService(
      eventId
    );

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: event,
    });

  } catch (error) {
    next(error);
  }
};