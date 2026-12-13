import {
  describe,
  it,
  expect,
} from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import { MemoryRouter } from "react-router-dom";

import AppRoutes from "./AppRoutes";

describe("Application routing", () => {

  it("should display the login page", () => {

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", {
        name: "Welcome back",
      })
    ).toBeInTheDocument();

  });

  it("should display the registration page", () => {

    render(
      <MemoryRouter initialEntries={["/register"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", {
        name: "Create your account",
      })
    ).toBeInTheDocument();

  });

  it("should display the not found page", () => {

    render(
      <MemoryRouter initialEntries={["/invalid-page"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", {
        name: "Page not found",
      })
    ).toBeInTheDocument();

  });

});