import type {
  HydratedDocument,
} from "mongoose";

import type {
  IBooking,
} from "../models/Booking";

import { paiseToRupees } from "./money";

export const formatBooking = (
  booking: HydratedDocument<IBooking>
) => {
  return {
    id: booking._id.toString(),

    userId: booking.userId.toString(),

    eventId: booking.eventId.toString(),

    tickets: booking.tickets,

    totalPrice: paiseToRupees(
      booking.totalPrice
    ),

    promoCode: booking.promoCode,

    discountAmount:
      booking.discountAmount !== undefined
        ? paiseToRupees(booking.discountAmount)
        : undefined,

    bookedAt: booking.bookedAt,

    status: booking.status,

    cancelledAt: booking.cancelledAt,

    createdAt: booking.createdAt,

    updatedAt: booking.updatedAt,
  };
};
