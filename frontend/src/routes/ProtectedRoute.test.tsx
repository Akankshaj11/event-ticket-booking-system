import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";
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

const renderWithRouter = (authValue: AuthContextType) =>
  render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={["/my-bookings"]}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/my-bookings" element={<div>My Bookings Secret</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );

describe("ProtectedRoute", () => {
  it("shows loading spinner while auth state is initializing", () => {
    renderWithRouter(createAuthValue({ isLoading: true }));

    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("redirects unauthenticated users to login", () => {
    renderWithRouter(createAuthValue({ isAuthenticated: false }));

    expect(screen.getByText("Login Page")).toBeInTheDocument();
    expect(screen.queryByText("My Bookings Secret")).not.toBeInTheDocument();
  });

  it("renders protected content for authenticated users", () => {
    renderWithRouter(
      createAuthValue({
        isAuthenticated: true,
        token: "jwt-token",
        user: {
          id: "u1",
          name: "User",
          email: "user@example.com",
          role: "USER",
        },
      })
    );

    expect(screen.getByText("My Bookings Secret")).toBeInTheDocument();
  });
});
