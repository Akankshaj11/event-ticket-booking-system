import mongoose from "mongoose";

import Event from "../models/Event";
import Booking from "../models/Booking";

import { AppError } from "../utils/AppError";
import { formatBooking } from "../utils/booking.mapper";
import { formatEvent } from "../utils/event.mapper";

import type {
  BookTicketsInput,
} from "../validators/booking.validator";

export const bookTickets = async (
  userId: string,
  eventId: string,
  input: BookTicketsInput
) => {
  const { tickets } = input;

  // Step 1: Validate event ID
  if (!mongoose.isObjectIdOrHexString(eventId)) {
    throw new AppError(
      400,
      "Invalid event ID"
    );
  }

  // Step 2: Validate authenticated user ID
  if (!mongoose.isObjectIdOrHexString(userId)) {
    throw new AppError(
      401,
      "Invalid authenticated user"
    );
  }

  // Step 3: Validate ticket quantity
  if (
    !Number.isSafeInteger(tickets) ||
    tickets < 1
  ) {
    throw new AppError(
      400,
      "Invalid ticket quantity"
    );
  }

  // Step 4: Start MongoDB session
  const session = await mongoose.startSession();

  try {
    // Step 5: Execute transaction
    const result = await session.withTransaction(
      async () => {
        const now = new Date();

        // Step 6: Atomically reserve seats
        const event = await Event.findOneAndUpdate(
          {
            _id: eventId,

            eventDate: {
              $gt: now,
            },

            seatsAvailable: {
              $gte: tickets,
            },
          },
          {
            $inc: {
              seatsAvailable: -tickets,
            },
          },
          {
            returnDocument: "after",
            session,
            runValidators: true,
          }
        );

        // Step 7: Determine why reservation failed
        if (!event) {
          const existingEvent = await Event
            .findById(eventId)
            .session(session);

          if (!existingEvent) {
            throw new AppError(
              404,
              "Event not found"
            );
          }

          if (existingEvent.eventDate <= now) {
            throw new AppError(
              409,
              "Cannot book tickets for an event that has already started"
            );
          }

          throw new AppError(
            409,
            "Insufficient available seats"
          );
        }

        // Step 8: Calculate total price in paise
        const totalPrice =
          event.ticketPrice * tickets;

        if (!Number.isSafeInteger(totalPrice)) {
          throw new AppError(
            400,
            "Total booking price is too large"
          );
        }

        // Step 9: Create booking in same transaction
        const bookings = await Booking.create(
          [
            {
              userId,
              eventId,
              tickets,
              totalPrice,
              bookedAt: now,
              status: "CONFIRMED",
            },
          ],
          {
            session,
          }
        );

        const booking = bookings[0];

        if (!booking) {
          throw new Error(
            "Booking creation failed"
          );
        }

        // Step 10: Return formatted booking
        return {
          ...formatBooking(booking),
          remainingSeats: event.seatsAvailable,
        };
      }
    );

    if (!result) {
      throw new Error(
        "Booking transaction did not return a result"
      );
    }

    return result;

  } finally {
    // Step 11: Close MongoDB session
    await session.endSession();
  }
};




export const getMyBookings = async (
  userId: string
) => {
  // Step 1: Validate authenticated user ID
  if (!mongoose.isObjectIdOrHexString(userId)) {
    throw new AppError(
      401,
      "Invalid authenticated user"
    );
  }

  // Step 2: Retrieve only the user's bookings
  const bookings = await Booking.find({
    userId,
  }).sort({
    bookedAt: -1,
    _id: -1,
  });

  // Step 3: Return empty array when no bookings exist
  if (bookings.length === 0) {
    return [];
  }

  // Step 4: Extract unique event IDs
  const eventIds = [
    ...new Set(
      bookings.map(
        (booking) => booking.eventId.toString()
      )
    ),
  ];

  // Step 5: Retrieve associated events
  const events = await Event.find({
    _id: {
      $in: eventIds,
    },
  });

  // Step 6: Create event lookup map
  const eventMap = new Map(
    events.map((event) => [
      event._id.toString(),
      event,
    ])
  );

  const now = new Date();

  // Step 7: Format booking history
  return bookings.map((booking) => {
    const event = eventMap.get(
      booking.eventId.toString()
    );

    // Determine cancellation eligibility
    const canCancel =
      booking.status === "CONFIRMED" &&
      event !== undefined &&
      event.eventDate > now;

    return {
      ...formatBooking(booking),

      event: event
        ? formatEvent(event)
        : null,

      canCancel,
    };
  });
};