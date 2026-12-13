import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import BookingCard from "./BookingCard";
import type { BookingWithEvent } from "../../types/booking.types";

const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const baseBooking: BookingWithEvent = {
  id: "bkg-1",
  userId: "user-1",
  eventId: "evt-1",
  tickets: 2,
  totalPrice: 2998,
  bookedAt: new Date().toISOString(),
  status: "CONFIRMED",
  canCancel: true,
  event: {
    id: "evt-1",
    eventCode: "TECH-2026",
    name: "React India Summit",
    venue: "Bengaluru Convention Centre",
    category: "Technology",
    eventDate: futureDate,
    ticketPrice: 1499,
    seatsAvailable: 18,
  },
};

describe("BookingCard", () => {
  it("renders event details, ticket count, formatted total price, and confirmed status", () => {
    render(<BookingCard booking={baseBooking} onRequestCancel={vi.fn()} />);

    expect(screen.getByText("React India Summit")).toBeInTheDocument();
    expect(screen.getByText("TECH-2026")).toBeInTheDocument();
    expect(screen.getByText("Bengaluru Convention Centre")).toBeInTheDocument();
    expect(screen.getByText("2 tickets")).toBeInTheDocument();
    expect(screen.getByText("₹2,998.00")).toBeInTheDocument();
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cancel Booking" })
    ).toBeInTheDocument();
  });

  it("invokes onRequestCancel when Cancel Booking button is clicked", async () => {
    const user = userEvent.setup();
    const onRequestCancel = vi.fn();

    render(
      <BookingCard booking={baseBooking} onRequestCancel={onRequestCancel} />
    );

    await user.click(screen.getByRole("button", { name: "Cancel Booking" }));

    expect(onRequestCancel).toHaveBeenCalledWith(baseBooking);
  });

  it("hides Cancel Booking button when booking is already cancelled", () => {
    render(
      <BookingCard
        booking={{
          ...baseBooking,
          status: "CANCELLED",
          cancelledAt: new Date().toISOString(),
          canCancel: false,
        }}
        onRequestCancel={vi.fn()}
      />
    );

    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cancel Booking" })
    ).not.toBeInTheDocument();
  });

  it("hides Cancel Booking button when event has already started", () => {
    render(
      <BookingCard
        booking={{
          ...baseBooking,
          canCancel: false,
          event: {
            ...baseBooking.event!,
            eventDate: pastDate,
          },
        }}
        onRequestCancel={vi.fn()}
      />
    );

    expect(
      screen.queryByRole("button", { name: "Cancel Booking" })
    ).not.toBeInTheDocument();
  });

  it("renders gracefully when associated event data is missing", () => {
    render(
      <BookingCard
        booking={{
          ...baseBooking,
          event: null,
          canCancel: false,
        }}
        onRequestCancel={vi.fn()}
      />
    );

    expect(
      screen.getByText("Event details unavailable")
    ).toBeInTheDocument();
    expect(screen.getByText("₹2,998.00")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cancel Booking" })
    ).not.toBeInTheDocument();
  });
});
