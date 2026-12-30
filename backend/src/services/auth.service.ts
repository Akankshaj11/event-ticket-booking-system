import User from "../models/User";

import type {
  RegisterInput,
  LoginInput,
} from "../validators/auth.validator";

import {
  hashPassword,
  comparePassword,
} from "../utils/password";

import { AppError } from "../utils/AppError";
import { generateToken } from "../utils/jwt";

const getAllowedAdminEmails = (): Set<string> => {
  const allowedEmails = new Set<string>();

  const singleAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (singleAdminEmail) {
    allowedEmails.add(singleAdminEmail);
  }

  const adminEmailsList = process.env.ADMIN_EMAILS;
  if (adminEmailsList) {
    for (const entry of adminEmailsList.split(",")) {
      const normalized = entry.trim().toLowerCase();
      if (normalized) {
        allowedEmails.add(normalized);
      }
    }
  }

  return allowedEmails;
};

// Registration
export const registerUser = async (
  input: RegisterInput
) => {
  const { name, email, password, role = "USER" } = input;
  const normalizedEmail = email.trim().toLowerCase();

  if (role === "ADMIN") {
    const allowedAdminEmails = getAllowedAdminEmails();

    if (!allowedAdminEmails.has(normalizedEmail)) {
      throw new AppError(
        403,
        "This email is not authorized to register as an administrator"
      );
    }
  }

  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    throw new AppError(409, "Email already registered");
  }

  const passwordHash = await hashPassword(password);

  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    role,
  });

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
};

// Login
export const loginUser = async (
  input: LoginInput
) => {
  const { email, password } = input;

  const user = await User.findOne({ email })
    .select("+passwordHash");

  if (!user) {
    throw new AppError(
      401,
      "Invalid email or password"
    );
  }

  const isPasswordValid = await comparePassword(
    password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    throw new AppError(
      401,
      "Invalid email or password"
    );
  }

  const token = generateToken(
    user._id.toString(),
    user.role
  );

  return {
    token,
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};



export const getCurrentUser = async (
  userId: string
) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError(401, "User no longer exists");
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
};
