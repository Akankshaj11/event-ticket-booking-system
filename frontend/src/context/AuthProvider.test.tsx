import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AuthProvider from "./AuthProvider";
import { useAuth } from "../hooks/useAuth";
import * as authService from "../services/auth.service";
import * as apiModule from "../services/api";

vi.mock("../services/auth.service", () => ({
  loginUser: vi.fn(),
  registerUser: vi.fn(),
  getCurrentUser: vi.fn(),
}));

const mockUser = {
  id: "user-1",
  name: "Akanksha",
  email: "akanksha@example.com",
  role: "USER" as const,
};

function AuthTestConsumer() {
  const { user, token, isAuthenticated, isLoading, login, register, logout } =
    useAuth();

  if (isLoading) {
    return <div>Loading auth...</div>;
  }

  return (
    <div>
      <div data-testid="auth-status">
        {isAuthenticated ? "authenticated" : "guest"}
      </div>
      <div data-testid="user-email">{user?.email ?? "none"}</div>
      <div data-testid="token-value">{token ?? "none"}</div>
      <button
        type="button"
        onClick={() =>
          void login({
            email: "akanksha@example.com",
            password: "password123",
          })
        }
      >
        Trigger Login
      </button>
      <button
        type="button"
        onClick={() =>
          void register({
            name: "Akanksha",
            email: "akanksha@example.com",
            password: "password123",
          })
        }
      >
        Trigger Register
      </button>
      <button type="button" onClick={logout}>
        Trigger Logout
      </button>
    </div>
  );
}

describe("AuthProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("initializes as guest when no token is stored", async () => {
    render(
      <AuthProvider>
        <AuthTestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("auth-status")).toHaveTextContent("guest");
    });

    expect(screen.getByTestId("user-email")).toHaveTextContent("none");
    expect(authService.getCurrentUser).not.toHaveBeenCalled();
  });

  it("restores authenticated session when stored token is valid", async () => {
    localStorage.setItem("evently_token", "valid-jwt-token");
    vi.mocked(authService.getCurrentUser).mockResolvedValue(mockUser);
    const setTokenSpy = vi.spyOn(apiModule, "setAccessToken");

    render(
      <AuthProvider>
        <AuthTestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("auth-status")).toHaveTextContent(
        "authenticated"
      );
    });

    expect(setTokenSpy).toHaveBeenCalledWith("valid-jwt-token");
    expect(screen.getByTestId("user-email")).toHaveTextContent(
      "akanksha@example.com"
    );
  });

  it("clears invalid stored token when session check fails", async () => {
    localStorage.setItem("evently_token", "expired-token");
    vi.mocked(authService.getCurrentUser).mockRejectedValue(
      new Error("Unauthorized")
    );

    render(
      <AuthProvider>
        <AuthTestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("auth-status")).toHaveTextContent("guest");
    });

    expect(localStorage.getItem("evently_token")).toBeNull();
    expect(screen.getByTestId("token-value")).toHaveTextContent("none");
  });

  it("logs in user, persists token, and clears session on logout", async () => {
    const user = userEvent.setup();
    vi.mocked(authService.loginUser).mockResolvedValue({
      token: "new-jwt-token",
      user: mockUser,
    });

    render(
      <AuthProvider>
        <AuthTestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("auth-status")).toHaveTextContent("guest");
    });

    await user.click(screen.getByRole("button", { name: "Trigger Login" }));

    await waitFor(() => {
      expect(screen.getByTestId("auth-status")).toHaveTextContent(
        "authenticated"
      );
    });

    expect(screen.getByTestId("user-email")).toHaveTextContent(
      "akanksha@example.com"
    );
    expect(localStorage.getItem("evently_token")).toBe("new-jwt-token");

    await user.click(screen.getByRole("button", { name: "Trigger Logout" }));

    await waitFor(() => {
      expect(screen.getByTestId("auth-status")).toHaveTextContent("guest");
    });

    expect(localStorage.getItem("evently_token")).toBeNull();
  });

  it("automatically signs in user immediately after successful registration", async () => {
    const user = userEvent.setup();
    vi.mocked(authService.registerUser).mockResolvedValue(mockUser);
    vi.mocked(authService.loginUser).mockResolvedValue({
      token: "registered-jwt-token",
      user: mockUser,
    });

    render(
      <AuthProvider>
        <AuthTestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("auth-status")).toHaveTextContent("guest");
    });

    await user.click(screen.getByRole("button", { name: "Trigger Register" }));

    await waitFor(() => {
      expect(screen.getByTestId("auth-status")).toHaveTextContent(
        "authenticated"
      );
    });

    expect(authService.registerUser).toHaveBeenCalledWith({
      name: "Akanksha",
      email: "akanksha@example.com",
      password: "password123",
    });
    expect(authService.loginUser).toHaveBeenCalledWith({
      email: "akanksha@example.com",
      password: "password123",
    });
    expect(localStorage.getItem("evently_token")).toBe("registered-jwt-token");
  });

  it("throws descriptive error when useAuth is used outside AuthProvider", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<AuthTestConsumer />)).toThrow(
      "useAuth must be used within an AuthProvider"
    );

    consoleSpy.mockRestore();
  });
});
