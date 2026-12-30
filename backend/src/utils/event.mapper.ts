import type { HydratedDocument } from "mongoose";

import type { IEvent } from "../models/Event";
import { paiseToRupees } from "./money";

type FormattableEvent =
  | HydratedDocument<IEvent>
  | (IEvent & {
      _id: { toString(): string };
    });

export const formatEvent = (
  event: FormattableEvent,
  relevanceScore?: number
) => {
  return {
    id: event._id.toString(),
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    venueLat: event.venueLat,
    venueLng: event.venueLng,
    venueMapUrl: event.venueMapUrl,
    category: event.category,
    description: event.description,
    eventDate: event.eventDate,
    ticketPrice: paiseToRupees(event.ticketPrice),
    seatsAvailable: event.seatsAvailable,
    soldOutAt: event.soldOutAt,
    discountPercent: event.discountPercent,
    promoCode: event.promoCode,
    promoDiscount:
      event.promoDiscount !== undefined
        ? paiseToRupees(event.promoDiscount)
        : undefined,
    ...(relevanceScore !== undefined ? { relevanceScore } : {}),
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
};
