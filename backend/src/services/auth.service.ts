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

// Registration
export const registerUser = async (
  input: RegisterInput
) => {
  const { name, email, password } = input;

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new AppError(409, "Email already registered");
  }

  const passwordHash = await hashPassword(password);

  const user = await User.create({
    name,
    email,
    passwordHash,
    role: "USER",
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