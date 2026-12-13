import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import HomePage from "./HomePage";
import { AuthContext, type AuthContextType } from "../context/AuthContext";
import * as eventService from "../services/event.service";
import * as bookingService from "../services/booking.service";
import type { Event } from "../types/event.types";

vi.mock("../services/event.service", () => ({
  getUpcomingEvents: vi.fn(),
  searchEvents: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
  addSeats: vi.fn(),
}));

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

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

const mockEvents: Event[] = [
  {
    id: "evt-1",
    eventCode: "TECH-2026",
    name: "React India Summit",
    venue: "Bengaluru Convention Centre",
    category: "Technology",
    eventDate: futureDate,
    ticketPrice: 1499,
    seatsAvailable: 25,
  },
  {
    id: "evt-2",
    eventCode: "MUS-2026",
    name: "Indie Acoustic Night",
    venue: "Mumbai Amphitheatre",
    category: "Music",
    eventDate: futureDate,
    ticketPrice: 799,
    seatsAvailable: 0,
  },
  {
    id: "evt-3",
    eventCode: "FREE-101",
    name: "Community Design Meetup",
    venue: "Pune Studio Hub",
    category: "Design",
    eventDate: futureDate,
    ticketPrice: 0,
    seatsAvailable: 40,
  },
];

const createAuthValue = (
  overrides: Partial<AuthContextType> = {}
): AuthContextType => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  refreshUser: vi.fn(),
  ...overrides,
});

const renderHomePage = (authOverrides: Partial<AuthContextType> = {}) =>
  render(
    <AuthContext.Provider value={createAuthValue(authOverrides)}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </AuthContext.Provider>
  );

const authedState: Partial<AuthContextType> = {
  isAuthenticated: true,
  token: "jwt-token",
  user: {
    id: "u1",
    name: "Priya",
    email: "priya@example.com",
    role: "USER",
  },
};

describe("HomePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders guest landing view without calling protected events endpoint", () => {
    renderHomePage({ isAuthenticated: false });

    expect(
      screen.getByRole("heading", { name: /Your next experience/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Get Started/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Sign In/i })).toBeInTheDocument();
    expect(eventService.getUpcomingEvents).not.toHaveBeenCalled();
  });

  it("loads and displays upcoming events with a single unified search field", async () => {
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("React India Summit")).toBeInTheDocument();
    });

    expect(screen.getByText("Indie Acoustic Night")).toBeInTheDocument();
    expect(screen.getByText("₹1,499.00")).toBeInTheDocument();
    expect(screen.getByText("25 seats left")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sold Out" })).toBeDisabled();

    // Only one unified search input should be visible (not separate name/venue/category inputs)
    expect(
      screen.getByRole("searchbox", { name: /Search events/i })
    ).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Filter by venue...")).not.toBeInTheDocument();
  });

  it("filters events by name, venue, category, or code using the single search box", async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("React India Summit")).toBeInTheDocument();
    });

    const searchInput = screen.getByRole("searchbox", {
      name: /Search events/i,
    });

    // Search by venue
    await user.type(searchInput, "Mumbai");
    expect(screen.getByText("Indie Acoustic Night")).toBeInTheDocument();
    expect(screen.queryByText("React India Summit")).not.toBeInTheDocument();

    // Clear and search by event code
    await user.clear(searchInput);
    await user.type(searchInput, "FREE-101");
    expect(screen.getByText("Community Design Meetup")).toBeInTheDocument();
    expect(screen.queryByText("Indie Acoustic Night")).not.toBeInTheDocument();
  });

  it("supports convenient category pills and popover price/availability filters", async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("React India Summit")).toBeInTheDocument();
    });

    // Click category pill
    await user.click(screen.getByRole("button", { name: "Music" }));
    expect(screen.getByText("Indie Acoustic Night")).toBeInTheDocument();
    expect(screen.queryByText("React India Summit")).not.toBeInTheDocument();

    // Reset back to All Events
    await user.click(screen.getByRole("button", { name: "All Events" }));
    expect(screen.getByText("React India Summit")).toBeInTheDocument();

    // Open convenient Filters popover and choose Free preset
    await user.click(screen.getByRole("button", { name: /Filters/i }));
    const popover = screen.getByRole("region", { name: /Event filters/i });

    await user.click(within(popover).getByRole("button", { name: "Free" }));
    expect(screen.getByText("Community Design Meetup")).toBeInTheDocument();
    expect(screen.queryByText("React India Summit")).not.toBeInTheDocument();
  });

  it("opens booking modal, calculates total price, books tickets, and updates remaining seats", async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);
    vi.mocked(bookingService.bookTickets).mockResolvedValue({
      id: "bkg-1",
      userId: "u1",
      eventId: "evt-1",
      tickets: 2,
      totalPrice: 2998,
      bookedAt: new Date().toISOString(),
      status: "CONFIRMED",
      remainingSeats: 23,
    });

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("React India Summit")).toBeInTheDocument();
    });

    const bookButtons = screen.getAllByRole("button", { name: "Book Tickets" });
    await user.click(bookButtons[0]);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getAllByText("₹1,499.00").length).toBeGreaterThan(0);

    await user.click(
      within(dialog).getByRole("button", { name: "Increase tickets" })
    );

    expect(within(dialog).getByText("₹2,998.00")).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: "Confirm Booking" })
    );

    await waitFor(() => {
      expect(bookingService.bookTickets).toHaveBeenCalledWith("evt-1", 2);
    });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    expect(screen.getByText("23 seats left")).toBeInTheDocument();
  });

  it("sorts events by price and clears active filters cleanly", async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("React India Summit")).toBeInTheDocument();
    });

    await user.selectOptions(
      screen.getByLabelText("Sort events"),
      "PRICE_ASC"
    );

    const headings = screen.getAllByRole("heading", { level: 2 });
    expect(headings[0]).toHaveTextContent("Community Design Meetup");

    await user.click(screen.getByRole("button", { name: "Music" }));
    expect(screen.queryByText("React India Summit")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear all" }));
    expect(screen.getByText("React India Summit")).toBeInTheDocument();
  });

  it("supports quick ticket quantity presets in booking modal", async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("React India Summit")).toBeInTheDocument();
    });

    const bookButtons = screen.getAllByRole("button", { name: "Book Tickets" });
    await user.click(bookButtons[0]);

    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "2 seats" }));

    expect(within(dialog).getByText("₹2,998.00")).toBeInTheDocument();
  });
});
