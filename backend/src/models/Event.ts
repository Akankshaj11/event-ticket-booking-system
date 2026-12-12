
import mongoose, { Schema, Document } from "mongoose";

export interface IEvent extends Document {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventDate: Date;
  ticketPrice: number;
  seatsAvailable: number;
  description?: string;
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    eventCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    venue: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    eventDate: {
      type: Date,
      required: true,
      validate: {
        validator: (value: Date) => !isNaN(value.getTime()),
        message: "Please provide a valid event date.",
      },
    },
    ticketPrice: {
      type: Number,
      required: true,
      min: [0, "Ticket price cannot be negative."],
    },
    seatsAvailable: {
      type: Number,
      required: true,
      min: [0, "Available seats cannot be negative."],
      validate: {
        validator: Number.isInteger,
        message: "Available seats must be an integer.",
      },
    },
    description: {
      type: String,
      trim: true,
    },
    imageUrl: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const Event = mongoose.model<IEvent>("Event", eventSchema);

export default Event;
