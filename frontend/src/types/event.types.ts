export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  venueLat?: number;
  venueLng?: number;
  venueMapUrl?: string;
  category: string;
  description?: string;
  eventDate: string;
  ticketPrice: number;
  seatsAvailable: number;
  soldOutAt?: string;
  discountPercent?: number;
  promoCode?: string;
  promoDiscount?: number;
  relevanceScore?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  venueLat?: number;
  venueLng?: number;
  venueMapUrl?: string;
  category: string;
  description?: string;
  eventDate: string;
  ticketPrice: number;
  seatsAvailable: number;
  discountPercent?: number;
  promoCode?: string;
  promoDiscount?: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  venueLat?: number | null;
  venueLng?: number | null;
  venueMapUrl?: string | null;
  category?: string;
  description?: string | null;
  eventDate?: string;
  ticketPrice?: number;
  discountPercent?: number | null;
  promoCode?: string | null;
  promoDiscount?: number | null;
}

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

export type DiscoverySearchMode =
  | "atlas_vector"
  | "vector_fallback"
  | "keyword_fallback";

export interface DiscoveryExtractedFilters {
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  isFreeOnly?: boolean;
}

export interface DiscoverEventsResponse {
  query: string;
  searchMode: DiscoverySearchMode;
  aiSummary: string;
  extractedFilters: DiscoveryExtractedFilters;
  events: Event[];
}
