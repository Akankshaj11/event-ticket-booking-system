export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventDate: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventDate: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventInput = Partial<
  Omit<CreateEventInput, "seatsAvailable">
>;

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface AddSeatsInput {
  seats: number;
}

export interface DeletedEvent {
  id: string;
  eventCode: string;
  name: string;
}