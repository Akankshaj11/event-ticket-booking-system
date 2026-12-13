import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage";
import type { Event } from "../../types/event.types";

interface DeleteEventModalProps {
  event: Event | null;
  isSubmitting: boolean;
  error: string | null;
  onConfirm: (eventId: string) => Promise<void> | void;
  onClose: () => void;
}

export default function DeleteEventModal({
  event,
  isSubmitting,
  error,
  onConfirm,
  onClose,
}: DeleteEventModalProps) {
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
        aria-labelledby="delete-event-title"
        className="w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-2xl animate-scale-in dark:bg-[#17122b]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-red-50 p-2.5 text-danger">
              <AlertTriangle size={22} aria-hidden="true" />
            </div>
            <h2
              id="delete-event-title"
              className="text-lg font-bold text-heading"
            >
              Delete Event
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close delete event dialog"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-slate-100 hover:text-heading"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted">
          Are you sure you want to permanently delete{" "}
          <span className="font-semibold text-heading">{event.name}</span> (
          <span className="font-mono text-xs">{event.eventCode}</span>)? Events
          with existing booking records cannot be deleted.
        </p>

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
            Cancel
          </Button>
          <Button
            variant="danger"
            isLoading={isSubmitting}
            loadingText="Deleting..."
            onClick={() => void onConfirm(event.id)}
          >
            Delete Event
          </Button>
        </div>
      </div>
    </div>
  );
}
