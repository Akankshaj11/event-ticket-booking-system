import type { HydratedDocument } from "mongoose";

import type { IEvent } from "../models/Event";
import { paiseToRupees } from "./money";

export const formatEvent = (
  event: HydratedDocument<IEvent>
) => {
  return {
    id: event._id.toString(),
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    eventDate: event.eventDate,
    ticketPrice: paiseToRupees(event.ticketPrice),
    seatsAvailable: event.seatsAvailable,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
};