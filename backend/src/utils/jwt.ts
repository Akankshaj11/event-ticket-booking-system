import jwt from "jsonwebtoken";
import { env } from "../config/env";

import type {
  AuthTokenPayload,
  UserRole,
} from "../types/auth.types";

const TOKEN_EXPIRY = "1h";

export const generateToken = (
  userId: string,
  role: UserRole
): string => {
  return jwt.sign(
    { role },
    env.JWT_SECRET,
    {
      subject: userId,
      expiresIn: TOKEN_EXPIRY,
      algorithm: "HS256",
    }
  );
};

export const verifyToken = (
  token: string
): AuthTokenPayload => {
  const decoded = jwt.verify(
    token,
    env.JWT_SECRET,
    {
      algorithms: ["HS256"],
    }
  );

  if (
    typeof decoded === "string" ||
    typeof decoded.sub !== "string" ||
    typeof decoded.exp !== "number" ||
    (decoded.role !== "USER" && decoded.role !== "ADMIN")
  ) {
    throw new Error("Invalid token payload");
  }

  return decoded as AuthTokenPayload;
};