import { useCallback, useState } from "react";

import {
  getUpcomingEvents,
  searchEvents,
} from "../services/event.service";
import type { Event, EventFilters } from "../types/event.types";
import { getErrorMessage } from "../utils/getErrorMessage";

const cleanFilters = (filters: EventFilters): EventFilters => {
  const cleaned: EventFilters = {};

  if (filters.name?.trim()) cleaned.name = filters.name.trim();
  if (filters.venue?.trim()) cleaned.venue = filters.venue.trim();
  if (filters.category?.trim()) cleaned.category = filters.category.trim();
  if (filters.startDate) cleaned.startDate = filters.startDate;
  if (filters.endDate) cleaned.endDate = filters.endDate;

  if (filters.minPrice !== undefined && !Number.isNaN(filters.minPrice)) {
    cleaned.minPrice = filters.minPrice;
  }

  if (filters.maxPrice !== undefined && !Number.isNaN(filters.maxPrice)) {
    cleaned.maxPrice = filters.maxPrice;
  }

  return cleaned;
};

export const useEvents = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilters, setActiveFilters] = useState<EventFilters>({});

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await getUpcomingEvents();
      setEvents(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const search = useCallback(async (filters: EventFilters) => {
    const cleaned = cleanFilters(filters);
    setActiveFilters(cleaned);
    setIsLoading(true);
    setError(null);

    try {
      const hasAnyFilter = Object.keys(cleaned).length > 0;
      const data = hasAnyFilter
        ? await searchEvents(cleaned)
        : await getUpcomingEvents();
      setEvents(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const resetSearch = useCallback(async () => {
    setActiveFilters({});
    await fetchEvents();
  }, [fetchEvents]);

  const updateEventSeats = useCallback(
    (eventId: string, remainingSeats: number) => {
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId ? { ...ev, seatsAvailable: remainingSeats } : ev
        )
      );
    },
    []
  );

  const upsertEvent = useCallback((updated: Event) => {
    setEvents((prev) => {
      const exists = prev.some((ev) => ev.id === updated.id);
      if (exists) {
        return prev.map((ev) => (ev.id === updated.id ? updated : ev));
      }
      return [updated, ...prev];
    });
  }, []);

  const removeEvent = useCallback((eventId: string) => {
    setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
  }, []);

  return {
    events,
    isLoading,
    error,
    activeFilters,
    fetchEvents,
    search,
    resetSearch,
    updateEventSeats,
    upsertEvent,
    removeEvent,
  };
};
