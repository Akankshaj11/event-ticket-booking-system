import { Router } from "express";

import {
  clearEventFeedback,
  getInteractions,
  getPreferences,
  getRecommendations,
  getSavedEvents,
  saveEvent,
  submitEventFeedback,
  unsaveEvent,
  updatePreferences,
} from "../controllers/recommendation.controller";
import { authenticate } from "../middleware/auth.middleware";
import { validate, validateQuery } from "../middleware/validate.middleware";
import {
  eventFeedbackSchema,
  getRecommendationsQuerySchema,
  updatePreferencesSchema,
} from "../validators/recommendation.validator";

const router = Router();

router.use(authenticate);

// Hybrid personalized recommendations
router.get(
  "/",
  validateQuery(getRecommendationsQuerySchema),
  getRecommendations
);

// Explicit preferences
router.get("/preferences", getPreferences);
router.put(
  "/preferences",
  validate(updatePreferencesSchema),
  updatePreferences
);

// Combined saved IDs, feedback map, and preferences for UI hydration
router.get("/interactions", getInteractions);

// Saved / bookmarked events
router.get("/saved", getSavedEvents);
router.post("/saved/:eventId", saveEvent);
router.delete("/saved/:eventId", unsaveEvent);

// Event feedback (LIKE / DISLIKE)
router.post(
  "/feedback/:eventId",
  validate(eventFeedbackSchema),
  submitEventFeedback
);
router.delete("/feedback/:eventId", clearEventFeedback);

export default router;
