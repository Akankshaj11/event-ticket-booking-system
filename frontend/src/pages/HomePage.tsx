import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  MapPin,
  Search,
  SlidersHorizontal,
  Ticket,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  X,
  Plus,
  Minus,
  ArrowRight,
  Tag,
} from "lucide-react";
import toast from "react-hot-toast";

import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { useAuth } from "../hooks/useAuth";
import { useEvents } from "../hooks/useEvents";
import { bookTickets } from "../services/booking.service";
import type { Event, EventFilters } from "../types/event.types";
import { formatCurrency } from "../utils/formatCurrency";
import { formatDateTime, hasEventStarted } from "../utils/formatDate";
import { getErrorMessage } from "../utils/getErrorMessage";

const features = [
  {
    icon: Ticket,
    title: "Instant Seat Reservation",
    description:
      "Atomic seat locking guarantees real-time availability with zero overbooking.",
  },
  {
    icon: Search,
    title: "Smart Discovery & Filters",
    description:
      "Filter upcoming events by category, venue, date range, and ticket budget.",
  },
  {
    icon: ShieldCheck,
    title: "Flexible Cancellations",
    description:
      "Cancel eligible upcoming bookings effortlessly and release seats immediately.",
  },
];

function GuestLandingView() {
  return (
    <div className="bg-gradient-to-b from-primary-light/50 via-background to-background">
      <section className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 sm:py-24 lg:px-8">
        <div className="mx-auto mb-6 flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-white px-4 py-1.5 text-sm font-medium text-primary shadow-xs">
          <Sparkles size={15} aria-hidden="true" />
          Discover. Book. Experience.
        </div>

        <h1 className="mx-auto max-w-4xl text-4xl font-bold tracking-tight text-heading sm:text-5xl lg:text-6xl">
          Your next experience
          <span className="text-primary"> starts here.</span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
          Explore curated concerts, tech summits, workshops, and live shows.
          Reserve your seats in seconds and manage every booking in one place.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark"
          >
            Get Started
            <ArrowRight size={17} aria-hidden="true" />
          </Link>

          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-6 py-3.5 text-sm font-semibold text-heading transition-colors hover:bg-slate-50"
          >
            Sign In
          </Link>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-6 text-left sm:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-border bg-white p-6 shadow-xs transition-shadow hover:shadow-sm"
              >
                <div className="mb-4 inline-flex rounded-xl bg-primary-light p-3 text-primary">
                  <Icon size={22} aria-hidden="true" />
                </div>
                <h2 className="text-base font-semibold text-heading">
                  {feature.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

interface BookingModalProps {
  event: Event | null;
  onClose: () => void;
  onSuccess: (eventId: string, remainingSeats: number) => void;
}

function BookTicketsModal({ event, onClose, onSuccess }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  useEffect(() => {
    setTickets(1);
    setBookingError(null);
  }, [event]);

  useEffect(() => {
    if (!event) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [event, isSubmitting, onClose]);

  if (!event) {
    return null;
  }

  const maxSeats = Math.max(1, event.seatsAvailable);
  const totalAmount = tickets * event.ticketPrice;

  const handleConfirm = async () => {
    setBookingError(null);
    setIsSubmitting(true);

    try {
      const result = await bookTickets(event.id, tickets);
      onSuccess(event.id, result.remainingSeats);
      toast.success(
        `Booked ${tickets} ${tickets === 1 ? "ticket" : "tickets"} for ${event.name}!`
      );
      onClose();
    } catch (error) {
      setBookingError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-lg bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary">
              {event.category}
            </span>
            <h2
              id="booking-modal-title"
              className="mt-2 text-xl font-bold text-heading"
            >
              {event.name}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {event.venue} · {formatDateTime(event.eventDate)}
            </p>
          </div>

          <button
            type="button"
            aria-label="Close booking dialog"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-slate-100 hover:text-heading"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4 rounded-xl border border-border bg-slate-50/70 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted">Ticket Price</span>
            <span className="font-semibold text-heading">
              {event.ticketPrice === 0
                ? "Free"
                : formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted">Available Seats</span>
            <span className="font-semibold text-heading">
              {event.seatsAvailable}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3">
            <span className="text-sm font-medium text-heading">
              Select Tickets
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease tickets"
                disabled={tickets <= 1 || isSubmitting}
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white text-heading transition-colors hover:bg-slate-100 disabled:opacity-40"
              >
                <Minus size={16} aria-hidden="true" />
              </button>

              <span
                aria-label="Ticket quantity"
                className="min-w-8 text-center text-base font-bold text-heading"
              >
                {tickets}
              </span>

              <button
                type="button"
                aria-label="Increase tickets"
                disabled={tickets >= maxSeats || isSubmitting}
                onClick={() =>
                  setTickets((prev) => Math.min(maxSeats, prev + 1))
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white text-heading transition-colors hover:bg-slate-100 disabled:opacity-40"
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3">
            <span className="text-sm font-semibold text-heading">
              Total Amount
            </span>
            <span className="text-lg font-bold text-primary">
              {totalAmount === 0 ? "Free" : formatCurrency(totalAmount)}
            </span>
          </div>
        </div>

        {bookingError && (
          <div className="mt-4">
            <ErrorMessage message={bookingError} />
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            isLoading={isSubmitting}
            loadingText="Booking..."
            onClick={handleConfirm}
          >
            Confirm Booking
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const {
    events,
    isLoading,
    error,
    activeFilters,
    fetchEvents,
    search,
    resetSearch,
    updateEventSeats,
  } = useEvents();

  const [name, setName] = useState("");
  const [venue, setVenue] = useState("");
  const [category, setCategory] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      void fetchEvents();
    }
  }, [isAuthenticated, fetchEvents]);

  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner message="Loading Evently..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <GuestLandingView />;
  }

  const hasActiveFilters = Object.keys(activeFilters).length > 0;

  const handleSearchSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFilterError(null);

    const parsedMin = minPrice.trim() ? Number(minPrice) : undefined;
    const parsedMax = maxPrice.trim() ? Number(maxPrice) : undefined;

    if (
      parsedMin !== undefined &&
      parsedMax !== undefined &&
      parsedMin > parsedMax
    ) {
      setFilterError("Minimum price cannot exceed maximum price.");
      return;
    }

    if (startDate && endDate && startDate > endDate) {
      setFilterError("Start date cannot be after end date.");
      return;
    }

    const filters: EventFilters = {
      name,
      venue,
      category,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      minPrice: parsedMin,
      maxPrice: parsedMax,
    };

    await search(filters);
  };

  const handleClearFilters = async () => {
    setName("");
    setVenue("");
    setCategory("");
    setStartDate("");
    setEndDate("");
    setMinPrice("");
    setMaxPrice("");
    setFilterError(null);
    await resetSearch();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-primary">
            Welcome back, {user?.name}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-heading">
            Upcoming Events
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Browse live availability, filter by your interests, and reserve seats
            instantly.
          </p>
        </div>

        <Link
          to="/my-bookings"
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-heading shadow-2xs transition-colors hover:bg-slate-50"
        >
          <Ticket size={16} className="text-primary" aria-hidden="true" />
          My Bookings
        </Link>
      </div>

      {/* Search & Filters */}
      <form
        onSubmit={handleSearchSubmit}
        className="mt-7 rounded-2xl border border-border bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Event name"
              placeholder="Search by event name..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-border bg-white py-2.5 pr-3.5 pl-10 text-sm text-heading outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </div>

          <div className="relative">
            <MapPin
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Venue"
              placeholder="Filter by venue..."
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full rounded-xl border border-border bg-white py-2.5 pr-3.5 pl-10 text-sm text-heading outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </div>

          <div className="relative">
            <Tag
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Category"
              placeholder="Category (e.g. Music)"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-border bg-white py-2.5 pr-3.5 pl-10 text-sm text-heading outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" className="flex-1 py-2.5">
              Search
            </Button>

            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              aria-expanded={showAdvanced}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-medium text-heading transition-colors hover:bg-slate-50"
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              Filters
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-slate-100 hover:text-heading"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {showAdvanced && (
          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="filter-start-date"
                className="mb-1 block text-xs font-medium text-muted"
              >
                From date
              </label>
              <input
                id="filter-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-border bg-white px-3.5 py-2 text-sm text-heading outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
            </div>

            <div>
              <label
                htmlFor="filter-end-date"
                className="mb-1 block text-xs font-medium text-muted"
              >
                To date
              </label>
              <input
                id="filter-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-border bg-white px-3.5 py-2 text-sm text-heading outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
            </div>

            <div>
              <label
                htmlFor="filter-min-price"
                className="mb-1 block text-xs font-medium text-muted"
              >
                Min price (₹)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min="0"
                step="0.01"
                placeholder="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full rounded-xl border border-border bg-white px-3.5 py-2 text-sm text-heading outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
            </div>

            <div>
              <label
                htmlFor="filter-max-price"
                className="mb-1 block text-xs font-medium text-muted"
              >
                Max price (₹)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min="0"
                step="0.01"
                placeholder="5000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full rounded-xl border border-border bg-white px-3.5 py-2 text-sm text-heading outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
            </div>
          </div>
        )}

        {filterError && (
          <div className="mt-3">
            <ErrorMessage message={filterError} />
          </div>
        )}
      </form>

      {/* Content */}
      <div className="mt-8">
        {isLoading ? (
          <LoadingSpinner message="Loading upcoming events..." />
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
            title={
              hasActiveFilters
                ? "No events match your search"
                : "No upcoming events available"
            }
            description={
              hasActiveFilters
                ? "Try clearing or adjusting your search filters to discover more events."
                : "Check back soon — new events are added regularly."
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => {
              const isSoldOut = event.seatsAvailable <= 0;
              const started = hasEventStarted(event.eventDate);
              const isLowSeats =
                !isSoldOut && event.seatsAvailable <= 10;

              return (
                <article
                  key={event.id}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-white p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary">
                          {event.category}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-muted">
                          {event.eventCode}
                        </span>
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          isSoldOut
                            ? "bg-red-50 text-danger"
                            : isLowSeats
                              ? "bg-amber-50 text-warning"
                              : "bg-emerald-50 text-success"
                        }`}
                      >
                        {isSoldOut
                          ? "Sold Out"
                          : `${event.seatsAvailable} seats left`}
                      </span>
                    </div>

                    <h2 className="mt-4 text-lg font-bold tracking-tight text-heading">
                      {event.name}
                    </h2>

                    <div className="mt-4 space-y-2 text-sm text-muted">
                      <div className="flex items-center gap-2">
                        <CalendarDays
                          size={16}
                          className="shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <span>{formatDateTime(event.eventDate)}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <MapPin
                          size={16}
                          className="shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <span className="truncate">{event.venue}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-4 border-t border-border pt-4">
                    <div>
                      <p className="text-xs text-muted">Price per ticket</p>
                      <p className="text-lg font-bold text-heading">
                        {event.ticketPrice === 0
                          ? "Free"
                          : formatCurrency(event.ticketPrice)}
                      </p>
                    </div>

                    <Button
                      disabled={isSoldOut || started}
                      onClick={() => setSelectedEvent(event)}
                      className="px-4 py-2.5"
                    >
                      {isSoldOut
                        ? "Sold Out"
                        : started
                          ? "Event Started"
                          : "Book Tickets"}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <BookTicketsModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onSuccess={updateEventSeats}
      />
    </div>
  );
}
