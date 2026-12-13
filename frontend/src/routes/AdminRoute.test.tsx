import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import AdminRoute from "./AdminRoute";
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
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/unauthorized" element={<div>Unauthorized Page</div>} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<div>Admin Dashboard Secret</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );

describe("AdminRoute", () => {
  it("shows loading state while auth status is resolving", () => {
    renderWithRouter(createAuthValue({ isLoading: true }));

    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("redirects unauthenticated users to login", () => {
    renderWithRouter(createAuthValue({ isAuthenticated: false }));

    expect(screen.getByText("Login Page")).toBeInTheDocument();
  });

  it("redirects standard USER role to unauthorized page", () => {
    renderWithRouter(
      createAuthValue({
        isAuthenticated: true,
        token: "jwt-token",
        user: {
          id: "u1",
          name: "Standard User",
          email: "user@example.com",
          role: "USER",
        },
      })
    );

    expect(screen.getByText("Unauthorized Page")).toBeInTheDocument();
    expect(
      screen.queryByText("Admin Dashboard Secret")
    ).not.toBeInTheDocument();
  });

  it("renders admin content when user role is ADMIN", () => {
    renderWithRouter(
      createAuthValue({
        isAuthenticated: true,
        token: "jwt-token",
        user: {
          id: "a1",
          name: "Admin User",
          email: "admin@example.com",
          role: "ADMIN",
        },
      })
    );

    expect(screen.getByText("Admin Dashboard Secret")).toBeInTheDocument();
  });
});
