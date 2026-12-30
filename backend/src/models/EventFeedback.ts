import mongoose, { Schema } from "mongoose";

export type FeedbackSentiment = "LIKE" | "DISLIKE";

export interface IEventFeedback {
  userId: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  sentiment: FeedbackSentiment;
  createdAt?: Date;
  updatedAt?: Date;
}

const eventFeedbackSchema = new Schema<IEventFeedback>(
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
    sentiment: {
      type: String,
      enum: ["LIKE", "DISLIKE"],
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

eventFeedbackSchema.index({ userId: 1, eventId: 1 }, { unique: true });
eventFeedbackSchema.index({ eventId: 1, sentiment: 1 });

const EventFeedback = mongoose.model<IEventFeedback>(
  "EventFeedback",
  eventFeedbackSchema
);

export default EventFeedback;
