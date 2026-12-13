import { CheckCircle2, XCircle } from "lucide-react";

import type { BookingStatus as BookingStatusType } from "../../types/booking.types";

interface BookingStatusProps {
  status: BookingStatusType;
}

export default function BookingStatus({ status }: BookingStatusProps) {
  const isConfirmed = status === "CONFIRMED";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        isConfirmed
          ? "bg-emerald-50 text-success ring-1 ring-emerald-200/80"
          : "bg-slate-100 text-muted ring-1 ring-slate-200"
      }`}
    >
      {isConfirmed ? (
        <CheckCircle2 size={14} aria-hidden="true" />
      ) : (
        <XCircle size={14} aria-hidden="true" />
      )}
      {isConfirmed ? "Confirmed" : "Cancelled"}
    </span>
  );
}
