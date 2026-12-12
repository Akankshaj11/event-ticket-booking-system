import Event from "../models/Event";

import type {
  CreateEventInput,
} from "../validators/event.validator";

import { AppError } from "../utils/AppError";
import { rupeesToPaise } from "../utils/money";
import { formatEvent } from "../utils/event.mapper";

export const createEvent = async (
  input: CreateEventInput
) => {
  const {
    eventCode,
    name,
    venue,
    category,
    eventDate,
    ticketPrice,
    seatsAvailable,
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
    category,
    eventDate: new Date(eventDate),
    ticketPrice: rupeesToPaise(ticketPrice),
    seatsAvailable,
  });

  // Return formatted event
  return formatEvent(event);
};



export const getUpcomingEvents = async () => {
  const currentDate = new Date();

  const events = await Event.find({
    eventDate: {
      $gt: currentDate,
    },
  }).sort({
    eventDate: 1,
    _id: 1,
  });

  return events.map(formatEvent);
};