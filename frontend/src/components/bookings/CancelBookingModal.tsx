import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage";
import type { BookingWithEvent } from "../../types/booking.types";
import { formatCurrency } from "../../utils/formatCurrency";

interface CancelBookingModalProps {
  booking: BookingWithEvent | null;
  isSubmitting: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

export default function CancelBookingModal({
  booking,
  isSubmitting,
  error,
  onConfirm,
  onClose,
}: CancelBookingModalProps) {
  useEffect(() => {
    if (!booking) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [booking, isSubmitting, onClose]);

  if (!booking) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs animate-fade-in"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-booking-title"
        className="w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-2xl animate-scale-in dark:bg-[#17122b]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-red-50 p-2.5 text-danger dark:bg-rose-950/60 dark:text-rose-300">
              <AlertTriangle size={22} aria-hidden="true" />
            </div>
            <h2
              id="cancel-booking-title"
              className="text-lg font-bold text-heading"
            >
              Cancel Booking
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close cancellation dialog"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-slate-100 hover:text-heading dark:hover:bg-[#231c42]"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted">
          Are you sure you want to cancel your booking for{" "}
          <span className="font-semibold text-heading">
            {booking.event?.name ?? "this event"}
          </span>
          ? This will release{" "}
          <span className="font-semibold text-heading">
            {booking.tickets} {booking.tickets === 1 ? "seat" : "seats"}
          </span>{" "}
          back to availability and cannot be undone.
        </p>

        <div className="mt-4 rounded-xl border border-border bg-slate-50 px-4 py-3 text-sm dark:bg-[#120e22]">
          <div className="flex items-center justify-between">
            <span className="text-muted">Booking Value</span>
            <span className="font-bold text-heading">
              {booking.totalPrice === 0
                ? "Free"
                : formatCurrency(booking.totalPrice)}
            </span>
          </div>
        </div>

        {error && (
          <div className="mt-4">
            <ErrorMessage message={error} />
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Keep Booking
          </Button>
          <Button
            variant="danger"
            isLoading={isSubmitting}
            loadingText="Cancelling..."
            onClick={onConfirm}
          >
            Confirm Cancellation
          </Button>
        </div>
      </div>
    </div>
  );
}
