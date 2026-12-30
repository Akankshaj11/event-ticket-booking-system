import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  CalendarDays,
  Clock,
  ExternalLink,
  IdCard,
  MapPin,
  Tag,
  Ticket,
  X,
} from "lucide-react";

import BookingStatus from "./BookingStatus";
import Button from "../common/Button";
import type { BookingWithEvent } from "../../types/booking.types";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDateTime, hasEventStarted } from "../../utils/formatDate";
import { getEventMapLink } from "../../utils/map";

interface BookingDetailsModalProps {
  booking: BookingWithEvent | null;
  onClose: () => void;
  onRequestCancel?: (booking: BookingWithEvent) => void;
}

export default function BookingDetailsModal({
  booking,
  onClose,
  onRequestCancel,
}: BookingDetailsModalProps) {
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  useEffect(() => {
    if (!booking) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [booking, onClose]);

  if (!booking) {
    return null;
  }

  const { event } = booking;
  const eventStarted = event ? hasEventStarted(event.eventDate) : false;
  const canCancel =
    booking.status === "CONFIRMED" &&
    event !== null &&
    (booking.canCancel ?? !eventStarted) &&
    !eventStarted;
  const mapLink = event ? getEventMapLink(event) : null;
  const isLongDescription = Boolean(
    event?.description &&
      (event.description.length > 140 ||
        event.description.split("\n").length > 3)
  );

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-fade-in sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-details-title"
        className="flex max-h-[calc(100vh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-2xl animate-scale-in sm:max-h-[calc(100vh-3rem)] dark:bg-[#17122b]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 bg-linear-to-r from-spotlight via-[#231747] to-[#3a1345] p-6 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {event && (
                  <>
                    <span className="inline-block rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-violet-100">
                      {event.category}
                    </span>
                    <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] font-medium text-violet-200 ring-1 ring-white/15">
                      {event.eventCode}
                    </span>
                  </>
                )}
                <BookingStatus status={booking.status} />
              </div>

              <h2
                id="booking-details-title"
                className="mt-2.5 text-xl font-bold text-white"
              >
                {event ? event.name : "Event details unavailable"}
              </h2>

              {event && (
                <p className="mt-1 text-sm text-violet-200/85">
                  {event.venue} · {formatDateTime(event.eventDate)}
                </p>
              )}
            </div>

            <button
              type="button"
              aria-label="Close booking details"
              onClick={onClose}
              className="rounded-lg p-1.5 text-violet-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
          {/* Booking Information */}
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
              Booking Information
            </p>
            <dl className="mt-2.5 grid grid-cols-1 gap-3 rounded-2xl border border-border bg-slate-50/70 p-4 text-xs sm:grid-cols-2 dark:bg-[#120e22]">
              <div className="flex items-start gap-2.5 sm:col-span-2">
                <IdCard
                  size={15}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-primary"
                />
                <div className="min-w-0">
                  <dt className="text-[11px] text-muted">Booking ID</dt>
                  <dd className="break-all font-mono font-semibold text-heading">
                    {booking.id}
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
                  <dt className="text-[11px] text-muted">Tickets</dt>
                  <dd className="font-semibold text-heading">
                    {booking.tickets}{" "}
                    {booking.tickets === 1 ? "ticket" : "tickets"}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock
                  size={15}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-primary"
                />
                <div className="min-w-0">
                  <dt className="text-[11px] text-muted">Booked On</dt>
                  <dd className="font-semibold text-heading">
                    {formatDateTime(booking.bookedAt)}
                  </dd>
                </div>
              </div>

              {booking.promoCode && (
                <div className="flex items-start gap-2.5">
                  <Tag
                    size={15}
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-success"
                  />
                  <div className="min-w-0">
                    <dt className="text-[11px] text-muted">Promo Code</dt>
                    <dd className="font-mono font-semibold text-success">
                      {booking.promoCode}
                    </dd>
                  </div>
                </div>
              )}

              {booking.discountAmount !== undefined &&
                booking.discountAmount > 0 && (
                  <div className="flex items-start gap-2.5">
                    <Tag
                      size={15}
                      aria-hidden="true"
                      className="mt-0.5 shrink-0 text-success"
                    />
                    <div className="min-w-0">
                      <dt className="text-[11px] text-muted">Discount Saved</dt>
                      <dd className="font-semibold text-success">
                        −{formatCurrency(booking.discountAmount)}
                      </dd>
                    </div>
                  </div>
                )}

              {booking.status === "CANCELLED" && booking.cancelledAt && (
                <div className="flex items-start gap-2.5 sm:col-span-2">
                  <Clock
                    size={15}
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-danger"
                  />
                  <div className="min-w-0">
                    <dt className="text-[11px] text-muted">Cancelled On</dt>
                    <dd className="font-semibold text-danger">
                      {formatDateTime(booking.cancelledAt)}
                    </dd>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-border pt-3 sm:col-span-2">
                <dt className="text-xs font-semibold text-heading">
                  Total Paid
                </dt>
                <dd className="text-lg font-extrabold text-primary">
                  {booking.totalPrice === 0
                    ? "Free"
                    : formatCurrency(booking.totalPrice)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Event Information */}
          {event ? (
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
                    <dd className="font-semibold text-heading">
                      {event.venue}
                    </dd>
                    {mapLink && (
                      <a
                        href={mapLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline dark:text-violet-300"
                      >
                        View on Map
                        <ExternalLink size={11} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </dl>

              {event.description && (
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
              )}
            </div>
          ) : (
            <p className="rounded-xl border border-border bg-slate-50 px-4 py-3 text-sm text-muted dark:bg-[#120e22]">
              Associated event information is no longer available, but your
              booking record is preserved.
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-border bg-white px-6 py-4 sm:flex-row sm:justify-end dark:bg-[#17122b]">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {canCancel && onRequestCancel && (
            <Button
              variant="secondary"
              onClick={() => onRequestCancel(booking)}
              className="border-rose-200 text-danger hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950/40"
            >
              Cancel Booking
            </Button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
