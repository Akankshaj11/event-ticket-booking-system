import { useEffect, useState, type FormEvent } from "react";
import { PlusCircle, X } from "lucide-react";

import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage";
import Input from "../common/Input";
import type { Event } from "../../types/event.types";

interface AddSeatsModalProps {
  event: Event | null;
  isSubmitting: boolean;
  error: string | null;
  onConfirm: (eventId: string, seats: number) => Promise<void> | void;
  onClose: () => void;
}

export default function AddSeatsModal({
  event,
  isSubmitting,
  error,
  onConfirm,
  onClose,
}: AddSeatsModalProps) {
  const [seatsInput, setSeatsInput] = useState("10");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!event) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [event, isSubmitting, onClose]);

  if (!event) {
    return null;
  }

  const parsedSeats = Number(seatsInput);
  const previewTotal =
    Number.isInteger(parsedSeats) && parsedSeats > 0
      ? event.seatsAvailable + parsedSeats
      : event.seatsAvailable;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setValidationError(null);

    if (
      seatsInput.trim() === "" ||
      !Number.isInteger(parsedSeats) ||
      parsedSeats < 1
    ) {
      setValidationError("Enter a whole number of at least 1 seat");
      return;
    }

    await onConfirm(event.id, parsedSeats);
  };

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
        aria-labelledby="add-seats-title"
        className="w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-2xl animate-scale-in dark:bg-[#17122b]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary-light p-2.5 text-primary">
              <PlusCircle size={22} aria-hidden="true" />
            </div>
            <div>
              <h2
                id="add-seats-title"
                className="text-lg font-bold text-heading"
              >
                Add Seats
              </h2>
              <p className="text-xs text-muted">{event.name}</p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close add seats dialog"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-slate-100 hover:text-heading"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-border bg-slate-50 px-4 py-3 text-sm dark:bg-[#120e22]">
            <span className="text-muted">Current available seats</span>
            <span className="font-bold text-heading">
              {event.seatsAvailable}
            </span>
          </div>

          <Input
            label="Additional seats"
            name="seats"
            type="number"
            min="1"
            step="1"
            value={seatsInput}
            error={validationError ?? undefined}
            onChange={(e) => {
              setSeatsInput(e.target.value);
              if (validationError) setValidationError(null);
            }}
          />

          <div className="flex items-center justify-between rounded-xl bg-primary-light/60 px-4 py-2.5 text-sm">
            <span className="font-medium text-primary">New seat total</span>
            <span className="font-bold text-primary">{previewTotal}</span>
          </div>

          {error && <ErrorMessage message={error} />}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting}
              loadingText="Adding..."
            >
              Add Seats
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
