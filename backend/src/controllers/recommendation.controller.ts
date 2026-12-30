import type { Request, Response, NextFunction } from "express";

import {
  getPersonalizedRecommendations as getRecommendationsService,
  getSavedEvents as getSavedEventsService,
  getUserInteractions as getUserInteractionsService,
  getUserPreferences as getUserPreferencesService,
  removeEventFeedback as removeEventFeedbackService,
  saveEvent as saveEventService,
  setEventFeedback as setEventFeedbackService,
  unsaveEvent as unsaveEventService,
  updateUserPreferences as updateUserPreferencesService,
} from "../services/recommendation.service";
import { AppError } from "../utils/AppError";
import type { GetRecommendationsQuery } from "../validators/recommendation.validator";

const requireUserId = (req: Request): string => {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }
  return req.user.id;
};

const requireEventIdParam = (req: Request): string => {
  const eventId = req.params.eventId;
  if (typeof eventId !== "string") {
    throw new AppError(400, "Invalid event ID");
  }
  return eventId;
};

export const getRecommendations = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = requireUserId(req);
    const { limit } = res.locals.validatedQuery as GetRecommendationsQuery;

    const result = await getRecommendationsService(userId, limit);

    res.status(200).json({
      success: true,
      message: "Personalized recommendations retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getPreferences = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = requireUserId(req);
    const preferences = await getUserPreferencesService(userId);

    res.status(200).json({
      success: true,
      message: "Preferences retrieved successfully",
      data: preferences,
    });
  } catch (error) {
    next(error);
  }
};

export const updatePreferences = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = requireUserId(req);
    const preferences = await updateUserPreferencesService(userId, req.body);

    res.status(200).json({
      success: true,
      message: "Preferences updated successfully",
      data: preferences,
    });
  } catch (error) {
    next(error);
  }
};

export const getInteractions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = requireUserId(req);
    const interactions = await getUserInteractionsService(userId);

    res.status(200).json({
      success: true,
      message: "User interactions retrieved successfully",
      data: interactions,
    });
  } catch (error) {
    next(error);
  }
};

export const getSavedEvents = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = requireUserId(req);
    const events = await getSavedEventsService(userId);

    res.status(200).json({
      success: true,
      message: "Saved events retrieved successfully",
      data: events,
    });
  } catch (error) {
    next(error);
  }
};

export const saveEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = requireUserId(req);
    const eventId = requireEventIdParam(req);
    const result = await saveEventService(userId, eventId);

    res.status(200).json({
      success: true,
      message: "Event saved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const unsaveEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = requireUserId(req);
    const eventId = requireEventIdParam(req);
    const result = await unsaveEventService(userId, eventId);

    res.status(200).json({
      success: true,
      message: "Event removed from saved list",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const submitEventFeedback = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = requireUserId(req);
    const eventId = requireEventIdParam(req);
    const result = await setEventFeedbackService(userId, eventId, req.body);

    res.status(200).json({
      success: true,
      message: "Feedback recorded successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const clearEventFeedback = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = requireUserId(req);
    const eventId = requireEventIdParam(req);
    const result = await removeEventFeedbackService(userId, eventId);

    res.status(200).json({
      success: true,
      message: "Feedback cleared successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
