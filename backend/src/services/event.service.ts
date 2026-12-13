import Event from "../models/Event";
import mongoose from "mongoose";

import type {
  CreateEventInput,
  UpdateEventInput,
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
    category: string;
    eventDate: Date;
    ticketPrice: number;
  }> = {};

  if (input.eventCode !== undefined) {
    updateData.eventCode = input.eventCode;
  }

  if (input.name !== undefined) {
    updateData.name = input.name;
  }

  if (input.venue !== undefined) {
    updateData.venue = input.venue;
  }

  if (input.category !== undefined) {
    updateData.category = input.category;
  }

  if (input.eventDate !== undefined) {
    updateData.eventDate = new Date(input.eventDate);
  }

  if (input.ticketPrice !== undefined) {
    updateData.ticketPrice = rupeesToPaise(
      input.ticketPrice
    );
  }

  // Step 5: Update the event
  const updatedEvent = await Event.findByIdAndUpdate(
    eventId,
    {
      $set: updateData,
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!updatedEvent) {
    throw new AppError(
      404,
      "Event not found"
    );
  }

  // Step 6: Return formatted event
  return formatEvent(updatedEvent);
};



export const deleteEvent = async (
  eventId: string
) => {
  // Step 1: Validate event ID
  if (!mongoose.isObjectIdOrHexString(eventId)) {
    throw new AppError(
      400,
      "Invalid event ID"
    );
  }

  // Step 2: Find and delete event
  const deletedEvent = await Event.findByIdAndDelete(
    eventId
  );

  // Step 3: Check whether event existed
  if (!deletedEvent) {
    throw new AppError(
      404,
      "Event not found"
    );
  }

  // Step 4: Return deleted event information
  return {
    id: deletedEvent._id.toString(),
    eventCode: deletedEvent.eventCode,
    name: deletedEvent.name,
  };
};