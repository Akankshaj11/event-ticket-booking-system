import mongoose, { Schema } from "mongoose";

export type BookingStatus =
  | "CONFIRMED"
  | "CANCELLED";

export interface IBooking {
  userId: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  cancelledAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      immutable: true,
    },

    tickets: {
      type: Number,
      required: true,
      min: 1,
      immutable: true,
      validate: {
        validator: Number.isSafeInteger,
        message: "Tickets must be a positive whole number",
      },
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
      validate: {
        validator: Number.isSafeInteger,
        message: "Total price must be stored in integer paise",
      },
    },

    bookedAt: {
      type: Date,
      required: true,
      default: Date.now,
      immutable: true,
    },

    status: {
      type: String,
      enum: ["CONFIRMED", "CANCELLED"],
      default: "CONFIRMED",
      required: true,
    },

    cancelledAt: {
      type: Date,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

// Database indexes
bookingSchema.index({
  userId: 1,
  bookedAt: -1,
});

bookingSchema.index({
  eventId: 1,
});

bookingSchema.index({
  status: 1,
});

const Booking = mongoose.model<IBooking>(
  "Booking",
  bookingSchema
);

export default Booking;