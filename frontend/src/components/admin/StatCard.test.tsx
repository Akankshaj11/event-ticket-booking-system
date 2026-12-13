import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { CalendarDays } from "lucide-react";

import StatCard from "./StatCard";

describe("StatCard animated count-up", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("animates numeric count from 0 up to the target value", () => {
    render(
      <StatCard
        title="Available Seats"
        value={100}
        icon={CalendarDays}
        durationMs={600}
      />
    );

    // Starts at 0 on initial render
    expect(screen.getByText("0")).toBeInTheDocument();

    // Advances halfway through animation: should be between 0 and 100
    act(() => {
      vi.advanceTimersByTime(300);
    });

    const midText = screen.getByTestId("stat-card-value").textContent;
    const midNum = Number(midText);
    expect(midNum).toBeGreaterThan(0);
    expect(midNum).toBeLessThan(100);

    // Completes animation: settles at exact target value
    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(screen.getByTestId("stat-card-value")).toHaveTextContent("100");
  });

  it("supports custom formatter during count-up for currency values", () => {
    render(
      <StatCard
        title="Avg. Ticket Price"
        value={1500}
        formatter={(val) => `₹${Math.round(val)}`}
        icon={CalendarDays}
        durationMs={500}
      />
    );

    expect(screen.getByTestId("stat-card-value")).toHaveTextContent("₹0");

    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(screen.getByTestId("stat-card-value")).toHaveTextContent("₹1500");
  });
});
