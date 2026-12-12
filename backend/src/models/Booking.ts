
import mongoose, { Schema, Document } from "mongoose";

export interface IBooking extends Document {
  userId: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: "CONFIRMED" | "CANCELLED";
  cancelledAt?: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    tickets: {
      type: Number,
      required: true,
      min: [1, "At least one ticket must be booked."],
      validate: {
        validator: Number.isInteger,
        message: "Tickets must be an integer.",
      },
    },
    totalPrice: {
      type: Number,
      required: true,
      min: [0, "Total price cannot be negative."],
    },
    bookedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ["CONFIRMED", "CANCELLED"],
      default: "CONFIRMED",
      required: true,
    },
    cancelledAt: {
      type: Date,
    },
  },
  {
    versionKey: false,
  }
);

const Booking = mongoose.model<IBooking>("Booking", bookingSchema);

export default Booking;
