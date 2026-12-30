import { CalendarDays, Clock, MapPin, Ticket } from "lucide-react";

import BookingStatus from "./BookingStatus";
import Button from "../common/Button";
import type { BookingWithEvent } from "../../types/booking.types";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDateTime, hasEventStarted } from "../../utils/formatDate";

interface BookingCardProps {
  booking: BookingWithEvent;
  onSelect?: (booking: BookingWithEvent) => void;
  onRequestCancel?: (booking: BookingWithEvent) => void;
}

export default function BookingCard({
  booking,
  onSelect,
  onRequestCancel,
}: BookingCardProps) {
  const { event } = booking;
  const eventStarted = event ? hasEventStarted(event.eventDate) : false;
  const canCancel =
    booking.status === "CONFIRMED" &&
    event !== null &&
    (booking.canCancel ?? !eventStarted) &&
    !eventStarted;

  return (
    <article
      onClick={onSelect ? () => onSelect(booking) : undefined}
      className={`animate-slide-up relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border/90 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-xl hover:shadow-violet-900/10 dark:bg-[#17122b] dark:hover:shadow-none ${
        onSelect ? "cursor-pointer" : ""
      }`}
    >
      <div
        className={`h-1.5 w-full ${
          booking.status === "CONFIRMED"
            ? "bg-linear-to-r from-primary via-violet-500 to-accent"
            : "bg-slate-200 dark:bg-[#2a224a]"
        }`}
      />

      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {event && (
                <>
                  <span className="rounded-lg bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary dark:text-violet-300">
                    {event.category}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-muted dark:bg-[#231c42]">
                    {event.eventCode}
                  </span>
                </>
              )}
            </div>

            <BookingStatus status={booking.status} />
          </div>

          <h2 className="mt-3.5 text-lg font-bold tracking-tight text-heading">
            {onSelect ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(booking);
                }}
                className="text-left focus:outline-none focus-visible:underline"
              >
                {event ? event.name : "Event details unavailable"}
              </button>
            ) : event ? (
              event.name
            ) : (
              "Event details unavailable"
            )}
          </h2>

          {event ? (
            <div className="mt-3.5 space-y-2 text-sm text-muted">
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
                  className="shrink-0 text-accent"
                  aria-hidden="true"
                />
                <span>{event.venue}</span>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted">
              Associated event information is no longer available, but your
              booking record is preserved.
            </p>
          )}

          <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-dashed border-border bg-background p-3.5 text-sm">
            <div>
              <p className="text-[11px] font-medium text-muted uppercase">
                Tickets
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-heading">
                <Ticket size={14} className="text-primary" aria-hidden="true" />
                {booking.tickets}{" "}
                {booking.tickets === 1 ? "ticket" : "tickets"}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium text-muted uppercase">
                Total Paid
              </p>
              <p className="mt-0.5 font-bold text-heading">
                {booking.totalPrice === 0
                  ? "Free"
                  : formatCurrency(booking.totalPrice)}
              </p>
            </div>
          </div>
        </div>

        {/* Ticket-stub perforated tear line */}
        <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-border pt-4">
          <span
            aria-hidden="true"
            className="absolute -top-3 -left-9 h-5 w-5 rounded-full border border-border bg-background"
          />
          <span
            aria-hidden="true"
            className="absolute -top-3 -right-9 h-5 w-5 rounded-full border border-border bg-background"
          />

          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Clock size={14} aria-hidden="true" />
            <span>Booked {formatDateTime(booking.bookedAt)}</span>
          </div>

          {canCancel && onRequestCancel ? (
            <Button
              variant="secondary"
              onClick={(e) => {
                e.stopPropagation();
                onRequestCancel(booking);
              }}
              className="border-rose-200 px-4 py-2 text-xs text-danger hover:bg-rose-50"
            >
              Cancel Booking
            </Button>
          ) : booking.status === "CANCELLED" && booking.cancelledAt ? (
            <span className="text-xs text-muted">
              Cancelled {formatDateTime(booking.cancelledAt)}
            </span>
          ) : booking.status === "CONFIRMED" && eventStarted ? (
            <span className="text-xs font-medium text-muted">
              Event already started
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
