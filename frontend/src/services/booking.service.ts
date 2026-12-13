import api from "./api";

import type {
  ApiResponse,
} from "../../types/api.types";

import type {
  Booking,
  BookingWithEvent,
  BookTicketsResponse,
} from "../../types/booking.types";

export const bookTickets = async (
  eventId: string,
  tickets: number
): Promise<BookTicketsResponse> => {

  const response = await api.post<
    ApiResponse<BookTicketsResponse>
  >(`/events/${eventId}/book`, {
    tickets,
  });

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
): Promise<Booking> => {

  const response = await api.post<
    ApiResponse<Booking>
  >(`/bookings/${bookingId}/cancel`);

  return response.data.data;
};