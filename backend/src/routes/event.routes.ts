import { Router } from "express";

import {
  createEvent,
  getUpcomingEvents,
  updateEvent,
  deleteEvent,
  searchEvents,
  discoverEvents,
  addSeats,
} from "../controllers/event.controller";

import {
  authenticate,
} from "../middleware/auth.middleware";

import {
  authorize,
} from "../middleware/role.middleware";

import {
  validate,
  validateQuery,
} from "../middleware/validate.middleware";

import {
  createEventSchema,
  updateEventSchema,
  searchEventSchema,
  discoverEventsSchema,
  addSeatsSchema,
} from "../validators/event.validator";

import {
  bookTickets,
} from "../controllers/booking.controller";

import {
  bookTicketsSchema,
} from "../validators/booking.validator";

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

// Search and filter events
router.get(
  "/search",
  authenticate,
  validateQuery(searchEventSchema),
  searchEvents
);

// AI natural-language event discovery
router.post(
  "/discover",
  authenticate,
  validate(discoverEventsSchema),
  discoverEvents
);

// Book event tickets
router.post(
  "/:id/book",
  authenticate,
  validate(bookTicketsSchema),
  bookTickets
);


router.post(
  "/:id/add-seats",
  authenticate,
  authorize("ADMIN"),
  validate(addSeatsSchema),
  addSeats
);

export default router;