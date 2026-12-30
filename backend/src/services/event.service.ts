import Event from "../models/Event";
import mongoose from "mongoose";

import type {
  CreateEventInput,
  UpdateEventInput,
  SearchEventInput,
  AddSeatsInput,
} from "../validators/event.validator";

import { AppError } from "../utils/AppError";
import { rupeesToPaise } from "../utils/money";
import { formatEvent } from "../utils/event.mapper";

import { escapeRegex } from "../utils/escapeRegex";
import Booking from "../models/Booking";
import { syncEventEmbedding } from "./discovery.service";

const SOLD_OUT_RETENTION_MS = 24 * 60 * 60 * 1000;

export const createEvent = async (
  input: CreateEventInput
) => {
  const {
    eventCode,
    name,
    venue,
    venueLat,
    venueLng,
    venueMapUrl,
    category,
    description,
    eventDate,
    ticketPrice,
    seatsAvailable,
    discountPercent,
    promoCode,
    promoDiscount,
  } = input;

  // Check whether event code already exists
  const existingEvent = await Event.findOne({
    eventCode,
  });

  if (existingEvent) {
    throw new AppError(
      409,
      "Event code already exists"
    );
  }

  // Create event in MongoDB
  const event = await Event.create({
    eventCode,
    name,
    venue,
    venueLat,
    venueLng,
    venueMapUrl,
    category,
    description: description ? description : undefined,
    eventDate: new Date(eventDate),
    ticketPrice: rupeesToPaise(ticketPrice),
    seatsAvailable,
    soldOutAt: seatsAvailable === 0 ? new Date() : undefined,
    discountPercent,
    promoCode,
    promoDiscount:
      promoDiscount !== undefined ? rupeesToPaise(promoDiscount) : undefined,
  });

  // Best-effort embedding generation when AI discovery is configured
  void syncEventEmbedding(event);

  // Return formatted event
  return formatEvent(event);
};



export const getUpcomingEvents = async () => {
  return searchEvents({});
};



export const updateEvent = async (
  eventId: string,
  input: UpdateEventInput
) => {
  // Step 1: Validate event ID
  if (!mongoose.isObjectIdOrHexString(eventId)) {
    throw new AppError(
      400,
      "Invalid event ID"
    );
  }

  // Step 2: Check whether event exists
  const existingEvent = await Event.findById(eventId);

  if (!existingEvent) {
    throw new AppError(
      404,
      "Event not found"
    );
  }

  // Step 3: Check duplicate event code
  if (input.eventCode !== undefined) {
    const duplicateEvent = await Event.findOne({
      eventCode: input.eventCode,
      _id: {
        $ne: eventId,
      },
    });

    if (duplicateEvent) {
      throw new AppError(
        409,
        "Event code already exists"
      );
    }
  }

  // Step 4: Prepare permitted update fields
  const updateData: Partial<{
    eventCode: string;
    name: string;
    venue: string;
    venueLat: number;
    venueLng: number;
    venueMapUrl: string;
    category: string;
    description: string;
    eventDate: Date;
    ticketPrice: number;
    discountPercent: number;
    promoCode: string;
    promoDiscount: number;
  }> = {};

  const unsetData: Partial<
    Record<
      | "venueLat"
      | "venueLng"
      | "venueMapUrl"
      | "description"
      | "discountPercent"
      | "promoCode"
      | "promoDiscount",
      ""
    >
  > = {};

  if (input.eventCode !== undefined) {
    updateData.eventCode = input.eventCode;
  }

  if (input.name !== undefined) {
    updateData.name = input.name;
  }

  if (input.venue !== undefined) {
    updateData.venue = input.venue;
  }

  if (input.venueLat === null) {
    unsetData.venueLat = "";
  } else if (input.venueLat !== undefined) {
    updateData.venueLat = input.venueLat;
  }

  if (input.venueLng === null) {
    unsetData.venueLng = "";
  } else if (input.venueLng !== undefined) {
    updateData.venueLng = input.venueLng;
  }

  if (input.venueMapUrl === null || input.venueMapUrl === "") {
    unsetData.venueMapUrl = "";
  } else if (input.venueMapUrl !== undefined) {
    updateData.venueMapUrl = input.venueMapUrl;
  }

  if (input.category !== undefined) {
    updateData.category = input.category;
  }

  if (input.description === null || input.description === "") {
    unsetData.description = "";
  } else if (input.description !== undefined) {
    updateData.description = input.description;
  }

  if (input.eventDate !== undefined) {
    updateData.eventDate = new Date(input.eventDate);
  }

  if (input.ticketPrice !== undefined) {
    updateData.ticketPrice = rupeesToPaise(
      input.ticketPrice
    );
  }

  if (input.discountPercent === null) {
    unsetData.discountPercent = "";
  } else if (input.discountPercent !== undefined) {
    updateData.discountPercent = input.discountPercent;
  }

  if (input.promoCode === null) {
    unsetData.promoCode = "";
  } else if (input.promoCode !== undefined) {
    updateData.promoCode = input.promoCode;
  }

  if (input.promoDiscount === null) {
    unsetData.promoDiscount = "";
  } else if (input.promoDiscount !== undefined) {
    updateData.promoDiscount = rupeesToPaise(input.promoDiscount);
  }

  // Ensure resulting event keeps promoCode and promoDiscount paired
  const nextPromoCode =
    input.promoCode === null
      ? undefined
      : (input.promoCode ?? existingEvent.promoCode);
  const nextPromoDiscount =
    input.promoDiscount === null
      ? undefined
      : (updateData.promoDiscount ?? existingEvent.promoDiscount);

  if (Boolean(nextPromoCode) !== Boolean(nextPromoDiscount)) {
    throw new AppError(
      400,
      "Both promo code and promo discount must be set together"
    );
  }

  // Disallow discounts and promo codes on free events
  const nextTicketPrice = updateData.ticketPrice ?? existingEvent.ticketPrice;
  const nextDiscountPercent =
    input.discountPercent === null
      ? undefined
      : (updateData.discountPercent ?? existingEvent.discountPercent);

  if (nextTicketPrice === 0) {
    if (nextDiscountPercent !== undefined && nextDiscountPercent > 0) {
      throw new AppError(
        400,
        "Discounts cannot be applied to free events"
      );
    }

    if (nextPromoCode || nextPromoDiscount !== undefined) {
      throw new AppError(
        400,
        "Promo codes cannot be applied to free events"
      );
    }
  }

  // Ensure resulting event keeps venueLat and venueLng paired
  const nextLat =
    input.venueLat === null
      ? undefined
      : (updateData.venueLat ?? existingEvent.venueLat);
  const nextLng =
    input.venueLng === null
      ? undefined
      : (updateData.venueLng ?? existingEvent.venueLng);

  if ((nextLat !== undefined) !== (nextLng !== undefined)) {
    throw new AppError(
      400,
      "Both latitude and longitude must be set together"
    );
  }

  const updateQuery: {
    $set?: typeof updateData;
    $unset?: typeof unsetData;
  } = {};

  if (Object.keys(updateData).length > 0) {
    updateQuery.$set = updateData;
  }

  if (Object.keys(unsetData).length > 0) {
    updateQuery.$unset = unsetData;
  }

  // Step 5: Update the event
  const updatedEvent = await Event.findByIdAndUpdate(
    eventId,
    updateQuery,
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!updatedEvent) {
    throw new AppError(
      404,
      "Event not found"
    );
  }

  // Re-sync embedding when searchable fields change
  const shouldResyncEmbedding =
    input.name !== undefined ||
    input.venue !== undefined ||
    input.category !== undefined ||
    input.description !== undefined ||
    input.eventDate !== undefined ||
    input.ticketPrice !== undefined;

  if (shouldResyncEmbedding) {
    void syncEventEmbedding(updatedEvent);
  }

  // Step 6: Return formatted event
  return formatEvent(updatedEvent);
};



export const deleteEvent = async (
  eventId: string
) => {
  // Validate event ID
  if (!mongoose.isObjectIdOrHexString(eventId)) {
    throw new AppError(
      400,
      "Invalid event ID"
    );
  }

  // Start MongoDB session
  const session = await mongoose.startSession();

  try {
    const result = await session.withTransaction(
      async () => {
        // Acquire transactional write on event
        const event = await Event.findOneAndUpdate(
          {
            _id: eventId,
          },
          {
            $inc: {
              bookingVersion: 1,
            },
          },
          {
            returnDocument: "after",
            session,
          }
        );

        // Check whether event exists
        if (!event) {
          throw new AppError(
            404,
            "Event not found"
          );
        }

        // Check existing booking history
        const existingBooking = await Booking
          .exists({
            eventId,
          })
          .session(session);

        // Prevent deletion if bookings exist
        if (existingBooking) {
          throw new AppError(
            409,
            "Cannot delete an event with existing booking records"
          );
        }

        // Delete event within transaction
        const deletedEvent =
          await Event.findByIdAndDelete(
            eventId,
            {
              session,
            }
          );

        if (!deletedEvent) {
          throw new AppError(
            404,
            "Event not found"
          );
        }

        return {
          id: deletedEvent._id.toString(),
          eventCode: deletedEvent.eventCode,
          name: deletedEvent.name,
        };
      }
    );

    if (!result) {
      throw new Error(
        "Event deletion transaction failed"
      );
    }

    return result;

  } finally {
    await session.endSession();
  }
};





export const searchEvents = async (
  input: SearchEventInput
) => {
  const {
    name,
    venue,
    category,
    startDate,
    endDate,
    minPrice,
    maxPrice,
  } = input;

  const now = new Date();
  const soldOutCutoff = new Date(now.getTime() - SOLD_OUT_RETENTION_MS);

  // Step 1: Always exclude past events
  const dateFilter: {
    $gt: Date;
    $gte?: Date;
    $lte?: Date;
  } = {
    $gt: now,
  };

  // Step 2: Apply starting date
  if (startDate !== undefined) {
    dateFilter.$gte = startDate;
  }

  // Step 3: Apply ending date
  if (endDate !== undefined) {
    dateFilter.$lte = endDate;
  }

  // Step 4: Initialize MongoDB filter
  const filter: {
    eventDate: typeof dateFilter;

    name?: {
      $regex: string;
      $options: string;
    };

    venue?: {
      $regex: string;
      $options: string;
    };

    category?: {
      $regex: string;
      $options: string;
    };

    ticketPrice?: {
      $gte?: number;
      $lte?: number;
    };

    $or?: Array<Record<string, unknown>>;
  } = {
    eventDate: dateFilter,
    $or: [
      { seatsAvailable: { $gt: 0 } },
      { soldOutAt: { $exists: false } },
      { soldOutAt: null },
      { soldOutAt: { $gt: soldOutCutoff } },
    ],
  };

  // Step 5: Filter by event name
  if (name !== undefined) {
    filter.name = {
      $regex: escapeRegex(name),
      $options: "i",
    };
  }

  // Step 6: Filter by venue
  if (venue !== undefined) {
    filter.venue = {
      $regex: escapeRegex(venue),
      $options: "i",
    };
  }

  // Step 7: Filter by category
  if (category !== undefined) {
    filter.category = {
      $regex: `^${escapeRegex(category)}$`,
      $options: "i",
    };
  }

  // Step 8: Filter by ticket price
  if (
    minPrice !== undefined ||
    maxPrice !== undefined
  ) {
    filter.ticketPrice = {};

    if (minPrice !== undefined) {
      filter.ticketPrice.$gte =
        rupeesToPaise(minPrice);
    }

    if (maxPrice !== undefined) {
      filter.ticketPrice.$lte =
        rupeesToPaise(maxPrice);
    }
  }

  // Step 9: Execute MongoDB query
  const events = await Event.find(filter)
    .sort({
      eventDate: 1,
      _id: 1,
    });

  // Step 10: Format response
  return events.map(formatEvent);
};





export const addSeats = async (
  eventId: string,
  input: AddSeatsInput
) => {
  // Step 1: Validate event ID
  if (!mongoose.isObjectIdOrHexString(eventId)) {
    throw new AppError(
      400,
      "Invalid event ID"
    );
  }

  const { seats } = input;

  // Step 2: Validate seat quantity
  if (
    !Number.isSafeInteger(seats) ||
    seats < 1
  ) {
    throw new AppError(
      400,
      "Seat quantity must be a positive whole number"
    );
  }

  // Step 3: Calculate maximum allowed current seats
  const maximumCurrentSeats =
    Number.MAX_SAFE_INTEGER - seats;

  // Step 4: Atomically increase available seats
  const updatedEvent =
    await Event.findOneAndUpdate(
      {
        _id: eventId,

        seatsAvailable: {
          $lte: maximumCurrentSeats,
        },
      },
      {
        $inc: {
          seatsAvailable: seats,
        },
        $unset: {
          soldOutAt: "",
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

  // Step 5: Handle unsuccessful update
  if (!updatedEvent) {
    const eventExists = await Event.exists({
      _id: eventId,
    });

    if (!eventExists) {
      throw new AppError(
        404,
        "Event not found"
      );
    }

    throw new AppError(
      409,
      "Adding seats would exceed the supported seat limit"
    );
  }

  // Step 6: Return formatted event
  return formatEvent(updatedEvent);
};
