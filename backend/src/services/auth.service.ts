import User from "../models/User";

import { RegisterInput } from "../validators/auth.validator";

import { hashPassword } from "../utils/password";

import { AppError } from "../utils/AppError";

export const registerUser = async (
  input: RegisterInput
) => {

  // Step 1: Extract registration data
  const { name, email, password } = input;

  // Step 2: Check if user already exists
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new AppError(409, "Email already registered");
  }

  // Step 3: Hash the password
  const passwordHash = await hashPassword(password);

  // Step 4: Create the user in MongoDB
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: "USER",
  });

  // Step 5: Return safe user information
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
};