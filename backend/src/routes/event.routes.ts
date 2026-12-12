import { Router } from "express";

import {
  createEvent,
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

export default router;