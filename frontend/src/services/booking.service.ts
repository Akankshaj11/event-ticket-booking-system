import api from "./api";

import type {
  ApiResponse,
} from "../types/api.types";

import type {
  BookingWithEvent,
  BookTicketsResponse,
  CancelBookingResponse,
} from "../types/booking.types";

export const bookTickets = async (
  eventId: string,
  tickets: number,
  promoCode?: string
): Promise<BookTicketsResponse> => {
  const payload = promoCode
    ? { tickets, promoCode }
    : { tickets };

  const response = await api.post<
    ApiResponse<BookTicketsResponse>
  >(`/events/${eventId}/book`, payload);

  return response.data.data;
};

export const getMyBookings =
  async (): Promise<BookingWithEvent[]> => {

    const response = await api.get<
      ApiResponse<BookingWithEvent[]>
    >("/bookings/me");

    return response.data.data;
  };

export const cancelBooking = async (
  bookingId: string
): Promise<CancelBookingResponse> => {

  const response = await api.post<
    ApiResponse<CancelBookingResponse>
  >(`/bookings/${bookingId}/cancel`);

  return response.data.data;
};
