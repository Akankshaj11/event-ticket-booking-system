import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import ThemeProvider from "../../context/ThemeProvider";
import ThemeToggle from "./ThemeToggle";

describe("ThemeToggle & ThemeProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  it("defaults to light mode when no preference is stored", () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );

    const toggle = screen.getByRole("button", { name: "Switch to dark mode" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(document.documentElement).not.toHaveClass("dark");
  });

  it("restores dark mode from localStorage on mount", () => {
    localStorage.setItem("evently_theme", "dark");

    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );

    const toggle = screen.getByRole("button", {
      name: "Switch to light mode",
    });
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement).toHaveClass("dark");
  });

  it("toggles between light and dark mode and persists choice", async () => {
    const user = userEvent.setup();

    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );

    await user.click(
      screen.getByRole("button", { name: "Switch to dark mode" })
    );

    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("evently_theme")).toBe("dark");
    expect(
      screen.getByRole("button", { name: "Switch to light mode" })
    ).toHaveAttribute("aria-pressed", "true");

    await user.click(
      screen.getByRole("button", { name: "Switch to light mode" })
    );

    expect(document.documentElement).not.toHaveClass("dark");
    expect(localStorage.getItem("evently_theme")).toBe("light");
  });
});
