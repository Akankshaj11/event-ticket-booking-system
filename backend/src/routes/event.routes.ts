import { Router } from "express";

import {
  createEvent,
  getUpcomingEvents,
  updateEvent,
  deleteEvent,
} from "../controllers/event.controller";

import {
  authenticate,
} from "../middleware/auth.middleware";

import {
  authorize,
} from "../middleware/role.middleware";

import {
  validate,
} from "../middleware/validate.middleware";

import {
  createEventSchema,
  updateEventSchema,
} from "../validators/event.validator";

const router = Router();

// Create event - Admin only
router.post(
  "/",
  authenticate,
  authorize("ADMIN"),
  validate(createEventSchema),
  createEvent
);

// View upcoming events - Authenticated users
router.get(
  "/",
  authenticate,
  getUpcomingEvents
);

// Update event - Admin only
router.put(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  validate(updateEventSchema),
  updateEvent
);

// Delete event - Admin only
router.delete(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  deleteEvent
);

export default router;