import { z } from "zod";

export const bookTicketsSchema = z.object({
  tickets: z.number()
    .int("Ticket quantity must be a whole number")
    .min(1, "At least one ticket must be booked")
    .max(
      Number.MAX_SAFE_INTEGER,
      "Ticket quantity is too large"
    ),

  promoCode: z
    .string()
    .trim()
    .min(1, "Promo code cannot be empty")
    .max(30, "Promo code is too long")
    .transform((code) => code.toUpperCase())
    .optional(),
})
.strict();

export type BookTicketsInput = z.infer<
  typeof bookTicketsSchema
>;
