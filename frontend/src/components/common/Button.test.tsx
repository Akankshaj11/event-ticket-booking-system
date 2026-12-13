import {
  describe,
  it,
  expect,
  vi,
} from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import Button from "./Button";

describe("Button component", () => {

  it("should render the button text", () => {

    render(
      <Button>Book Tickets</Button>
    );

    expect(
      screen.getByRole("button", {
        name: "Book Tickets",
      })
    ).toBeInTheDocument();

  });

  it("should execute the click handler", async () => {

    const handleClick = vi.fn();

    const user = userEvent.setup();

    render(
      <Button onClick={handleClick}>
        Book Tickets
      </Button>
    );

    await user.click(
      screen.getByRole("button")
    );

    expect(handleClick)
      .toHaveBeenCalledTimes(1);

  });

  it("should disable the button when requested", () => {

    render(
      <Button disabled>
        Sold Out
      </Button>
    );

    expect(
      screen.getByRole("button")
    ).toBeDisabled();

  });

  it("should disable the button while loading", () => {

    render(
      <Button isLoading>
        Book Tickets
      </Button>
    );

    expect(
      screen.getByRole("button")
    ).toBeDisabled();

  });

  it("should display loading text", () => {

    render(
      <Button
        isLoading
        loadingText="Booking..."
      >
        Book Tickets
      </Button>
    );

    expect(
      screen.getByText("Booking...")
    ).toBeInTheDocument();

  });

});