import type { Event } from "./event.types";

export type BookingStatus =
  | "CONFIRMED"
  | "CANCELLED";

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  promoCode?: string;
  discountAmount?: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BookingWithEvent extends Booking {
  event: Event | null;
  canCancel?: boolean;
}

export interface BookTicketsInput {
  tickets: number;
  promoCode?: string;
}

export interface BookTicketsResponse extends Booking {
  remainingSeats: number;
}

export interface CancelBookingResponse extends Booking {
  remainingSeats?: number;
  canCancel?: boolean;
}
