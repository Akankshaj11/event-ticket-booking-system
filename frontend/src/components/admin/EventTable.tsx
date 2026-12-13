import { CalendarDays, Edit3, MapPin, PlusCircle, Trash2 } from "lucide-react";

import type { Event } from "../../types/event.types";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDateTime } from "../../utils/formatDate";

interface EventTableProps {
  events: Event[];
  onEdit: (event: Event) => void;
  onAddSeats: (event: Event) => void;
  onDelete: (event: Event) => void;
}

export default function EventTable({
  events,
  onEdit,
  onAddSeats,
  onDelete,
}: EventTableProps) {
  return (
    <div className="space-y-4">
      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-white shadow-xs md:block dark:bg-[#17122b]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-slate-50/80 text-xs font-semibold tracking-wide text-muted uppercase dark:bg-[#120e22]">
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Date & Venue</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Seats</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {events.map((event) => {
                const isSoldOut = event.seatsAvailable <= 0;
                const isLow = !isSoldOut && event.seatsAvailable <= 10;

                return (
                  <tr
                    key={event.id}
                    className="transition-colors hover:bg-slate-50/60 dark:hover:bg-[#20193a]"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-heading">{event.name}</p>
                      <span className="mt-1 inline-block rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-muted dark:bg-[#231c42]">
                        {event.eventCode}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-lg bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary dark:text-violet-300">
                        {event.category}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-muted">
                      <p className="font-medium text-heading">
                        {formatDateTime(event.eventDate)}
                      </p>
                      <p className="mt-0.5">{event.venue}</p>
                    </td>

                    <td className="px-5 py-4 font-semibold text-heading">
                      {event.ticketPrice === 0
                        ? "Free"
                        : formatCurrency(event.ticketPrice)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          isSoldOut
                            ? "bg-red-50 text-danger"
                            : isLow
                              ? "bg-amber-50 text-warning"
                              : "bg-emerald-50 text-success"
                        }`}
                      >
                        {isSoldOut ? "Sold Out" : `${event.seatsAvailable}`}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs font-semibold text-heading transition-colors hover:bg-slate-50 dark:bg-[#1f1838] dark:hover:bg-[#2a214a]"
                        >
                          <Edit3 size={14} aria-hidden="true" />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => onAddSeats(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-primary/20 bg-primary-light px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-indigo-100 dark:text-violet-300 dark:hover:bg-[#37256b]"
                        >
                          <PlusCircle size={14} aria-hidden="true" />
                          Add Seats
                        </button>

                        <button
                          type="button"
                          onClick={() => onDelete(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-danger transition-colors hover:bg-red-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/50"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-4 md:hidden">
        {events.map((event) => {
          const isSoldOut = event.seatsAvailable <= 0;

          return (
            <article
              key={event.id}
              className="rounded-2xl border border-border bg-white p-5 shadow-xs dark:bg-[#17122b]"
            >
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
                      : "bg-emerald-50 text-success"
                  }`}
                >
                  {isSoldOut ? "Sold Out" : `${event.seatsAvailable} seats`}
                </span>
              </div>

              <h3 className="mt-3 text-base font-bold text-heading">
                {event.name}
              </h3>

              <div className="mt-2.5 space-y-1.5 text-xs text-muted">
                <p className="flex items-center gap-1.5">
                  <CalendarDays size={14} className="text-primary" aria-hidden="true" />
                  {formatDateTime(event.eventDate)}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin size={14} className="text-primary" aria-hidden="true" />
                  {event.venue}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <span className="text-sm font-bold text-heading">
                  {event.ticketPrice === 0
                    ? "Free"
                    : formatCurrency(event.ticketPrice)}
                </span>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(event)}
                    className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-heading"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddSeats(event)}
                    className="rounded-lg bg-primary-light px-2.5 py-1.5 text-xs font-semibold text-primary"
                  >
                    Add Seats
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(event)}
                    className="rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-danger"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
