import { Router } from "express";

import {
  register,
  login,
  getMe,
} from "../controllers/auth.controller";

import { validate } from "../middleware/validate.middleware";

import { authenticate } from "../middleware/auth.middleware";

import {
  registerSchema,
  loginSchema,
} from "../validators/auth.validator";

const router = Router();

// Public routes
router.post(
  "/register",
  validate(registerSchema),
  register
);

router.post(
  "/login",
  validate(loginSchema),
  login
);

// Protected route
router.get(
  "/me",
  authenticate,
  getMe
);

export default router;