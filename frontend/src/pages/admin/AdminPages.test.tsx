import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import DashboardPage from "./DashboardPage";
import ManageEventsPage from "./ManageEventsPage";
import CreateEventPage from "./CreateEventPage";
import EditEventPage from "./EditEventPage";
import * as eventService from "../../services/event.service";
import type { Event } from "../../types/event.types";

vi.mock("../../services/event.service", () => ({
  getUpcomingEvents: vi.fn(),
  searchEvents: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
  addSeats: vi.fn(),
}));

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("../../components/admin/VenueMapPicker", () => ({
  default: ({
    onChange,
    onSelectAddress,
  }: {
    onChange: (coords: { lat: number; lng: number } | null) => void;
    onSelectAddress?: (address: string) => void;
  }) => (
    <div data-testid="mock-map-picker">
      <button
        type="button"
        onClick={() => {
          onChange({ lat: 19.0679, lng: 72.8685 });
          onSelectAddress?.("Jio World Garden, Mumbai");
        }}
      >
        Pick Mock Pin
      </button>
    </div>
  ),
}));

const futureIso = "2027-06-15T14:30:00.000Z";

const mockEvents: Event[] = [
  {
    id: "evt-1",
    eventCode: "CONF-2027",
    name: "Frontend Architecture Conf",
    venue: "Hyderabad HICC",
    category: "Technology",
    eventDate: futureIso,
    ticketPrice: 2500,
    seatsAvailable: 50,
  },
  {
    id: "evt-2",
    eventCode: "JAZZ-2027",
    name: "Midnight Jazz Collective",
    venue: "Mumbai Blue Note",
    category: "Music",
    eventDate: futureIso,
    ticketPrice: 1200,
    seatsAvailable: 0,
  },
];

describe("Admin pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders DashboardPage KPI stats and upcoming events", async () => {
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByText("Frontend Architecture Conf")
      ).toBeInTheDocument();
    });

    expect(screen.getByText("Upcoming Events")).toBeInTheDocument();
    expect(screen.getByText("Available Seats")).toBeInTheDocument();
    expect(screen.getByText("Sold Out Events")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("50")).toBeInTheDocument();
    });
  });

  it("allows adding seats and deleting an event from ManageEventsPage", async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);
    vi.mocked(eventService.addSeats).mockResolvedValue({
      ...mockEvents[0],
      seatsAvailable: 65,
    });
    vi.mocked(eventService.deleteEvent).mockResolvedValue({
      id: "evt-2",
      eventCode: "JAZZ-2027",
      name: "Midnight Jazz Collective",
    });

    render(
      <MemoryRouter>
        <ManageEventsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getAllByText("Frontend Architecture Conf").length
      ).toBeGreaterThan(0);
    });

    const addSeatsButtons = screen.getAllByRole("button", {
      name: /Add Seats/i,
    });
    await user.click(addSeatsButtons[0]);

    const addDialog = screen.getByRole("dialog");
    await user.clear(within(addDialog).getByLabelText("Additional seats"));
    await user.type(within(addDialog).getByLabelText("Additional seats"), "15");
    await user.click(
      within(addDialog).getByRole("button", { name: "Add Seats" })
    );

    await waitFor(() => {
      expect(eventService.addSeats).toHaveBeenCalledWith("evt-1", 15);
    });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByRole("button", { name: /Delete/i });
    await user.click(deleteButtons[1]);

    const deleteDialog = screen.getByRole("dialog");
    await user.click(
      within(deleteDialog).getByRole("button", { name: "Delete Event" })
    );

    await waitFor(() => {
      expect(eventService.deleteEvent).toHaveBeenCalledWith("evt-2");
    });
  });

  it("creates a new event on CreateEventPage and navigates to manage events", async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.createEvent).mockResolvedValue(mockEvents[0]);

    render(
      <MemoryRouter initialEntries={["/admin/events/new"]}>
        <Routes>
          <Route path="/admin/events/new" element={<CreateEventPage />} />
          <Route
            path="/admin/events"
            element={<div>Manage Events Destination</div>}
          />
        </Routes>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText("Event code"), "conf-2027");
    await user.type(
      screen.getByLabelText("Event name"),
      "Frontend Architecture Conf"
    );
    await user.type(screen.getByLabelText("Venue"), "Hyderabad HICC");
    await user.type(screen.getByLabelText("Category"), "Technology");
    await user.type(screen.getByLabelText("Event date & time"), "2027-06-15T14:30");
    await user.clear(screen.getByLabelText("Ticket price (₹)"));
    await user.type(screen.getByLabelText("Ticket price (₹)"), "2500");
    await user.clear(screen.getByLabelText("Available seats"));
    await user.type(screen.getByLabelText("Available seats"), "50");

    await user.click(screen.getByRole("button", { name: "Create Event" }));

    await waitFor(() => {
      expect(eventService.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: "CONF-2027",
          name: "Frontend Architecture Conf",
          venue: "Hyderabad HICC",
          category: "Technology",
          ticketPrice: 2500,
          seatsAvailable: 50,
        })
      );
    });

    expect(screen.getByText("Manage Events Destination")).toBeInTheDocument();
  });

  it("loads existing event on EditEventPage and updates without sending seatsAvailable", async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(mockEvents);
    vi.mocked(eventService.updateEvent).mockResolvedValue({
      ...mockEvents[0],
      name: "Frontend Arch Conf Updated",
    });

    render(
      <MemoryRouter initialEntries={["/admin/events/evt-1/edit"]}>
        <Routes>
          <Route path="/admin/events/:id/edit" element={<EditEventPage />} />
          <Route
            path="/admin/events"
            element={<div>Manage Events Destination</div>}
          />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue("Frontend Architecture Conf")).toBeInTheDocument();
    });

    expect(
      screen.queryByLabelText("Available seats")
    ).not.toBeInTheDocument();

    const nameInput = screen.getByLabelText("Event name");
    await user.clear(nameInput);
    await user.type(nameInput, "Frontend Arch Conf Updated");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => {
      expect(eventService.updateEvent).toHaveBeenCalledWith(
        "evt-1",
        expect.objectContaining({
          name: "Frontend Arch Conf Updated",
        })
      );
    });

    const updatePayload = vi.mocked(eventService.updateEvent).mock.calls[0][1];
    expect(updatePayload).not.toHaveProperty("seatsAvailable");
    expect(screen.getByText("Manage Events Destination")).toBeInTheDocument();
  });

  it("shows discount and promo code fields when checkboxes are checked on CreateEventPage", async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.createEvent).mockResolvedValue({
      ...mockEvents[0],
      discountPercent: 15,
      promoCode: "SAVE200",
      promoDiscount: 200,
    });

    render(
      <MemoryRouter initialEntries={["/admin/events/new"]}>
        <Routes>
          <Route path="/admin/events/new" element={<CreateEventPage />} />
          <Route
            path="/admin/events"
            element={<div>Manage Events Destination</div>}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.queryByLabelText("Discount percentage (%)")
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Promo code")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Promo discount (₹)")
    ).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("Event code"), "offer-2027");
    await user.type(screen.getByLabelText("Event name"), "Offer Summit");
    await user.type(
      screen.getByLabelText(/Description/i),
      "Full-day summit with hands-on workshops."
    );
    await user.type(screen.getByLabelText("Venue"), "Pune Arena");
    await user.type(screen.getByLabelText("Category"), "Technology");
    await user.type(
      screen.getByLabelText("Event date & time"),
      "2027-06-15T14:30"
    );
    await user.clear(screen.getByLabelText("Ticket price (₹)"));
    await user.type(screen.getByLabelText("Ticket price (₹)"), "2000");

    await user.click(screen.getByLabelText("Add discount"));
    await user.type(screen.getByLabelText("Discount percentage (%)"), "15");

    await user.click(screen.getByLabelText("Add promo code"));
    await user.type(screen.getByLabelText("Promo code"), "save200");
    await user.type(screen.getByLabelText("Promo discount (₹)"), "200");

    await user.click(screen.getByRole("button", { name: "Create Event" }));

    await waitFor(() => {
      expect(eventService.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: "OFFER-2027",
          description: "Full-day summit with hands-on workshops.",
          discountPercent: 15,
          promoCode: "SAVE200",
          promoDiscount: 200,
        })
      );
    });
  });

  it("allows adding a map location and map link on CreateEventPage", async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.createEvent).mockResolvedValue({
      ...mockEvents[0],
      venue: "Jio World Garden, Mumbai",
      venueLat: 19.0679,
      venueLng: 72.8685,
      venueMapUrl: "https://maps.google.com/?q=19.0679,72.8685",
    });

    render(
      <MemoryRouter initialEntries={["/admin/events/new"]}>
        <Routes>
          <Route path="/admin/events/new" element={<CreateEventPage />} />
          <Route
            path="/admin/events"
            element={<div>Manage Events Destination</div>}
          />
        </Routes>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText("Event code"), "map-2027");
    await user.type(screen.getByLabelText("Event name"), "Mapped Concert");
    await user.type(screen.getByLabelText("Category"), "Music");
    await user.type(
      screen.getByLabelText("Event date & time"),
      "2027-06-15T14:30"
    );

    await user.click(screen.getByLabelText("Add map location"));
    expect(screen.getByTestId("mock-map-picker")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Pick Mock Pin" }));
    expect(screen.getByLabelText("Venue")).toHaveValue(
      "Jio World Garden, Mumbai"
    );

    await user.type(
      screen.getByLabelText(/Map link/i),
      "https://maps.google.com/?q=19.0679,72.8685"
    );

    await user.click(screen.getByRole("button", { name: "Create Event" }));

    await waitFor(() => {
      expect(eventService.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          venue: "Jio World Garden, Mumbai",
          venueLat: 19.0679,
          venueLng: 72.8685,
          venueMapUrl: "https://maps.google.com/?q=19.0679,72.8685",
        })
      );
    });
  });

  it("disables discount and promo code options for free events on CreateEventPage", () => {
    render(
      <MemoryRouter initialEntries={["/admin/events/new"]}>
        <Routes>
          <Route path="/admin/events/new" element={<CreateEventPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByLabelText("Ticket price (₹)")).toHaveValue(0);
    expect(screen.getByLabelText("Add discount")).toBeDisabled();
    expect(screen.getByLabelText("Add promo code")).toBeDisabled();
    expect(
      screen.getByText("Not available for free events")
    ).toBeInTheDocument();
  });
});
