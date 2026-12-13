import { Router } from "express";

import {
  getMyBookings,
  cancelBooking,
} from "../controllers/booking.controller";

import {
  authenticate,
} from "../middleware/auth.middleware";

const router = Router();

// Retrieve authenticated user's bookings
router.get(
  "/me",
  authenticate,
  getMyBookings
);

// Cancel booking
router.post(
  "/:id/cancel",
  authenticate,
  cancelBooking
);

export default router;