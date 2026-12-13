import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import LoginPage from "./LoginPage";
import { AuthContext, type AuthContextType } from "../context/AuthContext";

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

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

const renderLoginPage = (
  authValue: AuthContextType,
  initialEntries: Array<string | { pathname: string; state?: unknown }> = [
    "/login",
  ]
) =>
  render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<div>Register Destination</div>} />
          <Route path="/" element={<div>Home Destination</div>} />
          <Route path="/admin" element={<div>Admin Destination</div>} />
          <Route path="/my-bookings" element={<div>Bookings Destination</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );

describe("LoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders email, password fields, and sign in button", () => {
    renderLoginPage(createAuthValue());

    expect(
      screen.getByRole("heading", { name: "Welcome back" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sign In" })
    ).toBeInTheDocument();
  });

  it("validates empty and invalid inputs before submitting", async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn();
    renderLoginPage(createAuthValue({ login: loginMock }));

    await user.click(screen.getByRole("button", { name: "Sign In" }));

    expect(
      screen.getByText("Please enter a valid email address")
    ).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it("toggles password visibility", async () => {
    const user = userEvent.setup();
    renderLoginPage(createAuthValue());

    const passwordInput = screen.getByLabelText("Password");
    expect(passwordInput).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(passwordInput).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(passwordInput).toHaveAttribute("type", "password");
  });

  it("submits credentials and redirects standard user to home", async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn().mockResolvedValue({
      id: "u1",
      name: "Priya",
      email: "priya@example.com",
      role: "USER",
    });

    renderLoginPage(createAuthValue({ login: loginMock }));

    await user.type(
      screen.getByLabelText("Email address"),
      "priya@example.com"
    );
    await user.type(screen.getByLabelText("Password"), "secret123");
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: "priya@example.com",
        password: "secret123",
      });
    });

    expect(screen.getByText("Home Destination")).toBeInTheDocument();
  });

  it("redirects admin user to /admin when no prior route was requested", async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn().mockResolvedValue({
      id: "a1",
      name: "Admin",
      email: "admin@example.com",
      role: "ADMIN",
    });

    renderLoginPage(createAuthValue({ login: loginMock }));

    await user.type(
      screen.getByLabelText("Email address"),
      "admin@example.com"
    );
    await user.type(screen.getByLabelText("Password"), "admin12345");
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => {
      expect(screen.getByText("Admin Destination")).toBeInTheDocument();
    });
  });

  it("displays an error alert when login fails", async () => {
    const user = userEvent.setup();
    const loginMock = vi
      .fn()
      .mockRejectedValue(new Error("Invalid email or password"));

    renderLoginPage(createAuthValue({ login: loginMock }));

    await user.type(
      screen.getByLabelText("Email address"),
      "wrong@example.com"
    );
    await user.type(screen.getByLabelText("Password"), "wrongpass");
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Invalid email or password"
      );
    });
  });
});
