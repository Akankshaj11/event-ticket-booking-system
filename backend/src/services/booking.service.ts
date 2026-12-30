import mongoose from "mongoose";

import Event from "../models/Event";
import Booking from "../models/Booking";

import { AppError } from "../utils/AppError";
import { formatBooking } from "../utils/booking.mapper";
import { formatEvent } from "../utils/event.mapper";
import { applyPromoCode } from "../utils/promo";

import type {
  BookTicketsInput,
} from "../validators/booking.validator";

export const bookTickets = async (
  userId: string,
  eventId: string,
  input: BookTicketsInput
) => {
  const { tickets, promoCode } = input;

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
        if (event && event.seatsAvailable === 0) {
          await Event.updateOne(
            { _id: eventId, seatsAvailable: 0 },
            { $set: { soldOutAt: now } },
            { session }
          );
        }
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
        const subtotalPrice = event.ticketPrice * tickets;
        const eventDiscountPaise =
          event.discountPercent && event.discountPercent > 0
            ? Math.floor(
                (subtotalPrice * Math.round(event.discountPercent * 100)) /
                  10000
              )
            : 0;
        const subtotalAfterEventDiscount = Math.max(
          0,
          subtotalPrice - eventDiscountPaise
        );
        let appliedPromoCode: string | undefined;
        let promoDiscountPaise = 0;


        if (!Number.isSafeInteger(subtotalPrice)) {
          throw new AppError(
            400,
            "Total booking price is too large"
          );
        }

        if (promoCode) {
          if (subtotalAfterEventDiscount === 0) {
            throw new AppError(
              400,
              "Promo codes cannot be applied to free events"
            );
          }

          if (
            event.promoCode &&
            promoCode === event.promoCode.trim().toUpperCase() &&
            event.promoDiscount !== undefined &&
            event.promoDiscount > 0
          ) {
            appliedPromoCode = event.promoCode;
            promoDiscountPaise = Math.min(
              event.promoDiscount,
              subtotalAfterEventDiscount
            );
          } else {
            const promoResult = applyPromoCode(
              subtotalAfterEventDiscount,
              promoCode
            );

            if (!promoResult) {
              throw new AppError(
                400,
                "Invalid promo code"
              );
            }

            appliedPromoCode = promoResult.code;
            promoDiscountPaise = promoResult.discountPaise;
          }
        }

        const totalDiscountPaise = eventDiscountPaise + promoDiscountPaise;
        const discountAmount: number | undefined =
          totalDiscountPaise > 0 ? totalDiscountPaise : undefined;
        const totalPrice = subtotalAfterEventDiscount - promoDiscountPaise;

        // Step 9: Create booking in same transaction
        const bookings = await Booking.create(
          [
            {
              userId,
              eventId,
              tickets,
              totalPrice,
              promoCode: appliedPromoCode,
              discountAmount,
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





export const cancelBooking = async (
  userId: string,
  bookingId: string
) => {
  // Step 1: Validate booking ID
  if (!mongoose.isObjectIdOrHexString(bookingId)) {
    throw new AppError(
      400,
      "Invalid booking ID"
    );
  }

  // Step 2: Validate authenticated user ID
  if (!mongoose.isObjectIdOrHexString(userId)) {
    throw new AppError(
      401,
      "Invalid authenticated user"
    );
  }

  // Step 3: Start MongoDB session
  const session = await mongoose.startSession();

  try {
    // Step 4: Start transaction
    const result = await session.withTransaction(
      async () => {
        const now = new Date();

        // Step 5: Retrieve booking
        const booking = await Booking
          .findById(bookingId)
          .session(session);

        if (!booking) {
          throw new AppError(
            404,
            "Booking not found"
          );
        }

        // Step 6: Verify booking ownership
        if (booking.userId.toString() !== userId) {
          throw new AppError(
            403,
            "You can only cancel your own bookings"
          );
        }

        // Step 7: Verify booking status
        if (booking.status !== "CONFIRMED") {
          throw new AppError(
            409,
            "Booking has already been cancelled"
          );
        }

        // Step 8: Retrieve associated event
        const event = await Event
          .findById(booking.eventId)
          .session(session);

        if (!event) {
          throw new AppError(
            409,
            "Associated event no longer exists"
          );
        }

        // Step 9: Verify event has not started
        if (event.eventDate <= now) {
          throw new AppError(
            409,
            "Cannot cancel a booking after the event has started"
          );
        }

        // Prevent unsafe seat count
        if (
          !Number.isSafeInteger(
            event.seatsAvailable + booking.tickets
          )
        ) {
          throw new AppError(
            409,
            "Seat restoration would exceed the supported limit"
          );
        }

        // Step 10: Atomically update booking status
        const cancelledBooking =
          await Booking.findOneAndUpdate(
            {
              _id: bookingId,
              userId,
              status: "CONFIRMED",
            },
            {
              $set: {
                status: "CANCELLED",
                cancelledAt: now,
              },
            },
            {
              returnDocument: "after",
              session,
              runValidators: true,
            }
          );

        if (!cancelledBooking) {
          throw new AppError(
            409,
            "Booking is no longer eligible for cancellation"
          );
        }

        // Step 11: Restore available seats
        const updatedEvent =
          await Event.findOneAndUpdate(
            {
              _id: booking.eventId,

              eventDate: {
                $gt: new Date(),
              },

              seatsAvailable: {
                $lte:
                  Number.MAX_SAFE_INTEGER -
                  booking.tickets,
              },
            },
            {
              $inc: {
                seatsAvailable: booking.tickets,
              },
              $unset: {
                soldOutAt: "",
              },
            },
            {
              returnDocument: "after",
              session,
              runValidators: true,
            }
          );

        if (!updatedEvent) {
          throw new AppError(
            409,
            "Unable to restore seats for this event"
          );
        }

        // Step 12: Return cancellation response
        return {
          ...formatBooking(cancelledBooking),

          remainingSeats:
            updatedEvent.seatsAvailable,

          canCancel: false,
        };
      }
    );

    if (!result) {
      throw new Error(
        "Booking cancellation transaction failed"
      );
    }

    return result;

  } finally {
    // Step 13: Close MongoDB session
    await session.endSession();
  }
};