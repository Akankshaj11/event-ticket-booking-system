import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import RegisterPage from "./RegisterPage";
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

const renderRegisterPage = (authValue: AuthContextType) =>
  render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<div>Dashboard Destination</div>} />
          <Route path="/admin" element={<div>Admin Destination</div>} />
          <Route path="/login" element={<div>Login Destination</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );

describe("RegisterPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders registration form fields", () => {
    renderRegisterPage(createAuthValue());

    expect(
      screen.getByRole("heading", { name: "Create your account" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Full name")).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.getByLabelText("Role")).toHaveValue("USER");
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm password")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create Account" })
    ).toBeInTheDocument();
  });

  it("shows validation errors for short name, short password, and mismatched passwords", async () => {
    const user = userEvent.setup();
    const registerMock = vi.fn();
    renderRegisterPage(createAuthValue({ register: registerMock }));

    await user.type(screen.getByLabelText("Full name"), "A");
    await user.type(screen.getByLabelText("Email address"), "invalid-email");
    await user.type(screen.getByLabelText("Password"), "12345");
    await user.type(screen.getByLabelText("Confirm password"), "123456");
    await user.click(screen.getByRole("button", { name: "Create Account" }));

    expect(
      screen.getByText("Name must contain at least 2 characters")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Please enter a valid email address")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Password must contain at least 8 characters")
    ).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();
  });

  it("registers user and takes them directly to the dashboard without visiting login", async () => {
    const user = userEvent.setup();
    const registerMock = vi.fn().mockResolvedValue({
      id: "u1",
      name: "Rohan Sharma",
      email: "rohan@example.com",
      role: "USER",
    });

    renderRegisterPage(createAuthValue({ register: registerMock }));

    await user.type(screen.getByLabelText("Full name"), "Rohan Sharma");
    await user.type(
      screen.getByLabelText("Email address"),
      "rohan@example.com"
    );
    await user.type(screen.getByLabelText("Password"), "strongpass123");
    await user.type(screen.getByLabelText("Confirm password"), "strongpass123");
    await user.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith({
        name: "Rohan Sharma",
        email: "rohan@example.com",
        password: "strongpass123",
        role: "USER",
      });
    });

    expect(screen.getByText("Dashboard Destination")).toBeInTheDocument();
    expect(screen.queryByText("Login Destination")).not.toBeInTheDocument();
  });

  it("allows selecting ADMIN role and navigates to /admin on success", async () => {
    const user = userEvent.setup();
    const registerMock = vi.fn().mockResolvedValue({
      id: "a1",
      name: "Admin User",
      email: "admin@example.com",
      role: "ADMIN",
    });

    renderRegisterPage(createAuthValue({ register: registerMock }));

    await user.type(screen.getByLabelText("Full name"), "Admin User");
    await user.type(
      screen.getByLabelText("Email address"),
      "admin@example.com"
    );
    await user.selectOptions(screen.getByLabelText("Role"), "ADMIN");
    expect(
      screen.getByText(
        "Only authorized administrator emails can register as Admin."
      )
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText("Password"), "strongpass123");
    await user.type(screen.getByLabelText("Confirm password"), "strongpass123");
    await user.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith({
        name: "Admin User",
        email: "admin@example.com",
        password: "strongpass123",
        role: "ADMIN",
      });
    });

    expect(screen.getByText("Admin Destination")).toBeInTheDocument();
  });

  it("displays API error when registration fails", async () => {
    const user = userEvent.setup();
    const registerMock = vi
      .fn()
      .mockRejectedValue(new Error("Email already registered"));

    renderRegisterPage(createAuthValue({ register: registerMock }));

    await user.type(screen.getByLabelText("Full name"), "Rohan Sharma");
    await user.type(
      screen.getByLabelText("Email address"),
      "rohan@example.com"
    );
    await user.type(screen.getByLabelText("Password"), "strongpass123");
    await user.type(screen.getByLabelText("Confirm password"), "strongpass123");
    await user.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Email already registered"
      );
    });
  });
});
