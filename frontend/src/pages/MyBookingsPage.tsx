import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Ticket } from "lucide-react";
import toast from "react-hot-toast";

import BookingCard from "../components/bookings/BookingCard";
import CancelBookingModal from "../components/bookings/CancelBookingModal";
import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { useBookings } from "../hooks/useBookings";
import type { BookingWithEvent } from "../types/booking.types";
import { getErrorMessage } from "../utils/getErrorMessage";

type FilterTab = "ALL" | "CONFIRMED" | "CANCELLED";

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
    const confirmed = bookings.filter((b) => b.status === "CONFIRMED").length;
    const cancelled = bookings.filter((b) => b.status === "CANCELLED").length;
    return {
      all: bookings.length,
      confirmed,
      cancelled,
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
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-heading">
            My Bookings
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Track your confirmed tickets, past reservations, and cancellations.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-dark"
        >
          <Ticket size={16} aria-hidden="true" />
          Explore Events
        </Link>
      </div>

      {/* Summary & Filter Tabs */}
      {!isLoading && !error && bookings.length > 0 && (
        <div className="mt-7 flex flex-wrap items-center gap-2 border-b border-border pb-4">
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
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === tab.key
                  ? "bg-primary text-white shadow-2xs"
                  : "bg-white text-muted ring-1 ring-border hover:bg-slate-50 hover:text-heading"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <div className="mt-6">
        {isLoading ? (
          <LoadingSpinner message="Loading your bookings..." />
        ) : error ? (
          <div className="space-y-4">
            <ErrorMessage message={error} />
            <Button variant="secondary" onClick={() => void fetchBookings()}>
              <RefreshCw size={16} aria-hidden="true" />
              Try Again
            </Button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="space-y-4">
            <EmptyState
              title="No bookings yet"
              description="Once you reserve tickets for an upcoming event, your booking details will appear here."
            />
          </div>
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
