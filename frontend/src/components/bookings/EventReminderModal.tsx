import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  BellRing,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Download,
  ExternalLink,
  MapPin,
  Ticket,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import Button from "../common/Button";
import type { Event } from "../../types/event.types";
import {
  buildGoogleCalendarUrl,
  downloadIcsFile,
} from "../../utils/calendar";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDateTime } from "../../utils/formatDate";
import { getEventMapLink } from "../../utils/map";

export interface BookedReminderInfo {
  event: Event;
  tickets: number;
  totalPrice: number;
}

interface EventReminderModalProps {
  reminder: BookedReminderInfo | null;
  onClose: () => void;
}

const REMINDER_OPTIONS = [
  { minutes: 1440, label: "1 day before" },
  { minutes: 120, label: "2 hours before" },
  { minutes: 60, label: "1 hour before" },
  { minutes: 30, label: "30 mins before" },
] as const;

export default function EventReminderModal({
  reminder,
  onClose,
}: EventReminderModalProps) {
  const [reminderMinutes, setReminderMinutes] = useState<number>(1440);

  useEffect(() => {
    if (!reminder) return;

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
  }, [reminder, onClose]);

  if (!reminder) {
    return null;
  }

  const { event, tickets, totalPrice } = reminder;
  const mapLink = getEventMapLink(event);
  const googleCalendarUrl = buildGoogleCalendarUrl(event, tickets);

  const handleDownloadIcs = () => {
    downloadIcsFile(event, tickets, reminderMinutes);
    toast.success("Calendar reminder downloaded!");
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-fade-in sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-reminder-title"
        className="flex max-h-[calc(100vh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-2xl animate-scale-in sm:max-h-[calc(100vh-3rem)] dark:bg-[#17122b]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 bg-linear-to-r from-spotlight via-[#231747] to-[#3a1345] p-6 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30">
                <CheckCircle2 size={22} aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-emerald-300 uppercase">
                  Booking Confirmed
                </p>
                <h2
                  id="event-reminder-title"
                  className="mt-0.5 text-xl font-bold text-white"
                >
                  Set an Event Reminder
                </h2>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close reminder popup"
              onClick={onClose}
              className="rounded-lg p-1.5 text-violet-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
          {/* Event Reminder Summary */}
          <div className="rounded-2xl border border-border bg-slate-50/70 p-4 dark:bg-[#120e22]">
            <p className="text-sm font-bold text-heading">{event.name}</p>

            <div className="mt-3 space-y-2 text-xs text-muted">
              <p className="flex items-center gap-2">
                <CalendarDays
                  size={14}
                  className="shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="font-medium text-heading">
                  {formatDateTime(event.eventDate)}
                </span>
              </p>

              <p className="flex items-start gap-2">
                <MapPin
                  size={14}
                  className="mt-0.5 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="font-medium text-heading">
                    {event.venue}
                  </span>
                  {mapLink && (
                    <a
                      href={mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-1.5 inline-flex items-center gap-0.5 font-semibold text-primary hover:underline dark:text-violet-300"
                    >
                      Map
                      <ExternalLink size={10} aria-hidden="true" />
                    </a>
                  )}
                </span>
              </p>

              <p className="flex items-center gap-2">
                <Ticket
                  size={14}
                  className="shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>
                  <span className="font-semibold text-heading">
                    {tickets} {tickets === 1 ? "ticket" : "tickets"}
                  </span>{" "}
                  ·{" "}
                  <span className="font-semibold text-heading">
                    {totalPrice === 0 ? "Free" : formatCurrency(totalPrice)}
                  </span>
                </span>
              </p>
            </div>
          </div>

          {/* Lead Time Picker */}
          <div className="space-y-2.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted uppercase">
              <BellRing size={13} className="text-primary" aria-hidden="true" />
              Remind me
            </p>
            <div className="grid grid-cols-2 gap-2">
              {REMINDER_OPTIONS.map((opt) => (
                <button
                  key={opt.minutes}
                  type="button"
                  onClick={() => setReminderMinutes(opt.minutes)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all active:scale-[0.98] ${
                    reminderMinutes === opt.minutes
                      ? "border-primary bg-primary-light text-primary dark:text-violet-300"
                      : "border-border bg-white text-heading hover:bg-primary-light/30 dark:bg-[#1f1838]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Calendar Actions */}
          <div className="space-y-2.5">
            <a
              href={googleCalendarUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-primary to-accent px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
            >
              <CalendarPlus size={17} aria-hidden="true" />
              Add to Google Calendar
            </a>

            <Button
              variant="secondary"
              onClick={handleDownloadIcs}
              className="w-full"
            >
              <Download size={16} aria-hidden="true" />
              Download Calendar Reminder (.ics)
            </Button>
          </div>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-border bg-white px-6 py-4 sm:flex-row sm:items-center sm:justify-between dark:bg-[#17122b]">
          <Link
            to="/my-bookings"
            onClick={onClose}
            className="text-center text-xs font-semibold text-primary hover:underline sm:text-left dark:text-violet-300"
          >
            View My Bookings
          </Link>

          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
