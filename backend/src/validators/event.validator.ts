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



// Validate and convert date query parameters
const searchDateSchema = (endOfDay: boolean) =>
  z.string()
    .trim()
    .refine(
      (value) => {
        // Date-only format: YYYY-MM-DD
        if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
          const date = new Date(
            `${value}T00:00:00.000Z`
          );

          return (
            !Number.isNaN(date.getTime()) &&
            date.toISOString().slice(0, 10) === value
          );
        }

        // ISO datetime with timezone
        return (
          /^\d{4}-\d{2}-\d{2}T/.test(value) &&
          /(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
          !Number.isNaN(Date.parse(value)) &&
          (() => {
            const day = value.slice(0, 10);
            const date = new Date(
              `${day}T00:00:00.000Z`
            );

            return (
              !Number.isNaN(date.getTime()) &&
              date.toISOString().slice(0, 10) === day
            );
          })()
        );
      },
      {
        message: "Invalid date format",
      }
    )
    .transform((value) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return new Date(
          endOfDay
            ? `${value}T23:59:59.999Z`
            : `${value}T00:00:00.000Z`
        );
      }

      return new Date(value);
    });

// Validate and convert price query parameters
const searchPriceSchema = z.string()
  .trim()
  .regex(
    /^\d+(\.\d{1,2})?$/,
    "Price must be a non-negative number with at most two decimal places"
  )
  .transform(Number)
  .refine(
    (value) =>
      Number.isFinite(value) &&
      Number.isSafeInteger(Math.round(value * 100)),
    {
      message: "Invalid ticket price",
    }
  );

// Search event query schema
export const searchEventSchema = z.object({
  name: z.string()
    .trim()
    .min(1)
    .max(100)
    .optional(),

  venue: z.string()
    .trim()
    .min(1)
    .max(100)
    .optional(),

  category: z.string()
    .trim()
    .min(1)
    .max(100)
    .optional(),

  startDate: searchDateSchema(false)
    .optional(),

  endDate: searchDateSchema(true)
    .optional(),

  minPrice: searchPriceSchema
    .optional(),

  maxPrice: searchPriceSchema
    .optional(),
})
.strict()
.superRefine((data, ctx) => {
  // Validate price range
  if (
    data.minPrice !== undefined &&
    data.maxPrice !== undefined &&
    data.minPrice > data.maxPrice
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["minPrice"],
      message:
        "Minimum price cannot exceed maximum price",
    });
  }

  // Validate date range
  if (
    data.startDate !== undefined &&
    data.endDate !== undefined &&
    data.startDate > data.endDate
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["startDate"],
      message:
        "Starting date cannot be after ending date",
    });
  }
});

export type SearchEventInput = z.infer<
  typeof searchEventSchema
>;




export const addSeatsSchema = z
  .object({
    seats: z
      .number()
      .int("Seat quantity must be a whole number")
      .min(1, "At least one seat must be added")
      .max(
        Number.MAX_SAFE_INTEGER,
        "Seat quantity exceeds the supported limit"
      ),
  })
  .strict();

export type AddSeatsInput = z.infer<
  typeof addSeatsSchema
>;