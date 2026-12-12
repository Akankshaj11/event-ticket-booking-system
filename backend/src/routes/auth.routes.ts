import { Router } from "express";

import {
  register,
  login,
} from "../controllers/auth.controller";

import { validate } from "../middleware/validate.middleware";

import {
  registerSchema,
  loginSchema,
} from "../validators/auth.validator";

const router = Router();

// Registration endpoint
router.post(
  "/register",
  validate(registerSchema),
  register
);

// Login endpoint
router.post(
  "/login",
  validate(loginSchema),
  login
);

export default router;