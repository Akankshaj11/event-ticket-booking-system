import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import SavedEventsPage from "./SavedEventsPage";
import * as recommendationService from "../services/recommendation.service";
import * as bookingService from "../services/booking.service";
import type { Event } from "../types/event.types";

vi.mock("../services/recommendation.service", () => ({
  getSavedEvents: vi.fn(),
  getUserInteractions: vi.fn().mockResolvedValue({
    savedEventIds: [],
    feedback: {},
    preferences: {
      preferredCategories: [],
      savedEventIds: [],
    },
  }),
  unsaveEvent: vi.fn(),
  submitEventFeedback: vi.fn(),
  clearEventFeedback: vi.fn(),
}));

vi.mock("../services/booking.service", () => ({
  bookTickets: vi.fn(),
}));

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

const mockSavedEvents: Event[] = [
  {
    id: "evt-saved-1",
    eventCode: "AI-2027",
    name: "Pune AI Builders Night",
    venue: "Pune Tech Hub",
    category: "Technology",
    eventDate: futureDate,
    ticketPrice: 799,
    seatsAvailable: 20,
  },
  {
    id: "evt-saved-2",
    eventCode: "FREE-101",
    name: "Open Source Meetup",
    venue: "Bengaluru Studio",
    category: "Networking",
    eventDate: futureDate,
    ticketPrice: 0,
    seatsAvailable: 35,
  },
];

describe("SavedEventsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders saved events and allows removing a bookmark", async () => {
    const user = userEvent.setup();
    vi.mocked(recommendationService.getSavedEvents).mockResolvedValue(
      mockSavedEvents
    );
    vi.mocked(recommendationService.unsaveEvent).mockResolvedValue({
      savedEventIds: ["evt-saved-2"],
    });

    render(
      <MemoryRouter>
        <SavedEventsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Pune AI Builders Night")).toBeInTheDocument();
    });
    expect(screen.getByText("Open Source Meetup")).toBeInTheDocument();
    expect(screen.getByText("2 saved")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: "Remove Pune AI Builders Night from saved events",
      })
    );

    await waitFor(() => {
      expect(recommendationService.unsaveEvent).toHaveBeenCalledWith(
        "evt-saved-1"
      );
    });
    expect(
      screen.queryByText("Pune AI Builders Night")
    ).not.toBeInTheDocument();
    expect(screen.getByText("1 saved")).toBeInTheDocument();
  });

  it("renders empty state when user has no saved events", async () => {
    vi.mocked(recommendationService.getSavedEvents).mockResolvedValue([]);

    render(
      <MemoryRouter>
        <SavedEventsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("No saved events yet")).toBeInTheDocument();
    });
    expect(
      screen.getByRole("link", { name: /Browse Events/i })
    ).toHaveAttribute("href", "/");
  });

  it("opens quick booking modal and hides promo code UI for free saved events", async () => {
    const user = userEvent.setup();
    vi.mocked(recommendationService.getSavedEvents).mockResolvedValue(
      mockSavedEvents
    );
    vi.mocked(bookingService.bookTickets).mockResolvedValue({
      id: "bk-1",
      userId: "u1",
      eventId: "evt-saved-2",
      tickets: 1,
      totalPrice: 0,
      bookedAt: new Date().toISOString(),
      status: "CONFIRMED",
      remainingSeats: 34,
    });

    render(
      <MemoryRouter>
        <SavedEventsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Open Source Meetup")).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: "Open Source Meetup" })
    );

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Event Information")).toBeInTheDocument();
    expect(within(dialog).getByText("Open Source Meetup")).toBeInTheDocument();
    expect(
      within(dialog).queryByLabelText("Promo code")
    ).not.toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: "Confirm Booking" })
    );

    await waitFor(() => {
      expect(bookingService.bookTickets).toHaveBeenCalledWith(
        "evt-saved-2",
        1
      );
    });
  });
});
