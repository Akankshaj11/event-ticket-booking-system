import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import HomePage from "./HomePage";
import { AuthContext, type AuthContextType } from "../context/AuthContext";
import * as eventService from "../services/event.service";
import * as bookingService from "../services/booking.service";
import * as recommendationService from "../services/recommendation.service";
import type { Event } from "../types/event.types";

vi.mock("../services/event.service", () => ({
  getUpcomingEvents: vi.fn(),
  searchEvents: vi.fn(),
  discoverEvents: vi.fn(),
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

vi.mock("../services/recommendation.service", () => ({
  getRecommendations: vi.fn().mockResolvedValue({
    weightsUsed: { content: 1, semantic: 0, collaborative: 0 },
    activeTechniques: ["content_based"],
    dataSignals: {
      bookingsCount: 0,
      savedCount: 0,
      likesCount: 0,
      dislikesCount: 0,
      searchesCount: 0,
      similarUsersCount: 0,
      hasExplicitPreferences: false,
      semanticMode: "none",
    },
    isColdStart: true,
    recommendations: [],
  }),
  getUserInteractions: vi.fn().mockResolvedValue({
    savedEventIds: [],
    feedback: {},
    preferences: {
      preferredCategories: [],
      savedEventIds: [],
    },
  }),
  updatePreferences: vi.fn(),
  saveEvent: vi.fn(),
  unsaveEvent: vi.fn(),
  submitEventFeedback: vi.fn(),
  clearEventFeedback: vi.fn(),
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
      expect(
        screen.getByRole("heading", { name: "Set an Event Reminder" })
      ).toBeInTheDocument();
    });

    const reminderDialog = screen.getByRole("dialog");
    expect(reminderDialog).toHaveTextContent("Booking Confirmed");
    expect(reminderDialog).toHaveTextContent("React India Summit");
    expect(
      within(reminderDialog).getByRole("link", {
        name: /Add to Google Calendar/i,
      })
    ).toHaveAttribute(
      "href",
      expect.stringContaining("https://calendar.google.com/calendar/render")
    );
    expect(
      within(reminderDialog).getByRole("button", {
        name: /Download Calendar Reminder/i,
      })
    ).toBeInTheDocument();
    expect(
      within(reminderDialog).getByRole("link", { name: "View My Bookings" })
    ).toHaveAttribute("href", "/my-bookings");

    await user.click(
      within(reminderDialog).getByRole("button", { name: "1 hour before" })
    );
    await user.click(within(reminderDialog).getByRole("button", { name: "Done" }));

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

  it("opens event information modal when clicking an event card (including sold-out events)", async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("Indie Acoustic Night")).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: "Indie Acoustic Night" })
    );

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Event Information")).toBeInTheDocument();
    expect(within(dialog).getByText("MUS-2026")).toBeInTheDocument();
    expect(within(dialog).getByText("Mumbai Amphitheatre")).toBeInTheDocument();
    expect(
      within(dialog).getByText(/This event is currently sold out/i)
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: "Confirm Booking" })
    ).not.toBeInTheDocument();
  });

  it("applies a valid promo code, updates total, and sends promoCode on booking", async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);
    vi.mocked(bookingService.bookTickets).mockResolvedValue({
      id: "bkg-promo",
      userId: "u1",
      eventId: "evt-1",
      tickets: 2,
      totalPrice: 2698.2,
      promoCode: "EVENTLY10",
      discountAmount: 299.8,
      bookedAt: new Date().toISOString(),
      status: "CONFIRMED",
      remainingSeats: 23,
    });

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("React India Summit")).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: "React India Summit" })
    );

    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "2 seats" }));

    const promoInput = within(dialog).getByLabelText("Promo code");
    await user.type(promoInput, "BADCODE");
    await user.click(within(dialog).getByRole("button", { name: "Apply" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "Invalid promo code"
    );

    await user.clear(promoInput);
    await user.type(promoInput, "evently10");
    await user.click(within(dialog).getByRole("button", { name: "Apply" }));

    expect(
      within(dialog).getByText("Code EVENTLY10 applied (10% off)")
    ).toBeInTheDocument();
    expect(within(dialog).getByText("−₹299.80")).toBeInTheDocument();
    expect(within(dialog).getByText("₹2,698.20")).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: "Confirm Booking" })
    );

    await waitFor(() => {
      expect(bookingService.bookTickets).toHaveBeenCalledWith(
        "evt-1",
        2,
        "EVENTLY10"
      );
    });
  });

  it("shows event discount and event-specific promo banner (use promo code save rs. [amount])", async () => {
    const user = userEvent.setup();
    const discountedEvent: Event = {
      id: "evt-offer",
      eventCode: "OFFER-2026",
      name: "Discounted Fest",
      venue: "Delhi Stadium",
      category: "Music",
      description: "Live acoustic performances under the stars.",
      eventDate: futureDate,
      ticketPrice: 1000,
      seatsAvailable: 30,
      discountPercent: 10,
      promoCode: "FEST150",
      promoDiscount: 150,
    };

    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue([
      discountedEvent,
    ]);
    vi.mocked(bookingService.bookTickets).mockResolvedValue({
      id: "bkg-offer",
      userId: "u1",
      eventId: "evt-offer",
      tickets: 1,
      totalPrice: 750,
      promoCode: "FEST150",
      discountAmount: 250,
      bookedAt: new Date().toISOString(),
      status: "CONFIRMED",
      remainingSeats: 29,
    });

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("Discounted Fest")).toBeInTheDocument();
    });

    expect(screen.getByText("10% OFF")).toBeInTheDocument();
    expect(screen.getByText("₹1,000.00")).toHaveClass("line-through");
    expect(screen.getByText("₹900.00")).toBeInTheDocument();
    const sticker = screen.getByLabelText("Use FEST150");
    expect(sticker).toBeInTheDocument();
    expect(sticker).toHaveTextContent("UseFEST150");

    await user.click(screen.getByRole("button", { name: "Discounted Fest" }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("About This Event")).toBeInTheDocument();
    expect(
      within(dialog).getByText("Live acoustic performances under the stars.")
    ).toBeInTheDocument();
    expect(dialog).toHaveTextContent(/Use promo code FEST150 save Rs\. 150/i);
    expect(within(dialog).getByText("Event Discount (10%)")).toBeInTheDocument();
    expect(within(dialog).getByText("−₹100.00")).toBeInTheDocument();
    expect(within(dialog).getAllByText("₹900.00")).toHaveLength(2);

    const applyButtons = within(dialog).getAllByRole("button", {
      name: "Apply",
    });
    await user.click(applyButtons[0]);

    expect(within(dialog).getByText("−₹150.00")).toBeInTheDocument();
    expect(within(dialog).getByText("₹750.00")).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: "Confirm Booking" })
    );

    await waitFor(() => {
      expect(bookingService.bookTickets).toHaveBeenCalledWith(
        "evt-offer",
        1,
        "FEST150"
      );
    });
  });

  it("toggles long event description with ...more and Show less", async () => {
    const user = userEvent.setup();
    const longDesc =
      "Experience an unforgettable evening filled with live music, interactive art installations, curated food stalls, and special guest performances lasting deep into the night.";

    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue([
      {
        id: "evt-long",
        eventCode: "LONG-2026",
        name: "Grand Cultural Night",
        venue: "Jaipur Grounds",
        category: "Culture",
        description: longDesc,
        eventDate: futureDate,
        ticketPrice: 500,
        seatsAvailable: 100,
      },
    ]);

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("Grand Cultural Night")).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: "Grand Cultural Night" })
    );

    const dialog = screen.getByRole("dialog");
    const descriptionText = within(dialog).getByText(longDesc);
    expect(descriptionText).toHaveClass("line-clamp-3");

    await user.click(within(dialog).getByRole("button", { name: "...more" }));
    expect(descriptionText).not.toHaveClass("line-clamp-3");

    await user.click(within(dialog).getByRole("button", { name: "Show less" }));
    expect(descriptionText).toHaveClass("line-clamp-3");
  });

  it("shows View on Map link without embedded Venue Map section when event has map location", async () => {
    const user = userEvent.setup();

    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue([
      {
        id: "evt-map",
        eventCode: "MAP-2026",
        name: "Harbour Live Show",
        venue: "Jio World Garden, Mumbai",
        venueLat: 19.0679,
        venueLng: 72.8685,
        venueMapUrl: "https://maps.google.com/?q=19.0679,72.8685",
        category: "Music",
        eventDate: futureDate,
        ticketPrice: 999,
        seatsAvailable: 40,
      },
    ]);

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("Harbour Live Show")).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: "Harbour Live Show" })
    );

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("link", { name: /View on Map/i })
    ).toHaveAttribute("href", "https://maps.google.com/?q=19.0679,72.8685");
    expect(within(dialog).queryByText("Venue Map")).not.toBeInTheDocument();
    expect(
      within(dialog).queryByTitle(
        "Map showing location of Jio World Garden, Mumbai"
      )
    ).not.toBeInTheDocument();
  });

  it("supports AI Event Discovery mode with summary banner, extracted filters, match badge, and clear action", async () => {
    const user = userEvent.setup();

    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);
    vi.mocked(eventService.discoverEvents).mockResolvedValue({
      query: "Find technology events in Pune this weekend under ₹1,000",
      searchMode: "atlas_vector",
      aiSummary: "Showing technology events in Pune under ₹1,000.",
      extractedFilters: {
        category: "Technology",
        venue: "Pune",
        maxPrice: 1000,
      },
      events: [
        {
          id: "evt-ai-1",
          eventCode: "AI-PUNE-1",
          name: "Pune AI Builders Meetup",
          venue: "Pune Tech Park",
          category: "Technology",
          eventDate: futureDate,
          ticketPrice: 799,
          seatsAvailable: 20,
          relevanceScore: 0.94,
        },
      ],
    });

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("React India Summit")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Ask AI/i }));

    expect(
      screen.getByLabelText("Ask AI to find events")
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: /Find technology events in Pune this weekend under ₹1,000/i,
      })
    );

    await waitFor(() => {
      expect(eventService.discoverEvents).toHaveBeenCalledWith(
        "Find technology events in Pune this weekend under ₹1,000"
      );
    });

    expect(
      screen.getByText("Showing technology events in Pune under ₹1,000.")
    ).toBeInTheDocument();
    expect(screen.getByText("Atlas Vector Search")).toBeInTheDocument();
    expect(screen.getByText("Category: Technology")).toBeInTheDocument();
    expect(screen.getByText("Venue: Pune")).toBeInTheDocument();
    expect(screen.getByText("94% match")).toBeInTheDocument();
    expect(screen.getByText("Pune AI Builders Meetup")).toBeInTheDocument();

    const summaryBanner = screen.getByRole("status", {
      name: "AI discovery results summary",
    });
    await user.click(
      within(summaryBanner).getByRole("button", { name: /Clear AI search/i })
    );

    expect(screen.getByText("React India Summit")).toBeInTheDocument();
    expect(
      screen.queryByText("Pune AI Builders Meetup")
    ).not.toBeInTheDocument();
  });

  it("shows an error message when AI Event Discovery fails", async () => {
    const user = userEvent.setup();

    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);
    vi.mocked(eventService.discoverEvents).mockRejectedValue(
      new Error("AI Event Discovery is not configured")
    );

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("React India Summit")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Ask AI/i }));
    await user.type(
      screen.getByLabelText("Ask AI to find events"),
      "AI events in Pune"
    );
    await user.click(screen.getByRole("button", { name: /^Discover$/i }));

    await waitFor(() => {
      expect(
        screen.getByText("AI Event Discovery is not configured")
      ).toBeInTheDocument();
    });
  });

  it("renders Recommended for You section, allows saving/liking events, and saves preferences", async () => {
    const user = userEvent.setup();

    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);
    vi.mocked(recommendationService.getRecommendations).mockResolvedValue({
      weightsUsed: { content: 0.4, semantic: 0.35, collaborative: 0.25 },
      activeTechniques: ["content_based", "semantic", "collaborative"],
      dataSignals: {
        bookingsCount: 1,
        savedCount: 0,
        likesCount: 1,
        dislikesCount: 0,
        searchesCount: 2,
        similarUsersCount: 2,
        hasExplicitPreferences: true,
        semanticMode: "embeddings",
      },
      isColdStart: false,
      recommendations: [
        {
          id: "evt-rec-1",
          eventCode: "REC-AI-1",
          name: "Pune Generative AI Night",
          venue: "Pune Innovation Hub",
          category: "Technology",
          eventDate: futureDate,
          ticketPrice: 799,
          seatsAvailable: 15,
          scoreBreakdown: {
            content: 0.9,
            semantic: 0.88,
            collaborative: 0.85,
            hybrid: 0.88,
          },
          reasons: ["Matches your interest in Technology"],
        },
      ],
    });
    vi.mocked(recommendationService.getUserInteractions).mockResolvedValue({
      savedEventIds: [],
      feedback: {},
      preferences: {
        preferredCategories: ["Technology"],
        preferredLocation: "Pune",
        maxBudget: 1000,
        savedEventIds: [],
      },
    });
    vi.mocked(recommendationService.saveEvent).mockResolvedValue({
      savedEventIds: ["evt-rec-1"],
    });
    vi.mocked(recommendationService.submitEventFeedback).mockResolvedValue({
      eventId: "evt-rec-1",
      sentiment: "LIKE",
    });
    vi.mocked(recommendationService.updatePreferences).mockResolvedValue({
      preferredCategories: ["Technology", "Design"],
      preferredLocation: "Pune",
      maxBudget: 1500,
      savedEventIds: [],
    });

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("Recommended for You")).toBeInTheDocument();
    });

    expect(screen.getByText("Content-Based")).toBeInTheDocument();
    expect(screen.getByText("Semantic")).toBeInTheDocument();
    expect(screen.getByText("Collaborative")).toBeInTheDocument();
    expect(screen.getByText("88% match")).toBeInTheDocument();
    expect(
      screen.getByText("• Matches your interest in Technology")
    ).toBeInTheDocument();

    // Save & Like inside recommendation card
    await user.click(
      screen.getByRole("button", { name: "Save Pune Generative AI Night" })
    );
    await waitFor(() => {
      expect(recommendationService.saveEvent).toHaveBeenCalledWith("evt-rec-1");
    });

    await user.click(
      screen.getByRole("button", { name: "Like Pune Generative AI Night" })
    );
    await waitFor(() => {
      expect(recommendationService.submitEventFeedback).toHaveBeenCalledWith(
        "evt-rec-1",
        "LIKE"
      );
    });

    // Open Personalize modal and update budget
    await user.click(screen.getByRole("button", { name: /Personalize/i }));
    const dialog = screen.getByRole("dialog");
    const budgetInput = within(dialog).getByLabelText(
      /Maximum Ticket Budget/i
    );
    await user.clear(budgetInput);
    await user.type(budgetInput, "1500");
    await user.click(within(dialog).getByRole("button", { name: /Design/i }));
    await user.click(
      within(dialog).getByRole("button", { name: /Save Preferences/i })
    );

    await waitFor(() => {
      expect(recommendationService.updatePreferences).toHaveBeenCalledWith({
        preferredCategories: ["Technology", "Design"],
        preferredLocation: "Pune",
        maxBudget: 1500,
      });
    });
  });

  it("hides promo code and discount UI in booking modal for free events", async () => {
    const user = userEvent.setup();

    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue([
      {
        id: "evt-free-promo",
        eventCode: "FREE-999",
        name: "Free Community Meetup",
        venue: "Pune Studio",
        category: "Networking",
        eventDate: futureDate,
        ticketPrice: 0,
        seatsAvailable: 25,
        discountPercent: 20,
        promoCode: "FREE100",
        promoDiscount: 100,
      },
    ]);

    renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("Free Community Meetup")).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: "Free Community Meetup" })
    );

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).queryByLabelText("Promo code")).not.toBeInTheDocument();
    expect(
      within(dialog).queryByText(/Use promo code/i)
    ).not.toBeInTheDocument();
    expect(
      within(dialog).queryByText(/Event Discount/i)
    ).not.toBeInTheDocument();
  });

  it("renders spotlight carousel with zoomed active slide when more than 3 recommendations exist", async () => {
    const user = userEvent.setup();

    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);
    vi.mocked(recommendationService.getRecommendations).mockResolvedValue({
      weightsUsed: { content: 0.55, semantic: 0.45, collaborative: 0 },
      activeTechniques: ["content_based", "semantic"],
      dataSignals: {
        bookingsCount: 1,
        savedCount: 1,
        likesCount: 1,
        dislikesCount: 0,
        searchesCount: 1,
        similarUsersCount: 0,
        hasExplicitPreferences: true,
        semanticMode: "embeddings",
      },
      isColdStart: false,
      recommendations: [1, 2, 3, 4].map((n) => ({
        id: `evt-car-${n}`,
        eventCode: `CAR-${n}`,
        name: `Spotlight Event ${n}`,
        venue: "Pune Arena",
        category: "Technology",
        eventDate: futureDate,
        ticketPrice: 499 + n * 100,
        seatsAvailable: 20,
        scoreBreakdown: {
          content: 0.9,
          semantic: 0.85,
          collaborative: 0,
          hybrid: 0.95 - n * 0.05,
        },
        reasons: ["Matches your interest in Technology"],
      })),
    });

    const { container } = renderHomePage(authedState);

    await waitFor(() => {
      expect(screen.getByText("Spotlight Event 1")).toBeInTheDocument();
    });

    expect(
      screen.getByRole("region", { name: "Recommended for you" })
    ).toHaveAttribute("aria-roledescription", "carousel");
    expect(screen.getAllByRole("tab")).toHaveLength(4);

    // First slide starts zoomed in as active center slide
    let activeSlide = container.querySelector(
      '[data-carousel-slide="active"]'
    );
    expect(activeSlide).toHaveTextContent("Spotlight Event 1");
    expect(activeSlide).toHaveStyle({ transform: "translateX(0%) scale(1.06)" });

    // Clicking Next glides slide 2 into the zoomed center spotlight
    await user.click(
      screen.getByRole("button", { name: "Next recommendation" })
    );

    activeSlide = container.querySelector('[data-carousel-slide="active"]');
    expect(activeSlide).toHaveTextContent("Spotlight Event 2");
    expect(
      screen.getByRole("tab", {
        name: /Go to recommendation 2: Spotlight Event 2/i,
      })
    ).toHaveAttribute("aria-selected", "true");
  });
});
