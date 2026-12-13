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

    const categoryMap = new Map<string, number>();
    for (const ev of events) {
      categoryMap.set(ev.category, (categoryMap.get(ev.category) ?? 0) + 1);
    }

    const categories = Array.from(categoryMap.entries())
      .map(([name, count]) => ({
        name,
        count,
        percent: totalEvents > 0 ? Math.round((count / totalEvents) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    return { totalEvents, totalSeats, soldOutCount, avgPrice, categories };
  }, [events]);

  return (
    <div className="space-y-8">
      <div className="animate-slide-up relative overflow-hidden rounded-3xl bg-gradient-to-br from-spotlight via-[#231546] to-[#3a1242] p-6 text-white shadow-xl shadow-violet-950/15 sm:flex sm:items-center sm:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 right-10 h-48 w-48 rounded-full bg-rose-500/20 blur-3xl"
        />

        <div className="relative">
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-violet-200/85">
            Live overview of upcoming events, seat inventory, and pricing.
          </p>
        </div>

        <div className="relative mt-4 flex flex-wrap gap-3 sm:mt-0">
          <Link
            to="/admin/events"
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-white/20"
          >
            <CalendarDays size={16} aria-hidden="true" />
            Manage Events
          </Link>

          <Link
            to="/admin/events/new"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]"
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
              value={stats.avgPrice}
              formatter={formatCurrency}
              subtitle="Across upcoming schedule"
              icon={IndianRupee}
              tone="primary"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <section className="rounded-2xl border border-border/90 bg-white p-6 shadow-xs lg:col-span-2 dark:bg-[#17122b]">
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
                                ? "bg-rose-50 text-danger"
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
                            className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-heading transition-colors hover:bg-primary-light/40 hover:text-primary"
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

            {/* Category Breakdown */}
            <section className="rounded-2xl border border-border/90 bg-white p-6 shadow-xs dark:bg-[#17122b]">
              <h2 className="text-lg font-bold text-heading">Category Mix</h2>
              <p className="mt-0.5 text-xs text-muted">
                Distribution of upcoming events
              </p>

              {stats.categories.length === 0 ? (
                <p className="mt-6 text-sm text-muted">
                  No category data available yet.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {stats.categories.map((cat) => (
                    <div key={cat.name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-heading">
                          {cat.name}
                        </span>
                        <span className="text-muted">
                          {cat.count} ({cat.percent}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-[#231c42]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-500"
                          style={{ width: `${cat.percent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
