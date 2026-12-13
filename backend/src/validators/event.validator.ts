import { z } from "zod";

export const createEventSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(1, "Event code is required")
    .max(50, "Event code is too long")
    .transform((code) => code.toUpperCase()),

  name: z
    .string()
    .trim()
    .min(1, "Event name is required")
    .max(150, "Event name is too long"),

  venue: z
    .string()
    .trim()
    .min(1, "Venue is required")
    .max(200, "Venue is too long"),

  category: z
    .string()
    .trim()
    .min(1, "Category is required")
    .max(100, "Category is too long"),

  eventDate: z
    .string()
    .datetime({
      offset: true,
      message: "Event date must be a valid ISO datetime",
    }),

  ticketPrice: z
    .number()
    .min(0, "Ticket price cannot be negative")
    .max(100000000, "Ticket price is too high")
    .refine(
      (price) => /^\d+(\.\d{1,2})?$/.test(price.toString()),
      "Ticket price can have at most two decimal places"
    ),

  seatsAvailable: z
    .number()
    .int("Available seats must be a whole number")
    .min(0, "Available seats cannot be negative")
    .max(Number.MAX_SAFE_INTEGER),
});

export type CreateEventInput = z.infer<
  typeof createEventSchema
>;



export const updateEventSchema = createEventSchema
  .omit({
    seatsAvailable: true,
  })
  .partial()
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided",
    }
  );

export type UpdateEventInput = z.infer<
  typeof updateEventSchema
>;