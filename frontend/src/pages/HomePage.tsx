import { useEffect, useMemo, useRef, useState } from "react";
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
  ArrowUpDown,
  Check,
  Clock,
} from "lucide-react";
import toast from "react-hot-toast";

import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { useAuth } from "../hooks/useAuth";
import { useEvents } from "../hooks/useEvents";
import { bookTickets } from "../services/booking.service";
import type { Event } from "../types/event.types";
import { formatCurrency } from "../utils/formatCurrency";
import { formatDateTime, hasEventStarted } from "../utils/formatDate";
import { getErrorMessage } from "../utils/getErrorMessage";

type PricePreset = "ALL" | "FREE" | "UNDER_500" | "500_2000" | "OVER_2000" | "CUSTOM";
type DatePreset = "ALL" | "THIS_WEEK" | "THIS_MONTH" | "CUSTOM";
type SortOption = "DATE_ASC" | "PRICE_ASC" | "PRICE_DESC" | "SEATS_DESC";

const features = [
  {
    icon: Ticket,
    title: "Atomic Seat Locking",
    description:
      "Real-time seat inventory updates immediately on every reservation with zero overbooking.",
  },
  {
    icon: Search,
    title: "Instant Unified Search",
    description:
      "Search across event titles, venues, categories, and codes from one streamlined bar.",
  },
  {
    icon: ShieldCheck,
    title: "Effortless Cancellations",
    description:
      "Cancel eligible upcoming reservations anytime and release seats back instantly.",
  },
];

function GuestLandingView() {
  return (
    <div className="relative overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-[28rem] w-[52rem] -translate-x-1/2 rounded-full bg-indigo-500/12 blur-3xl"
      />

      <section className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="animate-slide-up text-center lg:col-span-7 lg:text-left">
            <div className="mx-auto mb-6 flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-white/90 px-4 py-1.5 text-sm font-semibold text-primary shadow-xs backdrop-blur lg:mx-0">
              <Sparkles size={15} aria-hidden="true" />
              Discover. Book. Experience.
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-heading sm:text-5xl lg:text-6xl">
              Your next experience
              <span className="bg-gradient-to-r from-primary to-violet-600 bg-clip-text text-transparent">
                {" "}
                starts here.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted sm:text-lg lg:mx-0">
              Explore curated concerts, tech summits, workshops, and live
              experiences. Reserve seats in seconds and manage every ticket from
              one refined dashboard.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-4 lg:justify-start">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-dark"
              >
                Get Started
                <ArrowRight size={17} aria-hidden="true" />
              </Link>

              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-6 py-3.5 text-sm font-semibold text-heading transition-all duration-200 hover:border-slate-300 hover:bg-slate-50"
              >
                Sign In
              </Link>
            </div>
          </div>

          {/* Showcase Preview Card */}
          <div className="animate-slide-up lg:col-span-5" style={{ animationDelay: "90ms" }}>
            <div className="rounded-3xl border border-border/80 bg-white/95 p-6 shadow-xl shadow-slate-200/60 backdrop-blur">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
                  Technology
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-success">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-success" />
                  Live Availability
                </span>
              </div>

              <h2 className="mt-4 text-xl font-bold text-heading">
                Frontend Architecture Summit
              </h2>
              <p className="mt-1 text-sm text-muted">
                Bengaluru Convention Centre · 10:00 AM IST
              </p>

              <div className="mt-5 grid grid-cols-3 gap-3 rounded-2xl border border-border bg-slate-50/80 p-3.5 text-center">
                <div>
                  <p className="text-[11px] text-muted">Code</p>
                  <p className="mt-0.5 font-mono text-xs font-semibold text-heading">
                    TECH-26
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted">Seats</p>
                  <p className="mt-0.5 text-xs font-bold text-success">
                    42 left
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted">Pass</p>
                  <p className="mt-0.5 text-xs font-bold text-heading">
                    ₹1,499
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-dashed border-border pt-4">
                <span className="text-xs text-muted">
                  Instant confirmation & QR-ready pass
                </span>
                <Link
                  to="/register"
                  className="rounded-xl bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
                >
                  Reserve Now →
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {features.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                style={{ animationDelay: `${120 + idx * 70}ms` }}
                className="animate-slide-up rounded-2xl border border-border/80 bg-white/90 p-6 shadow-xs backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-md"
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
  const quickQuantities = [1, 2, 4].filter((q) => q <= maxSeats);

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs animate-fade-in"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-2xl animate-scale-in"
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

        <div className="mt-5 space-y-4 rounded-2xl border border-border bg-slate-50/80 p-4">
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

          <div className="border-t border-border pt-3">
            <div className="flex items-center justify-between">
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

            {quickQuantities.length > 1 && (
              <div className="mt-3 flex items-center justify-end gap-1.5">
                {quickQuantities.map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setTickets(qty)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                      tickets === qty
                        ? "bg-primary text-white"
                        : "bg-white text-muted ring-1 ring-border hover:text-heading"
                    }`}
                  >
                    {qty} {qty === 1 ? "seat" : "seats"}
                  </button>
                ))}
              </div>
            )}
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

function EventCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-white p-6 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="h-6 w-24 rounded-lg animate-shimmer" />
        <div className="h-6 w-20 rounded-full animate-shimmer" />
      </div>
      <div className="mt-5 h-6 w-3/4 rounded-lg animate-shimmer" />
      <div className="mt-4 space-y-2.5">
        <div className="h-4 w-2/3 rounded animate-shimmer" />
        <div className="h-4 w-1/2 rounded animate-shimmer" />
      </div>
      <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
        <div className="h-7 w-24 rounded animate-shimmer" />
        <div className="h-10 w-28 rounded-xl animate-shimmer" />
      </div>
    </div>
  );
}

const getMonthDayParts = (isoDate: string) => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return { month: "TBD", day: "--" };
  }
  const month = new Intl.DateTimeFormat("en-IN", {
    month: "short",
    timeZone: "Asia/Kolkata",
  })
    .format(date)
    .toUpperCase();
  const day = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);

  return { month, day };
};

export default function HomePage() {
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const {
    events,
    isLoading,
    error,
    fetchEvents,
    updateEventSeats,
  } = useEvents();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [pricePreset, setPricePreset] = useState<PricePreset>("ALL");
  const [customMinPrice, setCustomMinPrice] = useState("");
  const [customMaxPrice, setCustomMaxPrice] = useState("");
  const [datePreset, setDatePreset] = useState<DatePreset>("ALL");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [hideSoldOut, setHideSoldOut] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("DATE_ASC");
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

  const filterContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isAuthenticated) {
      void fetchEvents();
    }
  }, [isAuthenticated, fetchEvents]);

  useEffect(() => {
    if (!isFiltersOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        filterContainerRef.current &&
        !filterContainerRef.current.contains(e.target as Node)
      ) {
        setIsFiltersOpen(false);
      }
    };

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFiltersOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [isFiltersOpen]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(events.map((ev) => ev.category))).sort();
    return unique;
  }, [events]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (pricePreset !== "ALL") count += 1;
    if (datePreset !== "ALL") count += 1;
    if (hideSoldOut) count += 1;
    return count;
  }, [pricePreset, datePreset, hideSoldOut]);

  const hasAnySearchOrFilter =
    searchQuery.trim().length > 0 ||
    selectedCategory !== "ALL" ||
    activeFilterCount > 0;

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const now = new Date();

    const list = events.filter((event) => {
      if (query) {
        const matchesQuery =
          event.name.toLowerCase().includes(query) ||
          event.venue.toLowerCase().includes(query) ||
          event.category.toLowerCase().includes(query) ||
          event.eventCode.toLowerCase().includes(query);

        if (!matchesQuery) return false;
      }

      if (
        selectedCategory !== "ALL" &&
        event.category.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }

      if (hideSoldOut && event.seatsAvailable <= 0) {
        return false;
      }

      if (pricePreset === "FREE" && event.ticketPrice !== 0) {
        return false;
      } else if (
        pricePreset === "UNDER_500" &&
        !(event.ticketPrice > 0 && event.ticketPrice < 500)
      ) {
        return false;
      } else if (
        pricePreset === "500_2000" &&
        !(event.ticketPrice >= 500 && event.ticketPrice <= 2000)
      ) {
        return false;
      } else if (pricePreset === "OVER_2000" && !(event.ticketPrice > 2000)) {
        return false;
      } else if (pricePreset === "CUSTOM") {
        const min = customMinPrice.trim() ? Number(customMinPrice) : null;
        const max = customMaxPrice.trim() ? Number(customMaxPrice) : null;
        if (min !== null && !Number.isNaN(min) && event.ticketPrice < min) {
          return false;
        }
        if (max !== null && !Number.isNaN(max) && event.ticketPrice > max) {
          return false;
        }
      }

      const eventTime = new Date(event.eventDate).getTime();

      if (datePreset === "THIS_WEEK") {
        const weekEnd = now.getTime() + 7 * 24 * 60 * 60 * 1000;
        if (eventTime > weekEnd) return false;
      } else if (datePreset === "THIS_MONTH") {
        const monthEnd = now.getTime() + 30 * 24 * 60 * 60 * 1000;
        if (eventTime > monthEnd) return false;
      } else if (datePreset === "CUSTOM") {
        if (customStartDate) {
          const start = new Date(`${customStartDate}T00:00:00`).getTime();
          if (eventTime < start) return false;
        }
        if (customEndDate) {
          const end = new Date(`${customEndDate}T23:59:59.999`).getTime();
          if (eventTime > end) return false;
        }
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "PRICE_ASC") return a.ticketPrice - b.ticketPrice;
      if (sortBy === "PRICE_DESC") return b.ticketPrice - a.ticketPrice;
      if (sortBy === "SEATS_DESC") return b.seatsAvailable - a.seatsAvailable;
      return new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime();
    });
  }, [
    events,
    searchQuery,
    selectedCategory,
    hideSoldOut,
    pricePreset,
    customMinPrice,
    customMaxPrice,
    datePreset,
    customStartDate,
    customEndDate,
    sortBy,
  ]);

  const resetAllFilters = () => {
    setSearchQuery("");
    setSelectedCategory("ALL");
    setPricePreset("ALL");
    setCustomMinPrice("");
    setCustomMaxPrice("");
    setDatePreset("ALL");
    setCustomStartDate("");
    setCustomEndDate("");
    setHideSoldOut(false);
    setSortBy("DATE_ASC");
  };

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

  const priceChipLabel: Record<Exclude<PricePreset, "ALL">, string> = {
    FREE: "Free",
    UNDER_500: "Under ₹500",
    "500_2000": "₹500 – ₹2,000",
    OVER_2000: "₹2,000+",
    CUSTOM: `₹${customMinPrice || "0"} – ₹${customMaxPrice || "∞"}`,
  };

  const dateChipLabel: Record<Exclude<DatePreset, "ALL">, string> = {
    THIS_WEEK: "This Week",
    THIS_MONTH: "This Month",
    CUSTOM: `${customStartDate || "Any"} → ${customEndDate || "Any"}`,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header Banner */}
      <div className="animate-slide-up relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-white via-white to-primary-light/50 p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles size={13} aria-hidden="true" />
              Welcome back, {user?.name}
            </div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-heading sm:text-4xl">
              Explore Upcoming Events
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
              Search anything in one place, filter effortlessly, and book seats
              instantly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!isLoading && !error && (
              <div className="rounded-xl border border-border bg-white/90 px-4 py-2.5 text-xs font-semibold text-heading shadow-2xs">
                <span className="text-primary">{filteredEvents.length}</span>{" "}
                {filteredEvents.length === 1 ? "event" : "events"} shown
              </div>
            )}

            <Link
              to="/my-bookings"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary-dark"
            >
              <Ticket size={16} aria-hidden="true" />
              My Bookings
            </Link>
          </div>
        </div>
      </div>

      {/* Single Unified Search + Compact Popover Filters */}
      <div className="mt-6 space-y-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Single Search Box */}
          <div className="relative flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search events"
              placeholder="Search events by name, venue, category, or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl border border-border bg-white py-3.5 pr-11 pl-11 text-sm text-heading shadow-2xs outline-none transition-all placeholder:text-slate-400 focus:border-primary focus:ring-3 focus:ring-primary/10"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted transition-colors hover:bg-slate-100 hover:text-heading"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Compact Controls: Sort & Filters Popover */}
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial">
              <ArrowUpDown
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <select
                aria-label="Sort events"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full appearance-none rounded-2xl border border-border bg-white py-3.5 pr-8 pl-9 text-sm font-medium text-heading shadow-2xs outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/10 sm:w-auto"
              >
                <option value="DATE_ASC">Soonest First</option>
                <option value="PRICE_ASC">Price: Low to High</option>
                <option value="PRICE_DESC">Price: High to Low</option>
                <option value="SEATS_DESC">Most Seats</option>
              </select>
            </div>

            <div className="relative" ref={filterContainerRef}>
              <button
                type="button"
                aria-expanded={isFiltersOpen}
                onClick={() => setIsFiltersOpen((prev) => !prev)}
                className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-3.5 text-sm font-semibold shadow-2xs transition-all ${
                  isFiltersOpen || activeFilterCount > 0
                    ? "border-primary bg-primary-light text-primary"
                    : "border-border bg-white text-heading hover:bg-slate-50"
                }`}
              >
                <SlidersHorizontal size={16} aria-hidden="true" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {isFiltersOpen && (
                <div
                  role="region"
                  aria-label="Event filters"
                  className="absolute right-0 z-30 mt-2 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-border bg-white p-5 shadow-xl animate-scale-in sm:w-96"
                >
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <h2 className="text-sm font-bold text-heading">
                      Quick Filters
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setPricePreset("ALL");
                        setCustomMinPrice("");
                        setCustomMaxPrice("");
                        setDatePreset("ALL");
                        setCustomStartDate("");
                        setCustomEndDate("");
                        setHideSoldOut(false);
                      }}
                      className="text-xs font-semibold text-primary hover:text-primary-dark"
                    >
                      Reset
                    </button>
                  </div>

                  {/* Price Presets */}
                  <div className="mt-4">
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                      Price Range
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: "ALL", label: "Any" },
                          { id: "FREE", label: "Free" },
                          { id: "UNDER_500", label: "Under ₹500" },
                          { id: "500_2000", label: "₹500 – ₹2,000" },
                          { id: "OVER_2000", label: "₹2,000+" },
                          { id: "CUSTOM", label: "Custom" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPricePreset(opt.id)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                            pricePreset === opt.id
                              ? "bg-primary text-white"
                              : "bg-slate-100 text-heading hover:bg-slate-200/80"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {pricePreset === "CUSTOM" && (
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min="0"
                          aria-label="Minimum price"
                          placeholder="Min ₹"
                          value={customMinPrice}
                          onChange={(e) => setCustomMinPrice(e.target.value)}
                          className="rounded-xl border border-border px-3 py-2 text-xs text-heading outline-none focus:border-primary"
                        />
                        <input
                          type="number"
                          min="0"
                          aria-label="Maximum price"
                          placeholder="Max ₹"
                          value={customMaxPrice}
                          onChange={(e) => setCustomMaxPrice(e.target.value)}
                          className="rounded-xl border border-border px-3 py-2 text-xs text-heading outline-none focus:border-primary"
                        />
                      </div>
                    )}
                  </div>

                  {/* Date Presets */}
                  <div className="mt-4">
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                      Date Window
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: "ALL", label: "Anytime" },
                          { id: "THIS_WEEK", label: "This Week" },
                          { id: "THIS_MONTH", label: "This Month" },
                          { id: "CUSTOM", label: "Custom Dates" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDatePreset(opt.id)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                            datePreset === opt.id
                              ? "bg-primary text-white"
                              : "bg-slate-100 text-heading hover:bg-slate-200/80"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {datePreset === "CUSTOM" && (
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          aria-label="From date"
                          value={customStartDate}
                          onChange={(e) => setCustomStartDate(e.target.value)}
                          className="rounded-xl border border-border px-2.5 py-2 text-xs text-heading outline-none focus:border-primary"
                        />
                        <input
                          type="date"
                          aria-label="To date"
                          value={customEndDate}
                          onChange={(e) => setCustomEndDate(e.target.value)}
                          className="rounded-xl border border-border px-2.5 py-2 text-xs text-heading outline-none focus:border-primary"
                        />
                      </div>
                    )}
                  </div>

                  {/* Availability Toggle */}
                  <div className="mt-4 border-t border-border pt-3.5">
                    <label className="flex cursor-pointer items-center justify-between gap-3">
                      <span className="text-sm font-medium text-heading">
                        Hide sold-out events
                      </span>
                      <input
                        type="checkbox"
                        checked={hideSoldOut}
                        onChange={(e) => setHideSoldOut(e.target.checked)}
                        className="h-4 w-4 rounded border-border accent-primary"
                      />
                    </label>
                  </div>

                  <div className="mt-4 flex justify-end border-t border-border pt-3">
                    <Button
                      onClick={() => setIsFiltersOpen(false)}
                      className="w-full py-2 text-xs"
                    >
                      <Check size={14} aria-hidden="true" />
                      Done
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Category Quick Pills */}
        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("ALL")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                selectedCategory === "ALL"
                  ? "bg-heading text-white shadow-2xs"
                  : "border border-border bg-white text-muted hover:border-slate-300 hover:text-heading"
              }`}
            >
              All Events
            </button>

            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() =>
                  setSelectedCategory((prev) => (prev === cat ? "ALL" : cat))
                }
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  selectedCategory === cat
                    ? "bg-primary text-white shadow-2xs"
                    : "border border-border bg-white text-muted hover:border-primary/40 hover:text-primary"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Active Filter Chips */}
        {hasAnySearchOrFilter && (
          <div className="flex flex-wrap items-center gap-2 text-xs animate-fade-in">
            <span className="font-medium text-muted">Active:</span>

            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-1 font-semibold text-primary hover:bg-indigo-100"
              >
                “{searchQuery.trim()}”
                <X size={12} aria-hidden="true" />
              </button>
            )}

            {selectedCategory !== "ALL" && (
              <button
                type="button"
                onClick={() => setSelectedCategory("ALL")}
                className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-1 font-semibold text-primary hover:bg-indigo-100"
              >
                {selectedCategory}
                <X size={12} aria-hidden="true" />
              </button>
            )}

            {pricePreset !== "ALL" && (
              <button
                type="button"
                onClick={() => {
                  setPricePreset("ALL");
                  setCustomMinPrice("");
                  setCustomMaxPrice("");
                }}
                className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-1 font-semibold text-primary hover:bg-indigo-100"
              >
                {priceChipLabel[pricePreset]}
                <X size={12} aria-hidden="true" />
              </button>
            )}

            {datePreset !== "ALL" && (
              <button
                type="button"
                onClick={() => {
                  setDatePreset("ALL");
                  setCustomStartDate("");
                  setCustomEndDate("");
                }}
                className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-1 font-semibold text-primary hover:bg-indigo-100"
              >
                {dateChipLabel[datePreset]}
                <X size={12} aria-hidden="true" />
              </button>
            )}

            {hideSoldOut && (
              <button
                type="button"
                onClick={() => setHideSoldOut(false)}
                className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-1 font-semibold text-primary hover:bg-indigo-100"
              >
                Available only
                <X size={12} aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={resetAllFilters}
              className="ml-1 font-semibold text-muted underline-offset-2 hover:text-heading hover:underline"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Events Content */}
      <div className="mt-7">
        {isLoading ? (
          <div
            aria-label="Loading upcoming events"
            className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <EventCardSkeleton key={idx} />
            ))}
          </div>
        ) : error ? (
          <div className="space-y-4">
            <ErrorMessage message={error} />
            <Button variant="secondary" onClick={() => void fetchEvents()}>
              <RefreshCw size={16} aria-hidden="true" />
              Try Again
            </Button>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="space-y-4">
            <EmptyState
              title={
                hasAnySearchOrFilter
                  ? "No events match your filters"
                  : "No upcoming events available"
              }
              description={
                hasAnySearchOrFilter
                  ? "Try clearing your search or choosing broader filter options."
                  : "Check back soon — new events are added regularly."
              }
            />
            {hasAnySearchOrFilter && (
              <div className="flex justify-center">
                <Button variant="secondary" onClick={resetAllFilters}>
                  Reset Search & Filters
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event, idx) => {
              const isSoldOut = event.seatsAvailable <= 0;
              const started = hasEventStarted(event.eventDate);
              const isLowSeats = !isSoldOut && event.seatsAvailable <= 10;
              const { month, day } = getMonthDayParts(event.eventDate);

              return (
                <article
                  key={event.id}
                  style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }}
                  className="group animate-slide-up flex flex-col justify-between overflow-hidden rounded-2xl border border-border/90 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg"
                >
                  {/* Top Subtle Accent */}
                  <div
                    className={`h-1.5 w-full ${
                      isSoldOut
                        ? "bg-slate-200"
                        : "bg-gradient-to-r from-primary via-indigo-500 to-violet-500"
                    }`}
                  />

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary">
                            {event.category}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-muted">
                            {event.eventCode}
                          </span>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            isSoldOut
                              ? "bg-red-50 text-danger"
                              : isLowSeats
                                ? "bg-amber-50 text-warning"
                                : "bg-emerald-50 text-success"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSoldOut
                                ? "bg-danger"
                                : isLowSeats
                                  ? "animate-pulse bg-warning"
                                  : "bg-success"
                            }`}
                          />
                          {isSoldOut
                            ? "Sold Out"
                            : `${event.seatsAvailable} seats left`}
                        </span>
                      </div>

                      <div className="mt-4 flex items-start gap-3.5">
                        <div className="flex w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-border bg-slate-50 py-1.5 text-center">
                          <span className="text-[10px] font-bold tracking-wider text-primary uppercase">
                            {month}
                          </span>
                          <span className="text-base font-extrabold leading-tight text-heading">
                            {day}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <h2 className="text-lg font-bold tracking-tight text-heading transition-colors group-hover:text-primary">
                            {event.name}
                          </h2>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                            <MapPin
                              size={13}
                              className="shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <span className="truncate">{event.venue}</span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center gap-2 text-xs text-muted">
                        <Clock
                          size={14}
                          className="shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <CalendarDays
                          size={14}
                          className="hidden shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <span>{formatDateTime(event.eventDate)}</span>
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-4 border-t border-border pt-4">
                      <div>
                        <p className="text-[11px] font-medium text-muted uppercase">
                          Ticket Pass
                        </p>
                        <p className="text-lg font-extrabold text-heading">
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
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <BookTicketsModal
        key={selectedEvent?.id ?? "closed"}
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onSuccess={updateEventSeats}
      />
    </div>
  );
}
