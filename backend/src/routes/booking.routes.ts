import { Router } from "express";

import {
  getMyBookings,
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

export default router;