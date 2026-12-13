import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CalendarDays,
  IndianRupee,
  PlusCircle,
  RefreshCw,
  Ticket,
  Users,
} from "lucide-react";

import StatCard from "../../components/admin/StatCard";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useEvents } from "../../hooks/useEvents";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDateTime } from "../../utils/formatDate";

export default function DashboardPage() {
  const { events, isLoading, error, fetchEvents } = useEvents();

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  const stats = useMemo(() => {
    const totalEvents = events.length;
    const totalSeats = events.reduce((acc, ev) => acc + ev.seatsAvailable, 0);
    const soldOutCount = events.filter((ev) => ev.seatsAvailable === 0).length;
    const avgPrice =
      totalEvents > 0
        ? events.reduce((acc, ev) => acc + ev.ticketPrice, 0) / totalEvents
        : 0;

    return { totalEvents, totalSeats, soldOutCount, avgPrice };
  }, [events]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-heading">
            Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Overview of upcoming events, seat inventory, and pricing metrics.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/events"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-heading transition-colors hover:bg-slate-50"
          >
            <CalendarDays size={16} aria-hidden="true" />
            Manage Events
          </Link>

          <Link
            to="/admin/events/new"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-dark"
          >
            <PlusCircle size={16} aria-hidden="true" />
            Create Event
          </Link>
        </div>
      </div>

      {isLoading ? (
        <LoadingSpinner message="Loading dashboard metrics..." />
      ) : error ? (
        <div className="space-y-4">
          <ErrorMessage message={error} />
          <Button variant="secondary" onClick={() => void fetchEvents()}>
            <RefreshCw size={16} aria-hidden="true" />
            Try Again
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Upcoming Events"
              value={stats.totalEvents}
              subtitle="Active scheduled events"
              icon={CalendarDays}
              tone="primary"
            />
            <StatCard
              title="Available Seats"
              value={stats.totalSeats}
              subtitle="Remaining across all events"
              icon={Users}
              tone="success"
            />
            <StatCard
              title="Sold Out Events"
              value={stats.soldOutCount}
              subtitle="May need extra seats"
              icon={AlertCircle}
              tone={stats.soldOutCount > 0 ? "warning" : "primary"}
            />
            <StatCard
              title="Avg. Ticket Price"
              value={formatCurrency(stats.avgPrice)}
              subtitle="Across upcoming schedule"
              icon={IndianRupee}
              tone="primary"
            />
          </div>

          <section className="rounded-2xl border border-border bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-heading">
                  Upcoming Schedule
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Next upcoming events ordered by event date
                </p>
              </div>

              <Link
                to="/admin/events"
                className="text-sm font-semibold text-primary hover:text-primary-dark"
              >
                View all →
              </Link>
            </div>

            {events.length === 0 ? (
              <div className="mt-6">
                <EmptyState
                  title="No upcoming events"
                  description="Create your first event to start accepting ticket bookings."
                />
              </div>
            ) : (
              <div className="mt-5 divide-y divide-border">
                {events.slice(0, 5).map((ev) => {
                  const isSoldOut = ev.seatsAvailable === 0;
                  const isLow = !isSoldOut && ev.seatsAvailable <= 10;

                  return (
                    <div
                      key={ev.id}
                      className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-heading">
                            {ev.name}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-muted">
                            {ev.eventCode}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          {formatDateTime(ev.eventDate)} · {ev.venue}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-sm font-semibold text-heading">
                          {ev.ticketPrice === 0
                            ? "Free"
                            : formatCurrency(ev.ticketPrice)}
                        </span>

                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            isSoldOut
                              ? "bg-red-50 text-danger"
                              : isLow
                                ? "bg-amber-50 text-warning"
                                : "bg-emerald-50 text-success"
                          }`}
                        >
                          <Ticket size={12} aria-hidden="true" />
                          {isSoldOut
                            ? "Sold Out"
                            : `${ev.seatsAvailable} seats`}
                        </span>

                        <Link
                          to={`/admin/events/${ev.id}/edit`}
                          className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-heading transition-colors hover:bg-slate-50"
                        >
                          Edit
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
