import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Ticket } from "lucide-react";
import toast from "react-hot-toast";

import BookingCard from "../components/bookings/BookingCard";
import CancelBookingModal from "../components/bookings/CancelBookingModal";
import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";
import { useBookings } from "../hooks/useBookings";
import type { BookingWithEvent } from "../types/booking.types";
import { formatCurrency } from "../utils/formatCurrency";
import { getErrorMessage } from "../utils/getErrorMessage";

type FilterTab = "ALL" | "CONFIRMED" | "CANCELLED";

function BookingSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-white p-6 shadow-xs dark:bg-[#17122b]">
      <div className="flex justify-between">
        <div className="h-6 w-28 rounded-lg animate-shimmer" />
        <div className="h-6 w-20 rounded-full animate-shimmer" />
      </div>
      <div className="mt-4 h-6 w-2/3 rounded animate-shimmer" />
      <div className="mt-4 space-y-2">
        <div className="h-4 w-1/2 rounded animate-shimmer" />
        <div className="h-4 w-1/3 rounded animate-shimmer" />
      </div>
      <div className="mt-5 h-16 rounded-xl animate-shimmer" />
    </div>
  );
}

export default function MyBookingsPage() {
  const {
    bookings,
    isLoading,
    isCancelling,
    error,
    fetchBookings,
    cancelUserBooking,
  } = useBookings();

  const [activeTab, setActiveTab] = useState<FilterTab>("ALL");
  const [bookingToCancel, setBookingToCancel] =
    useState<BookingWithEvent | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    void fetchBookings();
  }, [fetchBookings]);

  const counts = useMemo(() => {
    const confirmedList = bookings.filter((b) => b.status === "CONFIRMED");
    const cancelled = bookings.filter((b) => b.status === "CANCELLED").length;
    const confirmedSpend = confirmedList.reduce(
      (sum, item) => sum + item.totalPrice,
      0
    );

    return {
      all: bookings.length,
      confirmed: confirmedList.length,
      cancelled,
      confirmedSpend,
    };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    if (activeTab === "ALL") return bookings;
    return bookings.filter((b) => b.status === activeTab);
  }, [bookings, activeTab]);

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;
    setCancelError(null);

    try {
      await cancelUserBooking(bookingToCancel.id);
      toast.success("Booking cancelled and seats released.");
      setBookingToCancel(null);
    } catch (err) {
      setCancelError(getErrorMessage(err));
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="animate-slide-up relative overflow-hidden rounded-3xl bg-gradient-to-br from-spotlight via-[#231546] to-[#3a1242] p-6 text-white shadow-xl shadow-violet-950/15 sm:flex sm:items-center sm:justify-between sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 right-8 h-48 w-48 rounded-full bg-rose-500/20 blur-3xl"
        />
        <div className="relative">
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            My Bookings
          </h1>
          <p className="mt-1.5 text-sm text-violet-200/85">
            Track your confirmed passes, upcoming experiences, and
            cancellations.
          </p>
        </div>

        <Link
          to="/"
          className="relative mt-4 inline-flex w-fit items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98] sm:mt-0"
        >
          <Ticket size={16} aria-hidden="true" />
          Explore Events
        </Link>
      </div>

      {/* Summary & Filter Tabs */}
      {!isLoading && !error && bookings.length > 0 && (
        <div className="mt-6 flex flex-col justify-between gap-4 border-b border-border pb-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "ALL", label: `All (${counts.all})` },
                { key: "CONFIRMED", label: `Confirmed (${counts.confirmed})` },
                { key: "CANCELLED", label: `Cancelled (${counts.cancelled})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition-all active:scale-95 ${
                  activeTab === tab.key
                    ? "bg-gradient-to-r from-primary to-accent text-white shadow-sm"
                    : "bg-white text-muted ring-1 ring-border hover:bg-primary-light/40 hover:text-heading dark:bg-[#17122b]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="text-sm text-muted">
            Active booking total:{" "}
            <span className="font-bold text-heading">
              {formatCurrency(counts.confirmedSpend)}
            </span>
          </div>
        </div>
      )}

      <div className="mt-6">
        {isLoading ? (
          <div
            aria-label="Loading your bookings"
            className="grid grid-cols-1 gap-6 md:grid-cols-2"
          >
            <BookingSkeleton />
            <BookingSkeleton />
          </div>
        ) : error ? (
          <div className="space-y-4">
            <ErrorMessage message={error} />
            <Button variant="secondary" onClick={() => void fetchBookings()}>
              <RefreshCw size={16} aria-hidden="true" />
              Try Again
            </Button>
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            description="Once you reserve tickets for an upcoming event, your booking details will appear here."
          />
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            title={`No ${activeTab.toLowerCase()} bookings`}
            description="Switch tabs to view your other bookings."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {filteredBookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onRequestCancel={(selected) => {
                  setCancelError(null);
                  setBookingToCancel(selected);
                }}
              />
            ))}
          </div>
        )}
      </div>

      <CancelBookingModal
        booking={bookingToCancel}
        isSubmitting={isCancelling}
        error={cancelError}
        onConfirm={handleConfirmCancel}
        onClose={() => {
          if (!isCancelling) {
            setCancelError(null);
            setBookingToCancel(null);
          }
        }}
      />
    </section>
  );
}
