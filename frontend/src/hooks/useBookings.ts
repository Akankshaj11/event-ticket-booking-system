import { useCallback, useState } from "react";

import {
  cancelBooking,
  getMyBookings,
} from "../services/booking.service";
import type { BookingWithEvent } from "../types/booking.types";
import { getErrorMessage } from "../utils/getErrorMessage";

export const useBookings = () => {
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await getMyBookings();
      setBookings(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const cancelUserBooking = useCallback(
    async (bookingId: string): Promise<void> => {
      setIsCancelling(true);

      try {
        const updated = await cancelBooking(bookingId);

        setBookings((prev) =>
          prev.map((item) => {
            if (item.id !== bookingId) {
              return item;
            }

            return {
              ...item,
              status: updated.status,
              cancelledAt: updated.cancelledAt,
              canCancel: false,
              event:
                item.event && typeof updated.remainingSeats === "number"
                  ? { ...item.event, seatsAvailable: updated.remainingSeats }
                  : item.event,
            };
          })
        );
      } finally {
        setIsCancelling(false);
      }
    },
    []
  );

  return {
    bookings,
    isLoading,
    isCancelling,
    error,
    fetchBookings,
    cancelUserBooking,
  };
};
