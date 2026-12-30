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
  searchEvents as searchEventsService,
  addSeats as addSeatsService,
} from "../services/event.service";

import {
  discoverEvents as discoverEventsService,
} from "../services/discovery.service";

import {
  recordSearchHistory,
} from "../services/recommendation.service";

import { AppError } from "../utils/AppError";

import type {
  SearchEventInput,
} from "../validators/event.validator";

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



export const searchEvents = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const filters =
      res.locals.validatedQuery as SearchEventInput;

    const events = await searchEventsService(
      filters
    );

    if (req.user) {
      const summaryQuery = [filters.name, filters.venue, filters.category]
        .filter(Boolean)
        .join(" ");
      if (summaryQuery || filters.maxPrice !== undefined) {
        void recordSearchHistory({
          userId: req.user.id,
          query: summaryQuery || `price <= ${filters.maxPrice}`,
          category: filters.category,
          venue: filters.venue,
          maxPrice: filters.maxPrice,
        });
      }
    }

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: events,
    });

  } catch (error) {
    next(error);
  }
};






export const addSeats = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Step 1: Extract event ID
    const eventId = req.params.id;

    // Step 2: Validate event ID type
    if (typeof eventId !== "string") {
      throw new AppError(
        400,
        "Invalid event ID"
      );
    }

    // Step 3: Execute service
    const event = await addSeatsService(
      eventId,
      req.body
    );

    // Step 4: Return successful response
    res.status(200).json({
      success: true,
      message: "Seats added successfully",
      data: event,
    });

  } catch (error) {
    next(error);
  }
};

export const discoverEvents = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await discoverEventsService(req.body, req.user?.id);

    res.status(200).json({
      success: true,
      message: "AI event discovery completed successfully",
      data: result,
    });

  } catch (error) {
    next(error);
  }
};