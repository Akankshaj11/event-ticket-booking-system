import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import Navbar from "./Navbar";
import { AuthContext, type AuthContextType } from "../../context/AuthContext";
import { ThemeContext } from "../../context/ThemeContext";

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const createAuthValue = (
  overrides: Partial<AuthContextType> = {}
): AuthContextType => ({
  user: {
    id: "user-123",
    name: "Priya Nair",
    email: "priya@example.com",
    role: "USER",
  },
  token: "jwt-token",
  isAuthenticated: true,
  isLoading: false,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  refreshUser: vi.fn(),
  ...overrides,
});

const renderNavbar = (authValue: AuthContextType) =>
  render(
    <ThemeContext.Provider
      value={{ theme: "light", isDark: false, toggleTheme: vi.fn(), setTheme: vi.fn() }}
    >
      <AuthContext.Provider value={authValue}>
        <MemoryRouter>
          <Navbar />
        </MemoryRouter>
      </AuthContext.Provider>
    </ThemeContext.Provider>
  );

describe("Navbar profile account info", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("opens account info panel for a regular user and hides Admin Panel link", async () => {
    const user = userEvent.setup();
    renderNavbar(createAuthValue());

    expect(
      screen.queryByRole("region", { name: "Account information" })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open account info" }));

    const panel = screen.getByRole("region", { name: "Account information" });
    expect(panel).toBeInTheDocument();
    expect(within(panel).getAllByText("Priya Nair").length).toBeGreaterThan(0);
    expect(within(panel).getByText("priya@example.com")).toBeInTheDocument();
    expect(within(panel).getByText("Standard User")).toBeInTheDocument();
    expect(within(panel).getByText("user-123")).toBeInTheDocument();
    expect(
      within(panel).getByRole("link", { name: "My Bookings" })
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole("link", { name: "Admin Panel" })
    ).not.toBeInTheDocument();
  });

  it("shows Administrator role and Admin Panel link for an admin", async () => {
    const user = userEvent.setup();
    renderNavbar(
      createAuthValue({
        user: {
          id: "admin-456",
          name: "Admin Lead",
          email: "admin@example.com",
          role: "ADMIN",
        },
      })
    );

    await user.click(screen.getByRole("button", { name: "Open account info" }));

    const panel = screen.getByRole("region", { name: "Account information" });
    expect(within(panel).getByText("admin@example.com")).toBeInTheDocument();
    expect(within(panel).getByText("Administrator")).toBeInTheDocument();
    expect(within(panel).getByText("admin-456")).toBeInTheDocument();
    expect(
      within(panel).getByRole("link", { name: "Admin Panel" })
    ).toBeInTheDocument();
  });

  it("closes account info panel on Escape and outside click", async () => {
    const user = userEvent.setup();
    renderNavbar(createAuthValue());

    const toggleButton = screen.getByRole("button", {
      name: "Open account info",
    });

    await user.click(toggleButton);
    expect(
      screen.getByRole("region", { name: "Account information" })
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("region", { name: "Account information" })
    ).not.toBeInTheDocument();

    await user.click(toggleButton);
    expect(
      screen.getByRole("region", { name: "Account information" })
    ).toBeInTheDocument();

    await user.click(document.body);
    expect(
      screen.queryByRole("region", { name: "Account information" })
    ).not.toBeInTheDocument();
  });
});
