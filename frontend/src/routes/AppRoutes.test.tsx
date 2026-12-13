import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import AppRoutes from "./AppRoutes";
import { AuthContext, type AuthContextType } from "../context/AuthContext";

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

const renderRoutes = (
  initialEntry: string,
  authOverrides: Partial<AuthContextType> = {}
) =>
  render(
    <AuthContext.Provider value={createAuthValue(authOverrides)}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthContext.Provider>
  );

describe("Application routing", () => {
  it("should display the login page for guests", () => {
    renderRoutes("/login");

    expect(
      screen.getByRole("heading", { name: "Welcome back" })
    ).toBeInTheDocument();
  });

  it("should display the registration page for guests", () => {
    renderRoutes("/register");

    expect(
      screen.getByRole("heading", { name: "Create your account" })
    ).toBeInTheDocument();
  });

  it("should redirect unauthenticated users from /my-bookings to /login", () => {
    renderRoutes("/my-bookings");

    expect(
      screen.getByRole("heading", { name: "Welcome back" })
    ).toBeInTheDocument();
  });

  it("should redirect standard users from /admin to /unauthorized", () => {
    renderRoutes("/admin", {
      isAuthenticated: true,
      token: "jwt-token",
      user: {
        id: "u1",
        name: "User",
        email: "user@example.com",
        role: "USER",
      },
    });

    expect(
      screen.getByRole("heading", { name: "Administrator access required" })
    ).toBeInTheDocument();
  });

  it("should display the not found page", () => {
    renderRoutes("/invalid-page");

    expect(
      screen.getByRole("heading", { name: "Page not found" })
    ).toBeInTheDocument();
  });

  it("should render dark mode toggle on user dashboard", () => {
    renderRoutes("/");

    expect(
      screen.getAllByRole("button", { name: /Switch to dark mode/i }).length
    ).toBeGreaterThan(0);
  });

  it("should render dark mode toggle in admin dashboard for ADMIN users", () => {
    renderRoutes("/admin", {
      isAuthenticated: true,
      token: "jwt-token",
      user: {
        id: "a1",
        name: "Admin",
        email: "admin@example.com",
        role: "ADMIN",
      },
    });

    expect(
      screen.getAllByRole("button", { name: /Switch to dark mode/i }).length
    ).toBeGreaterThan(0);
  });
});
