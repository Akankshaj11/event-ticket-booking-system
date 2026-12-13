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
});
