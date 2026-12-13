import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import MyBookingsPage from "./MyBookingsPage";
import * as bookingService from "../services/booking.service";
import type { BookingWithEvent } from "../types/booking.types";

vi.mock("../services/booking.service", () => ({
  bookTickets: vi.fn(),
  getMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
}));

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const futureDate = new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString();

const mockBookings: BookingWithEvent[] = [
  {
    id: "bkg-1",
    userId: "u1",
    eventId: "evt-1",
    tickets: 2,
    totalPrice: 2000,
    bookedAt: new Date().toISOString(),
    status: "CONFIRMED",
    canCancel: true,
    event: {
      id: "evt-1",
      eventCode: "SUMMIT-1",
      name: "Cloud Native Day",
      venue: "Pune Tech Park",
      category: "Technology",
      eventDate: futureDate,
      ticketPrice: 1000,
      seatsAvailable: 40,
    },
  },
  {
    id: "bkg-2",
    userId: "u1",
    eventId: "evt-2",
    tickets: 1,
    totalPrice: 500,
    bookedAt: new Date().toISOString(),
    status: "CANCELLED",
    cancelledAt: new Date().toISOString(),
    canCancel: false,
    event: {
      id: "evt-2",
      eventCode: "ART-2",
      name: "Modern Art Showcase",
      venue: "Delhi Gallery",
      category: "Art",
      eventDate: futureDate,
      ticketPrice: 500,
      seatsAvailable: 12,
    },
  },
];

const renderPage = () =>
  render(
    <MemoryRouter>
      <MyBookingsPage />
    </MemoryRouter>
  );

describe("MyBookingsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders user bookings and supports filtering by status", async () => {
    const user = userEvent.setup();
    vi.mocked(bookingService.getMyBookings).mockResolvedValue(mockBookings);

    renderPage();

    await waitFor(() => {
      expect(screen.getByText("Cloud Native Day")).toBeInTheDocument();
    });

    expect(screen.getByText("Modern Art Showcase")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Confirmed/i }));

    expect(screen.getByText("Cloud Native Day")).toBeInTheDocument();
    expect(screen.queryByText("Modern Art Showcase")).not.toBeInTheDocument();
  });

  it("renders empty state when user has no bookings", async () => {
    vi.mocked(bookingService.getMyBookings).mockResolvedValue([]);

    renderPage();

    await waitFor(() => {
      expect(screen.getByText("No bookings yet")).toBeInTheDocument();
    });
  });

  it("allows cancelling a confirmed upcoming booking via confirmation modal", async () => {
    const user = userEvent.setup();
    vi.mocked(bookingService.getMyBookings).mockResolvedValue(mockBookings);
    vi.mocked(bookingService.cancelBooking).mockResolvedValue({
      ...mockBookings[0],
      status: "CANCELLED",
      cancelledAt: new Date().toISOString(),
      canCancel: false,
      remainingSeats: 42,
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText("Cloud Native Day")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Cancel Booking" }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Confirm Cancellation" })
    );

    await waitFor(() => {
      expect(bookingService.cancelBooking).toHaveBeenCalledWith("bkg-1");
    });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    expect(
      screen.queryByRole("button", { name: "Cancel Booking" })
    ).not.toBeInTheDocument();
  });
});
