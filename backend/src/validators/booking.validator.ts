import { z } from "zod";

export const bookTicketsSchema = z.object({
  tickets: z.number()
    .int("Ticket quantity must be a whole number")
    .min(1, "At least one ticket must be booked")
    .max(
      Number.MAX_SAFE_INTEGER,
      "Ticket quantity is too large"
    ),
})
.strict();

export type BookTicketsInput = z.infer<
  typeof bookTicketsSchema
>;