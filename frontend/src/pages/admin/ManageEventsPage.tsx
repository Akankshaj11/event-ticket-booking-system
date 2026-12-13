import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PlusCircle, RefreshCw, Search } from "lucide-react";
import toast from "react-hot-toast";

import AddSeatsModal from "../../components/admin/AddSeatsModal";
import DeleteEventModal from "../../components/admin/DeleteEventModal";
import EventTable from "../../components/admin/EventTable";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useEvents } from "../../hooks/useEvents";
import { addSeats, deleteEvent } from "../../services/event.service";
import type { Event } from "../../types/event.types";
import { getErrorMessage } from "../../utils/getErrorMessage";

export default function ManageEventsPage() {
  const navigate = useNavigate();
  const {
    events,
    isLoading,
    error,
    fetchEvents,
    upsertEvent,
    removeEvent,
  } = useEvents();

  const [query, setQuery] = useState("");
  const [eventForSeats, setEventForSeats] = useState<Event | null>(null);
  const [seatsError, setSeatsError] = useState<string | null>(null);
  const [isAddingSeats, setIsAddingSeats] = useState(false);

  const [eventToDelete, setEventToDelete] = useState<Event | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  const filteredEvents = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return events;

    return events.filter(
      (ev) =>
        ev.name.toLowerCase().includes(trimmed) ||
        ev.eventCode.toLowerCase().includes(trimmed) ||
        ev.venue.toLowerCase().includes(trimmed) ||
        ev.category.toLowerCase().includes(trimmed)
    );
  }, [events, query]);

  const handleAddSeats = async (eventId: string, seats: number) => {
    setSeatsError(null);
    setIsAddingSeats(true);

    try {
      const updated = await addSeats(eventId, seats);
      upsertEvent(updated);
      toast.success(`Added ${seats} ${seats === 1 ? "seat" : "seats"} to ${updated.name}`);
      setEventForSeats(null);
    } catch (err) {
      setSeatsError(getErrorMessage(err));
    } finally {
      setIsAddingSeats(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    setDeleteError(null);
    setIsDeleting(true);

    try {
      const deleted = await deleteEvent(eventId);
      removeEvent(eventId);
      toast.success(`Deleted "${deleted.name}"`);
      setEventToDelete(null);
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-heading">
            Manage Events
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Create, edit, allocate seats, and manage all upcoming events.
          </p>
        </div>

        <Link
          to="/admin/events/new"
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-dark"
        >
          <PlusCircle size={17} aria-hidden="true" />
          Create Event
        </Link>
      </div>

      {/* Quick Filter */}
      {!isLoading && !error && events.length > 0 && (
        <div className="relative max-w-md">
          <Search
            size={17}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Filter events"
            placeholder="Filter by name, code, venue, or category..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-border bg-white py-2.5 pr-4 pl-10 text-sm text-heading outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10 dark:bg-[#17122b] dark:placeholder:text-slate-500"
          />
        </div>
      )}

      {isLoading ? (
        <LoadingSpinner message="Loading events..." />
      ) : error ? (
        <div className="space-y-4">
          <ErrorMessage message={error} />
          <Button variant="secondary" onClick={() => void fetchEvents()}>
            <RefreshCw size={16} aria-hidden="true" />
            Try Again
          </Button>
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          title="No upcoming events"
          description="Get started by creating your first event."
        />
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          title="No matching events"
          description="Try a different search term to locate an event."
        />
      ) : (
        <EventTable
          events={filteredEvents}
          onEdit={(ev) => navigate(`/admin/events/${ev.id}/edit`)}
          onAddSeats={(ev) => {
            setSeatsError(null);
            setEventForSeats(ev);
          }}
          onDelete={(ev) => {
            setDeleteError(null);
            setEventToDelete(ev);
          }}
        />
      )}

      <AddSeatsModal
        key={eventForSeats?.id ?? "closed"}
        event={eventForSeats}
        isSubmitting={isAddingSeats}
        error={seatsError}
        onConfirm={handleAddSeats}
        onClose={() => {
          if (!isAddingSeats) {
            setSeatsError(null);
            setEventForSeats(null);
          }
        }}
      />

      <DeleteEventModal
        event={eventToDelete}
        isSubmitting={isDeleting}
        error={deleteError}
        onConfirm={handleDeleteEvent}
        onClose={() => {
          if (!isDeleting) {
            setDeleteError(null);
            setEventToDelete(null);
          }
        }}
      />
    </div>
  );
}
