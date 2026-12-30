import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
  Tag,
  Users,
  AlertCircle,
  ExternalLink,
  Bookmark,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import toast from "react-hot-toast";

import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";
import LoadingSpinner from "../components/common/LoadingSpinner";
import EventReminderModal, {
  type BookedReminderInfo,
} from "../components/bookings/EventReminderModal";
import RecommendedEventsSection from "../components/events/RecommendedEventsSection";
import { useAuth } from "../hooks/useAuth";
import { useEvents } from "../hooks/useEvents";
import { bookTickets } from "../services/booking.service";
import { discoverEvents } from "../services/event.service";
import {
  clearEventFeedback,
  getRecommendations,
  getUserInteractions,
  saveEvent,
  submitEventFeedback,
  unsaveEvent,
  updatePreferences,
} from "../services/recommendation.service";
import type {
  DiscoverEventsResponse,
  Event,
} from "../types/event.types";
import type {
  FeedbackSentiment,
  PersonalizedRecommendationsResponse,
  UpdatePreferencesInput,
  UserPreferences,
} from "../types/recommendation.types";
import { formatCurrency } from "../utils/formatCurrency";
import { formatDateTime, hasEventStarted } from "../utils/formatDate";
import { getErrorMessage } from "../utils/getErrorMessage";
import {
  calculateEventDiscountAmount,
  formatPromoRupees,
  previewPromoCode,
} from "../utils/promo";
import { getEventMapLink } from "../utils/map";

type PricePreset =
  | "ALL"
  | "FREE"
  | "UNDER_500"
  | "500_2000"
  | "OVER_2000"
  | "CUSTOM";
type DatePreset = "ALL" | "THIS_WEEK" | "THIS_MONTH" | "CUSTOM";
type SortOption = "DATE_ASC" | "PRICE_ASC" | "PRICE_DESC" | "SEATS_DESC";

const AI_EXAMPLE_QUERIES = [
  "Find technology events in Pune this weekend under ₹1,000",
  "Show me networking events suitable for software developers",
  "Find events where I can learn about artificial intelligence",
  "Suggest something interesting to attend with my friends on Sunday",
];

const SEARCH_MODE_LABELS: Record<
  DiscoverEventsResponse["searchMode"],
  string
> = {
  atlas_vector: "Atlas Vector Search",
  vector_fallback: "Semantic Similarity",
  keyword_fallback: "Smart Filter Match",
};

const formatDiscoveryDate = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
};

const features = [
  {
    icon: Ticket,
    title: "Atomic Seat Locking",
    description:
      "Real-time seat inventory updates immediately on every reservation with zero overbooking.",
    accent: "bg-primary-light text-primary",
  },
  {
    icon: Search,
    title: "Instant Unified Search",
    description:
      "Search across event titles, venues, categories, and codes from one streamlined bar.",
    accent: "bg-accent-light text-accent",
  },
  {
    icon: ShieldCheck,
    title: "Effortless Cancellations",
    description:
      "Cancel eligible upcoming reservations anytime and release seats back instantly.",
    accent: "bg-emerald-50 text-success",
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
        className="pointer-events-none absolute -top-28 left-1/3 h-112 w-176 -translate-x-1/2 rounded-full bg-violet-500/14 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-40 right-0 h-80 w-96 rounded-full bg-rose-500/12 blur-3xl"
      />

      <section className="relative mx-auto max-w-[1440px] px-6 py-16 sm:px-10 sm:py-24 lg:px-16">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="animate-slide-up text-center lg:col-span-7 lg:text-left">
            <div className="mx-auto mb-6 flex w-fit items-center gap-2 rounded-full border border-violet-200 bg-white/95 px-4 py-1.5 text-sm font-semibold text-primary shadow-xs backdrop-blur lg:mx-0 dark:border-violet-800/60 dark:bg-[#17122b]/95 dark:text-violet-300">
              <Sparkles size={15} className="text-accent" aria-hidden="true" />
              Discover. Book. Experience.
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-heading sm:text-5xl lg:text-6xl">
              Your next experience
              <span className="bg-linear-to-r from-primary via-violet-600 to-accent bg-clip-text text-transparent">
                {" "}
                starts here.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted sm:text-lg lg:mx-0">
              Explore live concerts, tech summits, workshops, and cultural
              nights. Reserve your passes in seconds and manage every ticket
              from one vibrant stage.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-4 lg:justify-start">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-primary to-accent px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-violet-600/30 active:scale-[0.98]"
              >
                Get Started
                <ArrowRight size={17} aria-hidden="true" />
              </Link>

              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-6 py-3.5 text-sm font-semibold text-heading transition-all duration-200 hover:border-violet-300 hover:bg-primary-light/30 active:scale-[0.98] dark:bg-[#17122b] dark:hover:border-violet-500/50 dark:hover:bg-[#231b42]"
              >
                Sign In
              </Link>
            </div>
          </div>

          {/* Spotlight Dark Ticket Showcase */}
          <div
            className="animate-slide-up lg:col-span-5"
            style={{ animationDelay: "90ms" }}
          >
            <div className="animate-float-slow relative rounded-3xl bg-linear-to-br from-spotlight via-[#1f163b] to-[#2e1437] p-6 text-white shadow-2xl shadow-violet-950/30 ring-1 ring-white/10">
              {/* Ticket Edge Notches */}
              <span
                aria-hidden="true"
                className="absolute -left-3 bottom-18 h-6 w-6 rounded-full bg-background"
              />
              <span
                aria-hidden="true"
                className="absolute -right-3 bottom-18 h-6 w-6 rounded-full bg-background"
              />

              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-white/10 px-3 py-1 text-xs font-semibold text-violet-200 backdrop-blur">
                  Live Concert
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  Instant E-Pass
                </span>
              </div>

              <h2 className="mt-5 text-xl font-bold tracking-tight text-white">
                Electric Nights Festival 2026
              </h2>
              <p className="mt-1 text-sm text-violet-200/80">
                Jio World Garden, Mumbai · 7:30 PM IST
              </p>

              <div className="mt-5 grid grid-cols-3 gap-3 rounded-2xl bg-white/8 p-3.5 text-center ring-1 ring-white/10">
                <div>
                  <p className="text-[11px] text-violet-200/70">Code</p>
                  <p className="mt-0.5 font-mono text-xs font-semibold text-white">
                    LIVE-26
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-violet-200/70">Seats</p>
                  <p className="mt-0.5 text-xs font-bold text-emerald-300">
                    42 left
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-violet-200/70">Pass</p>
                  <p className="mt-0.5 text-xs font-bold text-rose-300">
                    ₹1,499
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-dashed border-white/20 pt-4">
                <span className="text-xs text-violet-200/75">
                  Confirmed instantly in your account
                </span>
                <Link
                  to="/register"
                  className="rounded-xl bg-linear-to-r from-primary to-accent px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-transform hover:scale-105"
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
                className="animate-slide-up rounded-2xl border border-border/90 bg-white/95 p-6 shadow-xs backdrop-blur transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/30 hover:shadow-lg dark:bg-[#17122b]/95 dark:hover:shadow-none"
              >
                <div
                  className={`mb-4 inline-flex rounded-xl p-3 ${feature.accent}`}
                >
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
  onSuccess: (
    eventId: string,
    remainingSeats: number,
    reminder: BookedReminderInfo
  ) => void;
}

function BookTicketsModal({ event, onClose, onSuccess }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  useEffect(() => {
    if (!event) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [event, isSubmitting, onClose]);

  if (!event) {
    return null;
  }

  const isSoldOut = event.seatsAvailable <= 0;
  const started = hasEventStarted(event.eventDate);
  const isBookable = !isSoldOut && !started;
  const isFreeEvent = event.ticketPrice === 0;
  const hasEventDiscount = Boolean(
    event.discountPercent && event.discountPercent > 0 && !isFreeEvent
  );
  const hasEventPromo = Boolean(
    event.promoCode &&
      event.promoDiscount !== undefined &&
      event.promoDiscount > 0 &&
      !isFreeEvent
  );
  const eventPromoConfig = hasEventPromo
    ? { code: event.promoCode, discount: event.promoDiscount }
    : undefined;
  const maxSeats = Math.max(1, event.seatsAvailable);
  const baseSubtotalAmount = tickets * event.ticketPrice;
  const eventDiscountAmount = hasEventDiscount
    ? calculateEventDiscountAmount(baseSubtotalAmount, event.discountPercent)
    : 0;
  const subtotalAfterEventDiscount =
    Math.round((baseSubtotalAmount - eventDiscountAmount) * 100) / 100;
  const appliedPromo =
    appliedPromoCode && !isFreeEvent
      ? previewPromoCode(
          subtotalAfterEventDiscount,
          appliedPromoCode,
          eventPromoConfig
        )
      : null;
  const promoDiscountAmount = appliedPromo?.discountAmount ?? 0;
  const totalAmount =
    appliedPromo?.finalAmount ?? subtotalAfterEventDiscount;
  const quickQuantities = [1, 2, 4].filter((q) => q <= maxSeats);

  const handleApplyPromo = (overrideCode?: string) => {
    setPromoError(null);
    const trimmed = (overrideCode ?? promoInput).trim();

    if (!trimmed) {
      setPromoError("Please enter a promo code");
      return;
    }

    if (isFreeEvent) {
      setPromoError("Promo codes apply to paid events only");
      return;
    }

    const preview = previewPromoCode(
      subtotalAfterEventDiscount,
      trimmed,
      eventPromoConfig
    );

    if (!preview) {
      setAppliedPromoCode(null);
      setPromoError("Invalid promo code");
      return;
    }

    setAppliedPromoCode(preview.code);
    setPromoInput(preview.code);
  };

  const handleRemovePromo = () => {
    setAppliedPromoCode(null);
    setPromoInput("");
    setPromoError(null);
  };

  const handleConfirm = async () => {
    setBookingError(null);
    setIsSubmitting(true);

    try {
      const result = appliedPromo
        ? await bookTickets(event.id, tickets, appliedPromo.code)
        : await bookTickets(event.id, tickets);
      onSuccess(event.id, result.remainingSeats, {
        event,
        tickets,
        totalPrice: result.totalPrice,
      });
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

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-fade-in sm:p-6"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="flex max-h-[calc(100vh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-2xl animate-scale-in sm:max-h-[calc(100vh-3rem)] dark:bg-[#17122b]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 bg-linear-to-r from-spotlight via-[#231747] to-[#3a1345] p-6 text-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-violet-100">
                  {event.category}
                </span>
                <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] font-medium text-violet-200 ring-1 ring-white/15">
                  {event.eventCode}
                </span>
              </div>
              <h2
                id="booking-modal-title"
                className="mt-2.5 text-xl font-bold text-white"
              >
                {event.name}
              </h2>
              <p className="mt-1 text-sm text-violet-200/85">
                {event.venue} · {formatDateTime(event.eventDate)}
              </p>
            </div>

            <button
              type="button"
              aria-label="Close booking dialog"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-lg p-1.5 text-violet-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
          {/* Event Information */}
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
              Event Information
            </p>
            <dl className="mt-2.5 grid grid-cols-1 gap-3 rounded-2xl border border-border bg-slate-50/70 p-4 text-xs sm:grid-cols-2 dark:bg-[#120e22]">
              <div className="flex items-start gap-2.5">
                <CalendarDays
                  size={15}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-primary"
                />
                <div className="min-w-0">
                  <dt className="text-[11px] text-muted">Date & Time</dt>
                  <dd className="font-semibold text-heading">
                    {formatDateTime(event.eventDate)}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin
                  size={15}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-accent"
                />
                <div className="min-w-0">
                  <dt className="text-[11px] text-muted">Venue</dt>
                  <dd className="font-semibold text-heading">{event.venue}</dd>
                  {(() => {
                    const mapLink = getEventMapLink(event);
                    return mapLink ? (
                      <a
                        href={mapLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline dark:text-violet-300"
                      >
                        View on Map
                        <ExternalLink size={11} aria-hidden="true" />
                      </a>
                    ) : null;
                  })()}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Users
                  size={15}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-primary"
                />
                <div className="min-w-0">
                  <dt className="text-[11px] text-muted">Availability</dt>
                  <dd
                    className={`font-semibold ${
                      isSoldOut
                        ? "text-danger"
                        : started
                          ? "text-warning"
                          : "text-success"
                    }`}
                  >
                    {isSoldOut
                      ? "Sold Out"
                      : started
                        ? "Event Started"
                        : `${event.seatsAvailable} seats available`}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Ticket
                  size={15}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-primary"
                />
                <div className="min-w-0">
                  <dt className="text-[11px] text-muted">Ticket Price</dt>
                  <dd className="flex flex-wrap items-baseline gap-1.5 font-semibold text-heading">
                    {isFreeEvent ? (
                      "Free"
                    ) : hasEventDiscount ? (
                      <>
                        <span className="text-muted line-through">
                          {formatCurrency(event.ticketPrice)}
                        </span>
                        <span className="text-heading">
                          {(() => {
                            const discounted =
                              Math.round(
                                (event.ticketPrice -
                                  calculateEventDiscountAmount(
                                    event.ticketPrice,
                                    event.discountPercent
                                  )) *
                                  100
                              ) / 100;
                            return discounted === 0
                              ? "Free"
                              : formatCurrency(discounted);
                          })()}
                        </span>
                      </>
                    ) : (
                      formatCurrency(event.ticketPrice)
                    )}
                  </dd>
                </div>
              </div>
            </dl>

            {event.description && (() => {
              const isLongDescription =
                event.description.length > 140 ||
                event.description.split("\n").length > 3;

              return (
                <div className="mt-3 rounded-2xl border border-border bg-slate-50/70 p-4 dark:bg-[#120e22]">
                  <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
                    About This Event
                  </p>
                  <p
                    className={`mt-1.5 whitespace-pre-line text-sm leading-relaxed text-heading ${
                      isLongDescription && !isDescriptionExpanded
                        ? "line-clamp-3"
                        : ""
                    }`}
                  >
                    {event.description}
                  </p>
                  {isLongDescription && (
                    <button
                      type="button"
                      aria-expanded={isDescriptionExpanded}
                      onClick={() =>
                        setIsDescriptionExpanded((prev) => !prev)
                      }
                      className="mt-1 text-xs font-semibold text-primary transition-colors hover:text-primary-dark dark:text-violet-300"
                    >
                      {isDescriptionExpanded ? "Show less" : "...more"}
                    </button>
                  )}
                </div>
              );
            })()}
          </div>

          {isBookable ? (
            <div className="space-y-4 rounded-2xl border border-dashed border-border bg-background p-4">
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
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white text-heading transition-all hover:bg-primary-light/50 active:scale-95 disabled:opacity-40 dark:bg-[#221a3d]"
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
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white text-heading transition-all hover:bg-primary-light/50 active:scale-95 disabled:opacity-40 dark:bg-[#221a3d]"
                  >
                    <Plus size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {quickQuantities.length > 1 && (
                <div className="flex items-center justify-end gap-1.5">
                  {quickQuantities.map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setTickets(qty)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all active:scale-95 ${
                        tickets === qty
                          ? "bg-primary text-white shadow-xs"
                          : "bg-white text-muted ring-1 ring-border hover:text-primary dark:bg-[#221a3d] dark:hover:text-violet-300"
                      }`}
                    >
                      {qty} {qty === 1 ? "seat" : "seats"}
                    </button>
                  ))}
                </div>
              )}

              {/* Promo Code Field (paid events only) */}
              {!isFreeEvent && (
                <div className="border-t border-border pt-3">
                  <label
                    htmlFor="promo-code-input"
                    className="mb-2 flex items-center gap-1.5 text-sm font-medium text-heading"
                  >
                    <Tag size={14} className="text-primary" aria-hidden="true" />
                    Promo code
                  </label>

                  {hasEventPromo && event.promoCode && event.promoDiscount !== undefined && (
                    <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                      <span>
                        Use promo code{" "}
                        <span className="font-mono text-sm font-extrabold tracking-wide text-emerald-900 dark:text-emerald-100">
                          {event.promoCode}
                        </span>{" "}
                        save Rs. {formatPromoRupees(event.promoDiscount)}
                      </span>
                      {appliedPromo?.code !== event.promoCode && (
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleApplyPromo(event.promoCode)}
                          className="shrink-0 font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-900 dark:text-emerald-300"
                        >
                          Apply
                        </button>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      id="promo-code-input"
                      type="text"
                      placeholder="Enter promo code"
                      value={promoInput}
                      disabled={isSubmitting || Boolean(appliedPromo)}
                      onChange={(e) => {
                        setPromoInput(e.target.value.toUpperCase());
                        if (promoError) setPromoError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (!appliedPromo) handleApplyPromo();
                        }
                      }}
                      className="min-w-0 flex-1 rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-heading uppercase outline-none transition placeholder:normal-case placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10 disabled:opacity-60 dark:bg-[#1f1838] dark:placeholder:text-slate-500"
                    />

                    {appliedPromo ? (
                      <Button
                        variant="secondary"
                        disabled={isSubmitting}
                        onClick={handleRemovePromo}
                        className="px-4 py-2 text-xs"
                      >
                        Remove
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        disabled={isSubmitting}
                        onClick={() => handleApplyPromo()}
                        className="px-4 py-2 text-xs"
                      >
                        Apply
                      </Button>
                    )}
                  </div>

                  {promoError && (
                    <p className="mt-1.5 text-xs font-medium text-danger" role="alert">
                      {promoError}
                    </p>
                  )}

                  {appliedPromo && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-success">
                      <Check size={13} aria-hidden="true" />
                      Code {appliedPromo.code} applied ({appliedPromo.label})
                    </p>
                  )}
                </div>
              )}

              {/* Price Breakdown */}
              <div className="space-y-2 border-t border-border pt-3">
                {(hasEventDiscount || appliedPromo) && (
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>Subtotal</span>
                    <span className="font-semibold text-heading">
                      {formatCurrency(baseSubtotalAmount)}
                    </span>
                  </div>
                )}

                {hasEventDiscount && (
                  <div className="flex items-center justify-between text-xs text-success">
                    <span>Event Discount ({event.discountPercent}%)</span>
                    <span className="font-semibold">
                      −{formatCurrency(eventDiscountAmount)}
                    </span>
                  </div>
                )}

                {appliedPromo && (
                  <div className="flex items-center justify-between text-xs text-success">
                    <span>Discount ({appliedPromo.code})</span>
                    <span className="font-semibold">
                      −{formatCurrency(promoDiscountAmount)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-heading">
                    Total Amount
                  </span>
                  <span className="text-xl font-extrabold text-primary">
                    {totalAmount === 0 ? "Free" : formatCurrency(totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-slate-50 px-4 py-3 text-sm text-muted dark:bg-[#120e22]">
              <AlertCircle
                size={18}
                aria-hidden="true"
                className={isSoldOut ? "shrink-0 text-danger" : "shrink-0 text-warning"}
              />
              <span>
                {isSoldOut
                  ? "This event is currently sold out. Check back later for extra seats."
                  : "This event has already started and booking is closed."}
              </span>
            </div>
          )}

          {bookingError && (
            <div>
              <ErrorMessage message={bookingError} />
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-border bg-white px-6 py-4 sm:flex-row sm:justify-end dark:bg-[#17122b]">
          <Button
            variant="secondary"
            disabled={isSubmitting}
            onClick={onClose}
          >
            {isBookable ? "Cancel" : "Close"}
          </Button>
          {isBookable && (
            <Button
              isLoading={isSubmitting}
              loadingText="Booking..."
              onClick={handleConfirm}
            >
              Confirm Booking
            </Button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

function EventCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-white p-6 shadow-xs dark:bg-[#17122b]">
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
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { events, isLoading, error, fetchEvents, updateEventSeats } =
    useEvents();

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
  const [bookedReminder, setBookedReminder] =
    useState<BookedReminderInfo | null>(null);

  // AI Event Discovery state
  const [isAiMode, setIsAiMode] = useState(false);
  const [aiQuery, setAiQuery] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<DiscoverEventsResponse | null>(null);

  // Personalized Recommendation Engine state
  const [recommendationsData, setRecommendationsData] =
    useState<PersonalizedRecommendationsResponse | null>(null);
  const [isRecsLoading, setIsRecsLoading] = useState(false);
  const [savedEventIds, setSavedEventIds] = useState<Set<string>>(new Set());
  const [feedbackMap, setFeedbackMap] = useState<
    Record<string, FeedbackSentiment>
  >({});
  const [userPreferences, setUserPreferences] = useState<UserPreferences>({
    preferredCategories: [],
    savedEventIds: [],
  });

  const filterContainerRef = useRef<HTMLDivElement>(null);

  const loadRecommendations = useCallback(async () => {
    setIsRecsLoading(true);
    try {
      const data = await getRecommendations(6);
      setRecommendationsData(data);
    } catch {
      // Non-blocking: browsing events continues seamlessly if recommendations fail
    } finally {
      setIsRecsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      void fetchEvents();
      void loadRecommendations();
      void getUserInteractions()
        .then((interactions) => {
          setSavedEventIds(new Set(interactions.savedEventIds));
          setFeedbackMap(interactions.feedback);
          setUserPreferences(interactions.preferences);
        })
        .catch(() => {
          // Non-blocking hydration
        });
    }
  }, [isAuthenticated, fetchEvents, loadRecommendations]);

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
    Boolean(aiResult) ||
    searchQuery.trim().length > 0 ||
    selectedCategory !== "ALL" ||
    activeFilterCount > 0;

  const sourceEvents = aiResult ? aiResult.events : events;

  const filteredEvents = useMemo(() => {
    const query = aiResult ? "" : searchQuery.trim().toLowerCase();
    const now = new Date();

    const list = sourceEvents.filter((event) => {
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
      if (aiResult && sortBy === "DATE_ASC") {
        // Preserve AI relevance ordering by default when AI discovery is active
        return (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0);
      }
      if (sortBy === "PRICE_ASC") return a.ticketPrice - b.ticketPrice;
      if (sortBy === "PRICE_DESC") return b.ticketPrice - a.ticketPrice;
      if (sortBy === "SEATS_DESC") return b.seatsAvailable - a.seatsAvailable;
      return new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime();
    });
  }, [
    sourceEvents,
    aiResult,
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

  const handleAiDiscover = async (overrideQuery?: string) => {
    const trimmed = (overrideQuery ?? aiQuery).trim();
    if (trimmed.length < 2) {
      setAiError("Please describe what kind of event you're looking for.");
      return;
    }

    setAiQuery(trimmed);
    setAiError(null);
    setIsAiLoading(true);
    setIsAiMode(true);
    // Clear manual category/filter presets so AI intent drives the discovery cleanly
    setSelectedCategory("ALL");
    setPricePreset("ALL");
    setCustomMinPrice("");
    setCustomMaxPrice("");
    setDatePreset("ALL");
    setCustomStartDate("");
    setCustomEndDate("");
    setHideSoldOut(false);

    try {
      const result = await discoverEvents(trimmed);
      setAiResult(result);
      void loadRecommendations();
    } catch (err) {
      setAiError(getErrorMessage(err));
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleToggleSave = async (eventId: string) => {
    const currentlySaved = savedEventIds.has(eventId);
    setSavedEventIds((prev) => {
      const next = new Set(prev);
      if (currentlySaved) next.delete(eventId);
      else next.add(eventId);
      return next;
    });

    try {
      const result = currentlySaved
        ? await unsaveEvent(eventId)
        : await saveEvent(eventId);
      setSavedEventIds(new Set(result.savedEventIds));
      toast.success(
        currentlySaved ? "Removed from saved events" : "Event saved!"
      );
      void loadRecommendations();
    } catch (err) {
      // Revert optimistic update
      setSavedEventIds((prev) => {
        const next = new Set(prev);
        if (currentlySaved) next.add(eventId);
        else next.delete(eventId);
        return next;
      });
      toast.error(getErrorMessage(err));
    }
  };

  const handleToggleFeedback = async (
    eventId: string,
    sentiment: FeedbackSentiment
  ) => {
    const previous = feedbackMap[eventId];
    const clearing = previous === sentiment;

    setFeedbackMap((prev) => {
      const next = { ...prev };
      if (clearing) delete next[eventId];
      else next[eventId] = sentiment;
      return next;
    });

    try {
      if (clearing) {
        await clearEventFeedback(eventId);
      } else {
        await submitEventFeedback(eventId, sentiment);
        toast.success(
          sentiment === "LIKE"
            ? "We'll show more events like this"
            : "We'll show fewer events like this"
        );
      }
      void loadRecommendations();
    } catch (err) {
      setFeedbackMap((prev) => {
        const next = { ...prev };
        if (previous) next[eventId] = previous;
        else delete next[eventId];
        return next;
      });
      toast.error(getErrorMessage(err));
    }
  };

  const handleSavePreferences = async (input: UpdatePreferencesInput) => {
    const updated = await updatePreferences(input);
    setUserPreferences(updated);
    toast.success("Preferences saved!");
    await loadRecommendations();
  };

  const clearAiSearch = () => {
    setAiResult(null);
    setAiError(null);
    setAiQuery("");
  };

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
    clearAiSearch();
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
    <div className="mx-auto max-w-[1440px] space-y-6 px-6 py-6 sm:px-10 sm:py-8 lg:px-16">
      {/* Personalized Event Recommendations (hidden during active search/AI discovery) */}
      {!hasAnySearchOrFilter && !isAiMode && (
        <RecommendedEventsSection
          data={recommendationsData}
          isLoading={isRecsLoading}
          availableCategories={categories}
          preferences={userPreferences}
          savedEventIds={savedEventIds}
          feedbackMap={feedbackMap}
          onSelectEvent={setSelectedEvent}
          onToggleSave={(id) => void handleToggleSave(id)}
          onToggleFeedback={(id, sentiment) =>
            void handleToggleFeedback(id, sentiment)
          }
          onSavePreferences={handleSavePreferences}
        />
      )}

      {/* Single Unified Search + Compact Popover Filters */}
      <div className="space-y-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Single Search Box / AI Discovery Input */}
          {isAiMode ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAiDiscover();
              }}
              className="relative flex flex-1 items-center gap-2"
            >
              <div className="relative flex-1">
                <Sparkles
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-primary"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  aria-label="Ask AI to find events"
                  placeholder="Ask AI: e.g. Find technology events in Pune this weekend under ₹1,000..."
                  value={aiQuery}
                  onChange={(e) => {
                    setAiQuery(e.target.value);
                    if (aiError) setAiError(null);
                  }}
                  className="w-full rounded-2xl border border-primary/50 bg-white py-3.5 pr-11 pl-11 text-sm text-heading shadow-2xs outline-none transition-all placeholder:text-slate-400 focus:border-primary focus:ring-3 focus:ring-primary/20 dark:bg-[#17122b] dark:placeholder:text-slate-500"
                />
                {aiQuery && (
                  <button
                    type="button"
                    aria-label="Clear AI search"
                    onClick={clearAiSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted transition-colors hover:bg-primary-light/50 hover:text-primary"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
              <Button
                type="submit"
                isLoading={isAiLoading}
                loadingText="Finding..."
                className="shrink-0 rounded-2xl px-4 py-3.5 text-sm"
              >
                <Sparkles size={15} aria-hidden="true" />
                Discover
              </Button>
            </form>
          ) : (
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
                className="w-full rounded-2xl border border-border bg-white py-3.5 pr-11 pl-11 text-sm text-heading shadow-2xs outline-none transition-all placeholder:text-slate-400 focus:border-primary focus:ring-3 focus:ring-primary/15 dark:bg-[#17122b] dark:placeholder:text-slate-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted transition-colors hover:bg-primary-light/50 hover:text-primary"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {/* Compact Controls: AI Mode Toggle, Sort & Filters Popover */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-pressed={isAiMode}
              onClick={() => {
                setIsAiMode((prev) => {
                  const next = !prev;
                  if (!next) {
                    clearAiSearch();
                  }
                  return next;
                });
              }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl border px-3.5 py-3.5 text-sm font-semibold shadow-2xs transition-all active:scale-[0.98] ${
                isAiMode
                  ? "border-transparent bg-linear-to-r from-primary to-accent text-white shadow-md shadow-violet-600/20"
                  : "border-violet-200 bg-primary-light/60 text-primary hover:border-primary/40 hover:bg-primary-light dark:border-violet-800/60 dark:bg-[#1f1838] dark:text-violet-300"
              }`}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>{isAiMode ? "AI On" : "Ask AI"}</span>
            </button>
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
                className="w-full appearance-none rounded-2xl border border-border bg-white py-3.5 pr-8 pl-9 text-sm font-medium text-heading shadow-2xs outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/15 sm:w-auto dark:bg-[#17122b]"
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
                className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-3.5 text-sm font-semibold shadow-2xs transition-all active:scale-[0.98] ${
                  isFiltersOpen || activeFilterCount > 0
                    ? "border-primary bg-primary-light text-primary dark:text-violet-300"
                    : "border-border bg-white text-heading hover:border-violet-200 hover:bg-slate-50 dark:bg-[#17122b] dark:hover:bg-[#221a3e]"
                }`}
              >
                <SlidersHorizontal size={16} aria-hidden="true" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-linear-to-r from-primary to-accent px-1.5 text-[11px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {isFiltersOpen && (
                <div
                  role="region"
                  aria-label="Event filters"
                  className="animate-slide-down absolute right-0 z-30 mt-2 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-border bg-white p-5 shadow-2xl sm:w-96 dark:bg-[#17122b]"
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
                          className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                            pricePreset === opt.id
                              ? "bg-primary text-white shadow-xs"
                              : "bg-slate-100 text-heading hover:bg-primary-light/60 hover:text-primary dark:bg-[#221a3e] dark:hover:text-violet-300"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {pricePreset === "CUSTOM" && (
                      <div className="mt-2.5 grid grid-cols-2 gap-2 animate-fade-in">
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
                          className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                            datePreset === opt.id
                              ? "bg-primary text-white shadow-xs"
                              : "bg-slate-100 text-heading hover:bg-primary-light/60 hover:text-primary dark:bg-[#221a3e] dark:hover:text-violet-300"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {datePreset === "CUSTOM" && (
                      <div className="mt-2.5 grid grid-cols-2 gap-2 animate-fade-in">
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

        {/* AI Example Queries */}
        {isAiMode && !aiResult && (
          <div className="animate-fade-in rounded-2xl border border-violet-200/80 bg-linear-to-r from-primary-light/60 via-white to-accent-light/50 p-4 dark:border-violet-800/50 dark:from-[#1f1838] dark:via-[#17122b] dark:to-[#291431]">
            <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-primary dark:text-violet-300">
              <Sparkles size={13} aria-hidden="true" />
              Try asking in natural language:
            </p>
            <div className="flex flex-wrap gap-2">
              {AI_EXAMPLE_QUERIES.map((example) => (
                <button
                  key={example}
                  type="button"
                  disabled={isAiLoading}
                  onClick={() => void handleAiDiscover(example)}
                  className="rounded-xl border border-violet-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-heading transition-all hover:border-primary/50 hover:bg-primary-light/40 hover:text-primary disabled:opacity-50 dark:border-violet-700/60 dark:bg-[#17122b] dark:hover:text-violet-300"
                >
                  “{example}”
                </button>
              ))}
            </div>
          </div>
        )}

        {/* AI Error Feedback */}
        {aiError && (
          <div className="animate-fade-in">
            <ErrorMessage message={aiError} />
          </div>
        )}

        {/* AI Discovery Summary Banner */}
        {aiResult && (
          <div
            role="status"
            aria-label="AI discovery results summary"
            className="animate-fade-in rounded-2xl border border-violet-200 bg-linear-to-r from-primary-light/70 via-white to-accent-light/60 p-4 dark:border-violet-800/60 dark:from-[#1f1838] dark:via-[#17122b] dark:to-[#291431]"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-linear-to-r from-primary to-accent px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <Sparkles size={11} aria-hidden="true" />
                    AI Discovery
                  </span>
                  <span className="rounded-full border border-violet-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-muted dark:border-violet-700/60 dark:bg-[#17122b]">
                    {SEARCH_MODE_LABELS[aiResult.searchMode]}
                  </span>
                </div>
                <p className="text-sm font-medium text-heading">
                  {aiResult.aiSummary}
                </p>

                {Object.keys(aiResult.extractedFilters).length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-medium text-muted">
                      Understood filters:
                    </span>
                    {aiResult.extractedFilters.category && (
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-primary ring-1 ring-violet-200 dark:bg-[#17122b] dark:text-violet-300 dark:ring-violet-700/60">
                        Category: {aiResult.extractedFilters.category}
                      </span>
                    )}
                    {aiResult.extractedFilters.venue && (
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-primary ring-1 ring-violet-200 dark:bg-[#17122b] dark:text-violet-300 dark:ring-violet-700/60">
                        Venue: {aiResult.extractedFilters.venue}
                      </span>
                    )}
                    {(aiResult.extractedFilters.startDate ||
                      aiResult.extractedFilters.endDate) && (
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-primary ring-1 ring-violet-200 dark:bg-[#17122b] dark:text-violet-300 dark:ring-violet-700/60">
                        Dates:{" "}
                        {aiResult.extractedFilters.startDate
                          ? formatDiscoveryDate(
                              aiResult.extractedFilters.startDate
                            )
                          : "Now"}{" "}
                        →{" "}
                        {aiResult.extractedFilters.endDate
                          ? formatDiscoveryDate(
                              aiResult.extractedFilters.endDate
                            )
                          : "Any"}
                      </span>
                    )}
                    {aiResult.extractedFilters.isFreeOnly ? (
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-accent ring-1 ring-rose-200 dark:bg-[#17122b] dark:text-rose-300 dark:ring-rose-800/60">
                        Free only
                      </span>
                    ) : (
                      (aiResult.extractedFilters.minPrice !== undefined ||
                        aiResult.extractedFilters.maxPrice !== undefined) && (
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-accent ring-1 ring-rose-200 dark:bg-[#17122b] dark:text-rose-300 dark:ring-rose-800/60">
                          Price: ₹{aiResult.extractedFilters.minPrice ?? 0} –{" "}
                          {aiResult.extractedFilters.maxPrice !== undefined
                            ? `₹${aiResult.extractedFilters.maxPrice}`
                            : "Any"}
                        </span>
                      )
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={clearAiSearch}
                className="inline-flex shrink-0 items-center gap-1 self-start rounded-xl border border-border bg-white px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:border-primary/40 hover:text-primary dark:bg-[#17122b]"
              >
                <X size={13} aria-hidden="true" />
                Clear AI search
              </button>
            </div>
          </div>
        )}

        {/* Category Quick Pills + Live Events Capsule */}
        {(categories.length > 0 || (!isLoading && !error)) && (
          <div className="flex flex-wrap items-center gap-2">
            {categories.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedCategory("ALL")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                    selectedCategory === "ALL"
                      ? "bg-spotlight text-white shadow-xs dark:bg-primary"
                      : "border border-border bg-white text-muted hover:border-violet-300 hover:text-heading dark:bg-[#17122b]"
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
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                      selectedCategory === cat
                        ? "bg-linear-to-r from-primary to-accent text-white shadow-xs"
                        : "border border-border bg-white text-muted hover:border-primary/40 hover:text-primary dark:bg-[#17122b] dark:hover:text-violet-300"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </>
            )}

            {!isLoading && !error && (
              <div
                aria-live="polite"
                className="ml-auto inline-flex shrink-0 items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 shadow-2xs dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                <span>
                  <span className="font-bold">{filteredEvents.length}</span>{" "}
                  {filteredEvents.length === 1 ? "event" : "events"} live
                </span>
              </div>
            )}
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
                className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-1 font-semibold text-primary hover:bg-violet-200/70"
              >
                “{searchQuery.trim()}”
                <X size={12} aria-hidden="true" />
              </button>
            )}

            {selectedCategory !== "ALL" && (
              <button
                type="button"
                onClick={() => setSelectedCategory("ALL")}
                className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-1 font-semibold text-primary hover:bg-violet-200/70"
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
                className="inline-flex items-center gap-1 rounded-full bg-accent-light px-2.5 py-1 font-semibold text-accent hover:bg-rose-200/70"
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
                className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-1 font-semibold text-primary hover:bg-violet-200/70"
              >
                {dateChipLabel[datePreset]}
                <X size={12} aria-hidden="true" />
              </button>
            )}

            {hideSoldOut && (
              <button
                type="button"
                onClick={() => setHideSoldOut(false)}
                className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-1 font-semibold text-primary hover:bg-violet-200/70"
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
      <div>
        {isLoading || isAiLoading ? (
          <div
            aria-label={
              isAiLoading
                ? "Discovering matching events with AI"
                : "Loading upcoming events"
            }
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
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event, idx) => {
              const isSoldOut = event.seatsAvailable <= 0;
              const started = hasEventStarted(event.eventDate);
              const isLowSeats = !isSoldOut && event.seatsAvailable <= 10;
              const { month, day } = getMonthDayParts(event.eventDate);

              return (
                <article
                  key={event.id}
                  style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }}
                  onClick={() => setSelectedEvent(event)}
                  className="group animate-slide-up relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-border/90 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/35 hover:shadow-xl hover:shadow-violet-900/10 dark:bg-[#17122b] dark:hover:shadow-none"
                >
                  {/* Top Stage Ribbon */}
                  <div
                    className={`h-1 w-full ${
                      isSoldOut
                        ? "bg-slate-200 dark:bg-[#2a224a]"
                        : "bg-linear-to-r from-primary via-violet-500 to-accent"
                    }`}
                  />

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary dark:text-violet-300">
                            {event.category}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-muted dark:bg-[#231c42]">
                            {event.eventCode}
                          </span>
                          {aiResult &&
                            event.relevanceScore !== undefined &&
                            event.relevanceScore > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-linear-to-r from-primary/10 to-accent/10 px-2 py-0.5 text-[11px] font-semibold text-primary ring-1 ring-primary/20 dark:text-violet-300">
                                <Sparkles size={10} aria-hidden="true" />
                                {Math.round(event.relevanceScore * 100)}% match
                              </span>
                            )}
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            isSoldOut
                              ? "bg-rose-50 text-danger dark:bg-rose-950/60 dark:text-rose-300"
                              : isLowSeats
                                ? "bg-amber-50 text-warning dark:bg-amber-950/60 dark:text-amber-300"
                                : "bg-emerald-50 text-success dark:bg-emerald-950/60 dark:text-emerald-300"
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

                      <div className="mt-3 flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="flex w-11 shrink-0 flex-col items-center justify-center rounded-xl border border-violet-100 bg-primary-light/50 py-1 text-center transition-colors group-hover:border-violet-200 group-hover:bg-primary-light">
                            <span className="text-[10px] font-bold tracking-wider text-primary uppercase">
                              {month}
                            </span>
                            <span className="text-sm font-extrabold leading-tight text-heading">
                              {day}
                            </span>
                          </div>

                          <div className="min-w-0">
                            <h2 className="text-base font-bold tracking-tight text-heading transition-colors group-hover:text-primary">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedEvent(event);
                                }}
                                className="text-left focus:outline-none focus-visible:underline"
                              >
                                {event.name}
                              </button>
                            </h2>
                            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                              <MapPin
                                size={13}
                                className="shrink-0 text-accent"
                                aria-hidden="true"
                              />
                              <span className="truncate">{event.venue}</span>
                            </p>
                          </div>
                        </div>

                        {event.promoCode &&
                          event.promoDiscount !== undefined &&
                          event.promoDiscount > 0 &&
                          event.ticketPrice > 0 && (
                            <div
                              aria-label={`Use ${event.promoCode}`}
                              className="flex shrink-0 rotate-2 flex-col items-center justify-center rounded-xl border-2 border-dashed border-accent bg-accent-light px-3 py-2.5 text-center leading-tight shadow-sm transition-transform duration-200 group-hover:rotate-4 dark:border-rose-400/80 dark:bg-rose-950/60"
                            >
                              <span className="text-[9px] font-semibold tracking-wider text-accent uppercase dark:text-rose-300">
                                Use
                              </span>
                              <span
                                title={event.promoCode}
                                className="whitespace-nowrap font-mono text-xs font-extrabold tracking-wide text-heading"
                              >
                                {event.promoCode}
                              </span>
                            </div>
                          )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                        <span className="inline-flex items-center gap-2">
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
                        </span>

                        {event.discountPercent !== undefined &&
                          event.discountPercent > 0 &&
                          event.ticketPrice > 0 && (
                            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-success dark:bg-emerald-950/60 dark:text-emerald-300">
                              {event.discountPercent}% OFF
                            </span>
                          )}

                        <div className="ml-auto flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={
                              savedEventIds.has(event.id)
                                ? `Remove ${event.name} from saved`
                                : `Save ${event.name}`
                            }
                            aria-pressed={savedEventIds.has(event.id)}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleToggleSave(event.id);
                            }}
                            className={`rounded-lg p-1.5 transition-colors ${
                              savedEventIds.has(event.id)
                                ? "bg-primary-light text-primary dark:text-violet-300"
                                : "text-muted hover:bg-slate-100 hover:text-primary dark:hover:bg-[#221a3e]"
                            }`}
                          >
                            <Bookmark
                              size={14}
                              className={
                                savedEventIds.has(event.id) ? "fill-current" : ""
                              }
                              aria-hidden="true"
                            />
                          </button>
                          <button
                            type="button"
                            aria-label={`Like ${event.name}`}
                            aria-pressed={feedbackMap[event.id] === "LIKE"}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleToggleFeedback(event.id, "LIKE");
                            }}
                            className={`rounded-lg p-1.5 transition-colors ${
                              feedbackMap[event.id] === "LIKE"
                                ? "bg-emerald-50 text-success dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "text-muted hover:bg-slate-100 hover:text-success dark:hover:bg-[#221a3e]"
                            }`}
                          >
                            <ThumbsUp
                              size={14}
                              className={
                                feedbackMap[event.id] === "LIKE"
                                  ? "fill-current"
                                  : ""
                              }
                              aria-hidden="true"
                            />
                          </button>
                          <button
                            type="button"
                            aria-label={`Not interested in ${event.name}`}
                            aria-pressed={feedbackMap[event.id] === "DISLIKE"}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleToggleFeedback(event.id, "DISLIKE");
                            }}
                            className={`rounded-lg p-1.5 transition-colors ${
                              feedbackMap[event.id] === "DISLIKE"
                                ? "bg-rose-50 text-danger dark:bg-rose-950/60 dark:text-rose-300"
                                : "text-muted hover:bg-slate-100 hover:text-danger dark:hover:bg-[#221a3e]"
                            }`}
                          >
                            <ThumbsDown
                              size={14}
                              className={
                                feedbackMap[event.id] === "DISLIKE"
                                  ? "fill-current"
                                  : ""
                              }
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-4 border-t border-dashed border-border pt-3.5">
                      <div>
                        <p className="text-[11px] font-medium text-muted uppercase">
                          Ticket Pass
                        </p>
                        {event.ticketPrice === 0 ? (
                          <p className="text-base font-extrabold text-heading">
                            Free
                          </p>
                        ) : event.discountPercent !== undefined &&
                          event.discountPercent > 0 ? (
                          (() => {
                            const discounted =
                              Math.round(
                                (event.ticketPrice -
                                  calculateEventDiscountAmount(
                                    event.ticketPrice,
                                    event.discountPercent
                                  )) *
                                  100
                              ) / 100;
                            return (
                              <p className="flex flex-wrap items-baseline gap-2">
                                <span className="text-xs font-semibold text-muted line-through">
                                  {formatCurrency(event.ticketPrice)}
                                </span>
                                <span className="text-base font-extrabold text-heading">
                                  {discounted === 0
                                    ? "Free"
                                    : formatCurrency(discounted)}
                                </span>
                              </p>
                            );
                          })()
                        ) : (
                          <p className="text-base font-extrabold text-heading">
                            {formatCurrency(event.ticketPrice)}
                          </p>
                        )}
                      </div>

                      <Button
                        disabled={isSoldOut || started}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEvent(event);
                        }}
                        className="px-3.5 py-2 text-xs"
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
        onSuccess={(eventId, remainingSeats, reminder) => {
          updateEventSeats(eventId, remainingSeats);
          setAiResult((prev) =>
            prev
              ? {
                  ...prev,
                  events: prev.events.map((ev) =>
                    ev.id === eventId
                      ? { ...ev, seatsAvailable: remainingSeats }
                      : ev
                  ),
                }
              : prev
          );
          setBookedReminder(reminder);
          void loadRecommendations();
        }}
      />

      <EventReminderModal
        key={bookedReminder ? `${bookedReminder.event.id}-${bookedReminder.tickets}` : "no-reminder"}
        reminder={bookedReminder}
        onClose={() => setBookedReminder(null)}
      />
    </div>
  );
}
