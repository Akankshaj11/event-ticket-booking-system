// import dotenv from "dotenv";
// import { z } from "zod";

// dotenv.config();

// const envSchema = z.object({
//   PORT: z.coerce.number().int().positive().default(5000),

//   NODE_ENV: z
//     .enum(["development", "test", "production"])
//     .default("development"),

//   MONGODB_URI: z.string().min(1, "MongoDB URI is required"),

//   JWT_SECRET: z.string().min(32, "JWT secret must be at least 32 characters"),

//   FRONTEND_URL: z.string().url().default("http://localhost:5173"),
// });

// const result = envSchema.safeParse(process.env);

// if (!result.success) {
//   console.error(
//     "Invalid environment variables:",
//     result.error.flatten().fieldErrors
//   );

//   throw new Error("Environment configuration failed");
// }

// export const env = result.data;







import dotenv from "dotenv";
import { z } from "zod";

const environment = process.env.NODE_ENV || "development";

// Select the environment file
const envFile =
  environment === "test"
    ? ".env.test"
    : environment === "production"
      ? ".env.production"
      : ".env";

// Load environment variables
dotenv.config({
  path: envFile,
  quiet: true,
});

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),

  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  MONGODB_URI: z.string().min(1, "MongoDB URI is required"),

  JWT_SECRET: z
    .string()
    .min(32, "JWT secret must contain at least 32 characters"),

  FRONTEND_URL: z
    .string()
    .url()
    .default("http://localhost:5173"),

  GEMINI_API_KEY: z
    .string()
    .trim()
    .min(1)
    .optional(),

  GEMINI_MODEL: z
    .string()
    .trim()
    .min(1)
    .default("gemini-3.5-flash-lite"),

  GEMINI_EMBEDDING_MODEL: z
    .string()
    .trim()
    .min(1)
    .default("gemini-embedding-001"),

  GEMINI_EMBEDDING_DIMENSIONS: z.coerce
    .number()
    .int()
    .positive()
    .default(768),

  VECTOR_SEARCH_INDEX_NAME: z
    .string()
    .trim()
    .min(1)
    .default("event_embedding_index"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error(
    "Invalid environment variables:",
    result.error.flatten().fieldErrors
  );

  throw new Error("Environment configuration failed");
}

export const env = result.data;