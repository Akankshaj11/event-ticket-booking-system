import { z } from "zod";

export const getRecommendationsQuerySchema = z
  .object({
    limit: z.coerce
      .number()
      .int("Limit must be a whole number")
      .min(1, "Limit must be at least 1")
      .max(24, "Limit cannot exceed 24")
      .optional()
      .default(6),
  })
  .strict();

export type GetRecommendationsQuery = z.infer<
  typeof getRecommendationsQuerySchema
>;

export const updatePreferencesSchema = z
  .object({
    preferredCategories: z
      .array(z.string().trim().min(1).max(100))
      .max(15, "You can select up to 15 categories")
      .optional(),
    preferredLocation: z
      .string()
      .trim()
      .max(120, "Location is too long")
      .nullable()
      .optional(),
    maxBudget: z
      .number()
      .finite("Budget must be a valid number")
      .min(0, "Budget cannot be negative")
      .max(100000000, "Budget is too high")
      .refine(
        (val) => /^\d+(\.\d{1,2})?$/.test(val.toString()),
        "Budget can have at most two decimal places"
      )
      .nullable()
      .optional(),
  })
  .strict();

export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;

export const eventFeedbackSchema = z
  .object({
    sentiment: z.enum(["LIKE", "DISLIKE"]),
  })
  .strict();

export type EventFeedbackInput = z.infer<typeof eventFeedbackSchema>;
