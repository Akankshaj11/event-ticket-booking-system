import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Bookmark,
  CalendarDays,
  Check,
  Clock,
  ExternalLink,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  Tag,
  ThumbsDown,
  ThumbsUp,
  Ticket,
  Users,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import EventReminderModal, {
  type BookedReminderInfo,
} from "../components/bookings/EventReminderModal";
import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";
import { bookTickets } from "../services/booking.service";
import {
  clearEventFeedback,
  getSavedEvents,
  getUserInteractions,
  submitEventFeedback,
  unsaveEvent,
} from "../services/recommendation.service";
import type { Event } from "../types/event.types";
import type { FeedbackSentiment } from "../types/recommendation.types";
import { formatCurrency } from "../utils/formatCurrency";
import { formatDateTime, hasEventStarted } from "../utils/formatDate";
import { getErrorMessage } from "../utils/getErrorMessage";
import { getEventMapLink } from "../utils/map";
import {
  calculateEventDiscountAmount,
  formatPromoRupees,
  previewPromoCode,
} from "../utils/promo";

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

function SavedEventSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-white p-5 shadow-xs dark:bg-[#17122b]">
      <div className="flex items-center justify-between">
        <div className="h-6 w-24 rounded-lg animate-shimmer" />
        <div className="h-6 w-20 rounded-full animate-shimmer" />
      </div>
      <div className="mt-4 h-6 w-3/4 rounded-lg animate-shimmer" />
      <div className="mt-3.5 space-y-2.5">
        <div className="h-4 w-2/3 rounded animate-shimmer" />
        <div className="h-4 w-1/2 rounded animate-shimmer" />
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-border pt-3.5">
        <div className="h-7 w-24 rounded animate-shimmer" />
        <div className="h-10 w-28 rounded-xl animate-shimmer" />
      </div>
    </div>
  );
}

interface BookTicketsModalProps {
  event: Event | null;
  onClose: () => void;
  onSuccess: (
    eventId: string,
    remainingSeats: number,
    reminder: BookedReminderInfo
  ) => void;
}

function BookTicketsModal({ event, onClose, onSuccess }: BookTicketsModalProps) {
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

  if (!event) return null;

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
        aria-labelledby="saved-booking-modal-title"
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
                id="saved-booking-modal-title"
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

            {event.description &&
              (() => {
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

              {!isFreeEvent && (
                <div className="border-t border-border pt-3">
                  <label
                    htmlFor="saved-promo-code-input"
                    className="mb-2 flex items-center gap-1.5 text-sm font-medium text-heading"
                  >
                    <Tag size={14} className="text-primary" aria-hidden="true" />
                    Promo code
                  </label>

                  {hasEventPromo &&
                    event.promoCode &&
                    event.promoDiscount !== undefined && (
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
                      id="saved-promo-code-input"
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
                    <p
                      className="mt-1.5 text-xs font-medium text-danger"
                      role="alert"
                    >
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
                className={
                  isSoldOut ? "shrink-0 text-danger" : "shrink-0 text-warning"
                }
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
              onClick={() => void handleConfirm()}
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

export default function SavedEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [feedbackMap, setFeedbackMap] = useState<
    Record<string, FeedbackSentiment>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [bookedReminder, setBookedReminder] =
    useState<BookedReminderInfo | null>(null);

  const loadSavedEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [savedList, interactions] = await Promise.all([
        getSavedEvents(),
        getUserInteractions().catch(() => null),
      ]);
      setEvents(savedList);
      if (interactions) {
        setFeedbackMap(interactions.feedback);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSavedEvents();
  }, [loadSavedEvents]);

  const handleRemoveSaved = async (event: Event) => {
    const previous = events;
    setEvents((prev) => prev.filter((item) => item.id !== event.id));

    try {
      await unsaveEvent(event.id);
      toast.success(`Removed "${event.name}" from saved events`);
    } catch (err) {
      setEvents(previous);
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

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-6 sm:px-10 sm:py-8 lg:px-16">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="inline-flex items-center gap-2.5 text-3xl font-extrabold tracking-tight text-heading">
              <Bookmark
                size={26}
                className="fill-primary/15 text-primary"
                aria-hidden="true"
              />
              Saved Events
            </h1>
            {!isLoading && !error && (
              <span className="rounded-full border border-violet-200 bg-primary-light px-3 py-1 text-xs font-bold text-primary dark:border-violet-800/60 dark:text-violet-300">
                {events.length} saved
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm text-muted">
            Events you bookmarked for later — click any card to view details or
            book tickets.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-heading transition-all hover:border-primary/40 hover:bg-primary-light/40 hover:text-primary dark:bg-[#17122b]"
        >
          <Ticket size={16} aria-hidden="true" />
          Explore Events
        </Link>
      </div>

      {/* Content */}
      <div className="mt-7">
        {isLoading ? (
          <div
            aria-label="Loading saved events"
            className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {Array.from({ length: 3 }).map((_, idx) => (
              <SavedEventSkeleton key={idx} />
            ))}
          </div>
        ) : error ? (
          <div className="space-y-4">
            <ErrorMessage message={error} />
            <Button variant="secondary" onClick={() => void loadSavedEvents()}>
              <RefreshCw size={16} aria-hidden="true" />
              Try Again
            </Button>
          </div>
        ) : events.length === 0 ? (
          <div className="space-y-4">
            <EmptyState
              title="No saved events yet"
              description="Tap the bookmark icon on any event card to keep track of events you don't want to miss."
            />
            <div className="flex justify-center">
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-primary to-accent px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg"
              >
                <Ticket size={16} aria-hidden="true" />
                Browse Events
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event, idx) => {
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
                            aria-label={`Remove ${event.name} from saved events`}
                            aria-pressed={true}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleRemoveSaved(event);
                            }}
                            className="rounded-lg bg-primary-light p-1.5 text-primary transition-colors hover:bg-rose-50 hover:text-danger dark:text-violet-300 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
                          >
                            <Bookmark
                              size={14}
                              className="fill-current"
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
          setEvents((prev) =>
            prev.map((ev) =>
              ev.id === eventId ? { ...ev, seatsAvailable: remainingSeats } : ev
            )
          );
          setBookedReminder(reminder);
        }}
      />

      <EventReminderModal
        key={
          bookedReminder
            ? `${bookedReminder.event.id}-${bookedReminder.tickets}`
            : "no-reminder"
        }
        reminder={bookedReminder}
        onClose={() => setBookedReminder(null)}
      />
    </div>
  );
}
