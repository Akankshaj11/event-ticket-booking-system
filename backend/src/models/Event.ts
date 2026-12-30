import mongoose, { Schema } from "mongoose";

export interface IEvent {
  eventCode: string;
  name: string;
  venue: string;
  venueLat?: number;
  venueLng?: number;
  venueMapUrl?: string;
  category: string;
  description?: string;
  eventDate: Date;
  ticketPrice: number;
  seatsAvailable: number;
  soldOutAt?: Date;
  discountPercent?: number;
  promoCode?: string;
  promoDiscount?: number;
  bookingVersion?: number;
  embedding?: number[];
  embeddingUpdatedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    eventCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 50,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    venue: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    venueLat: {
      type: Number,
      min: -90,
      max: 90,
      default: undefined,
    },

    venueLng: {
      type: Number,
      min: -180,
      max: 180,
      default: undefined,
    },

    venueMapUrl: {
      type: String,
      trim: true,
      maxlength: 500,
      default: undefined,
    },

    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: undefined,
    },

    eventDate: {
      type: Date,
      required: true,
    },

    ticketPrice: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Ticket price must be stored as integer paise",
      },
    },

    seatsAvailable: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Available seats must be a whole number",
      },
      bookingVersion: {
  type: Number,
  default: 0,
  select: false,
},
    },

    soldOutAt: {
      type: Date,
      default: undefined,
    },

    discountPercent: {
      type: Number,
      min: 0,
      max: 100,
      default: undefined,
    },

    promoCode: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 30,
      default: undefined,
    },

    promoDiscount: {
      type: Number,
      min: 0,
      default: undefined,
      validate: {
        validator: (value: number | undefined) =>
          value === undefined || Number.isSafeInteger(value),
        message: "Promo discount must be stored as integer paise",
      },
    },

    embedding: {
      type: [Number],
      default: undefined,
      select: false,
    },

    embeddingUpdatedAt: {
      type: Date,
      default: undefined,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for upcoming event queries and filtering
eventSchema.index({ eventDate: 1 });
eventSchema.index({ category: 1 });
eventSchema.index({ ticketPrice: 1 });

const Event = mongoose.model<IEvent>("Event", eventSchema);

export default Event;
