import { z } from "zod";

const baseEventFields = {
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

  venueLat: z
    .number()
    .finite("Invalid latitude")
    .min(-90, "Latitude must be between -90 and 90")
    .max(90, "Latitude must be between -90 and 90")
    .optional(),

  venueLng: z
    .number()
    .finite("Invalid longitude")
    .min(-180, "Longitude must be between -180 and 180")
    .max(180, "Longitude must be between -180 and 180")
    .optional(),

  venueMapUrl: z
    .string()
    .trim()
    .max(500, "Map URL is too long")
    .refine(
      (value) => {
        try {
          const parsed = new URL(value);
          return parsed.protocol === "https:" || parsed.protocol === "http:";
        } catch {
          return false;
        }
      },
      "Map URL must be a valid http:// or https:// link"
    )
    .optional(),

  category: z
    .string()
    .trim()
    .min(1, "Category is required")
    .max(100, "Category is too long"),

  description: z
    .string()
    .trim()
    .max(2000, "Description is too long (maximum 2000 characters)")
    .optional(),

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

  discountPercent: z
    .number()
    .min(0, "Discount percentage cannot be negative")
    .max(100, "Discount percentage cannot exceed 100")
    .refine(
      (val) => /^\d+(\.\d{1,2})?$/.test(val.toString()),
      "Discount percentage can have at most two decimal places"
    )
    .optional(),

  promoCode: z
    .string()
    .trim()
    .min(1, "Promo code cannot be empty")
    .max(30, "Promo code is too long")
    .transform((code) => code.toUpperCase())
    .optional(),

  promoDiscount: z
    .number()
    .positive("Promo discount must be greater than 0")
    .max(100000000, "Promo discount is too high")
    .refine(
      (val) => /^\d+(\.\d{1,2})?$/.test(val.toString()),
      "Promo discount can have at most two decimal places"
    )
    .optional(),
};

export const createEventSchema = z
  .object(baseEventFields)
  .superRefine((data, ctx) => {
    const hasCode = data.promoCode !== undefined;
    const hasDiscount = data.promoDiscount !== undefined;

    if (hasCode && !hasDiscount) {
      ctx.addIssue({
        code: "custom",
        path: ["promoDiscount"],
        message: "Promo discount is required when a promo code is set",
      });
    }

    if (!hasCode && hasDiscount) {
      ctx.addIssue({
        code: "custom",
        path: ["promoCode"],
        message: "Promo code is required when a promo discount is set",
      });
    }

    const hasLat = data.venueLat !== undefined;
    const hasLng = data.venueLng !== undefined;

    if (hasLat !== hasLng) {
      ctx.addIssue({
        code: "custom",
        path: [hasLat ? "venueLng" : "venueLat"],
        message: "Both latitude and longitude must be provided together",
      });
    }

    if (data.ticketPrice === 0) {
      if (data.discountPercent !== undefined && data.discountPercent > 0) {
        ctx.addIssue({
          code: "custom",
          path: ["discountPercent"],
          message: "Discounts cannot be applied to free events",
        });
      }

      if (hasCode || hasDiscount) {
        ctx.addIssue({
          code: "custom",
          path: [hasCode ? "promoCode" : "promoDiscount"],
          message: "Promo codes cannot be applied to free events",
        });
      }
    }
  });

export type CreateEventInput = z.infer<
  typeof createEventSchema
>;



export const updateEventSchema = z
  .object({
    eventCode: baseEventFields.eventCode.optional(),
    name: baseEventFields.name.optional(),
    venue: baseEventFields.venue.optional(),
    venueLat: baseEventFields.venueLat.nullable().optional(),
    venueLng: baseEventFields.venueLng.nullable().optional(),
    venueMapUrl: baseEventFields.venueMapUrl.nullable().optional(),
    category: baseEventFields.category.optional(),
    description: baseEventFields.description.nullable().optional(),
    eventDate: baseEventFields.eventDate.optional(),
    ticketPrice: baseEventFields.ticketPrice.optional(),
    discountPercent: baseEventFields.discountPercent.nullable().optional(),
    promoCode: baseEventFields.promoCode.nullable().optional(),
    promoDiscount: baseEventFields.promoDiscount.nullable().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "At least one field must be provided",
      });
    }

    const codeSet = data.promoCode !== undefined && data.promoCode !== null;
    const discountSet =
      data.promoDiscount !== undefined && data.promoDiscount !== null;
    const codeCleared = data.promoCode === null;
    const discountCleared = data.promoDiscount === null;

    if (codeSet && discountCleared) {
      ctx.addIssue({
        code: "custom",
        path: ["promoDiscount"],
        message: "Promo discount is required when a promo code is set",
      });
    }

    if (discountSet && codeCleared) {
      ctx.addIssue({
        code: "custom",
        path: ["promoCode"],
        message: "Promo code is required when a promo discount is set",
      });
    }
  });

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

export const discoverEventsSchema = z
  .object({
    query: z
      .string()
      .trim()
      .min(2, "Please enter at least 2 characters to discover events")
      .max(500, "Search query is too long (maximum 500 characters)"),
    limit: z
      .number()
      .int("Limit must be a whole number")
      .min(1, "Limit must be at least 1")
      .max(50, "Limit cannot exceed 50")
      .optional()
      .default(12),
  })
  .strict();

export type DiscoverEventsInput = z.infer<typeof discoverEventsSchema>;

const nullableTrimmedString = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .nullable()
  .optional()
  .transform((val) => (val === null || val === "" ? undefined : val));

const nullableIsoDateString = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((val) => {
    if (!val) return undefined;
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
    if (!Number.isNaN(Date.parse(val))) return val;
    return undefined;
  });

const nullablePriceNumber = z
  .number()
  .finite()
  .min(0)
  .max(100000000)
  .nullable()
  .optional()
  .transform((val) => (val === null ? undefined : val));

export const extractedDiscoveryIntentSchema = z.object({
  semanticQuery: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .optional(),
  venue: nullableTrimmedString,
  category: nullableTrimmedString,
  startDate: nullableIsoDateString,
  endDate: nullableIsoDateString,
  minPrice: nullablePriceNumber,
  maxPrice: nullablePriceNumber,
  isFreeOnly: z
    .boolean()
    .nullable()
    .optional()
    .transform((val) => (val === true ? true : undefined)),
  summary: z
    .string()
    .trim()
    .min(1)
    .max(240)
    .optional(),
  suggestedKeywords: z
    .array(z.string().trim().min(1).max(60))
    .max(10)
    .optional()
    .default([]),
});

export type ExtractedDiscoveryIntent = z.infer<
  typeof extractedDiscoveryIntentSchema
>;
