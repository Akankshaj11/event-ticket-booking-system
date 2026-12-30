import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Search, Ticket, X } from "lucide-react";
import toast from "react-hot-toast";

import BookingCard from "../components/bookings/BookingCard";
import BookingDetailsModal from "../components/bookings/BookingDetailsModal";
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
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBooking, setSelectedBooking] =
    useState<BookingWithEvent | null>(null);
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
    const query = searchQuery.trim().toLowerCase();

    return bookings.filter((booking) => {
      if (activeTab !== "ALL" && booking.status !== activeTab) {
        return false;
      }

      if (!query) return true;

      const haystack = [
        booking.id,
        booking.status,
        booking.promoCode,
        booking.event?.name,
        booking.event?.venue,
        booking.event?.category,
        booking.event?.eventCode,
      ]
        .filter((value): value is string => Boolean(value))
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [bookings, activeTab, searchQuery]);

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
    <section className="mx-auto max-w-[1440px] px-6 py-6 sm:px-10 sm:py-8 lg:px-16">
      <div className="animate-slide-up relative overflow-hidden rounded-3xl bg-linear-to-br from-spotlight via-[#231546] to-[#3a1242] p-6 text-white shadow-xl shadow-violet-950/15 sm:flex sm:items-center sm:justify-between sm:p-8">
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
          className="relative mt-4 inline-flex w-fit items-center gap-2 rounded-xl bg-linear-to-r from-primary to-accent px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98] sm:mt-0"
        >
          <Ticket size={16} aria-hidden="true" />
          Explore Events
        </Link>
      </div>

      {/* Search, Summary & Filter Tabs */}
      {!isLoading && !error && bookings.length > 0 && (
        <div className="mt-6 space-y-4 border-b border-border pb-4">
          <div className="relative">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search bookings"
              placeholder="Search bookings by event name, venue, category, code, promo, or booking ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl border border-border bg-white py-3 pr-11 pl-11 text-sm text-heading shadow-2xs outline-none transition-all placeholder:text-slate-400 focus:border-primary focus:ring-3 focus:ring-primary/15 dark:bg-[#17122b] dark:placeholder:text-slate-500"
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

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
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
                      ? "bg-linear-to-r from-primary to-accent text-white shadow-sm"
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
          <div className="space-y-4">
            <EmptyState
              title={
                searchQuery.trim()
                  ? "No bookings match your search"
                  : `No ${activeTab.toLowerCase()} bookings`
              }
              description={
                searchQuery.trim()
                  ? "Try clearing your search or checking a different status tab."
                  : "Switch tabs to view your other bookings."
              }
            />
            {searchQuery.trim() && (
              <div className="flex justify-center">
                <Button variant="secondary" onClick={() => setSearchQuery("")}>
                  Clear Search
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {filteredBookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onSelect={(selected) => setSelectedBooking(selected)}
                onRequestCancel={(selected) => {
                  setCancelError(null);
                  setBookingToCancel(selected);
                }}
              />
            ))}
          </div>
        )}
      </div>

      <BookingDetailsModal
        key={selectedBooking?.id ?? "closed"}
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
        onRequestCancel={(selected) => {
          setSelectedBooking(null);
          setCancelError(null);
          setBookingToCancel(selected);
        }}
      />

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
