import api from "./api";

import type {
  ApiResponse,
} from "../types/api.types";

import type {
  Event,
  CreateEventInput,
  UpdateEventInput,
  EventFilters,
  DeletedEvent,
  DiscoverEventsResponse,
} from "../types/event.types";

export const getUpcomingEvents =
  async (): Promise<Event[]> => {

    const response = await api.get<
      ApiResponse<Event[]>
    >("/events");

    return response.data.data;
  };

export const searchEvents = async (
  filters: EventFilters
): Promise<Event[]> => {

  const response = await api.get<
    ApiResponse<Event[]>
  >("/events/search", {
    params: filters,
  });

  return response.data.data;
};

export const createEvent = async (
  input: CreateEventInput
): Promise<Event> => {

  const response = await api.post<
    ApiResponse<Event>
  >("/events", input);

  return response.data.data;
};

export const updateEvent = async (
  eventId: string,
  input: UpdateEventInput
): Promise<Event> => {

  const response = await api.put<
    ApiResponse<Event>
  >(`/events/${eventId}`, input);

  return response.data.data;
};

export const deleteEvent = async (
  eventId: string
): Promise<DeletedEvent> => {

  const response = await api.delete<
    ApiResponse<DeletedEvent>
  >(`/events/${eventId}`);

  return response.data.data;
};

export const addSeats = async (
  eventId: string,
  seats: number
): Promise<Event> => {

  const response = await api.post<
    ApiResponse<Event>
  >(`/events/${eventId}/add-seats`, {
    seats,
  });

  return response.data.data;
};

export const discoverEvents = async (
  query: string,
  limit?: number
): Promise<DiscoverEventsResponse> => {
  const response = await api.post<ApiResponse<DiscoverEventsResponse>>(
    "/events/discover",
    {
      query,
      ...(limit !== undefined ? { limit } : {}),
    }
  );

  return response.data.data;
};