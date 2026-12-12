import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  createEvent as createEventService,
  getUpcomingEvents as getUpcomingEventsService,
} from "../services/event.service";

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