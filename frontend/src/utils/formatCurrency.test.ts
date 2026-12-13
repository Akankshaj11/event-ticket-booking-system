import {
  describe,
  it,
  expect,
} from "vitest";

import {
  formatCurrency,
} from "./formatCurrency";

describe("formatCurrency", () => {

  it("should format whole rupee amounts", () => {
    expect(formatCurrency(499))
      .toBe("₹499.00");
  });

  it("should format decimal amounts", () => {
    expect(formatCurrency(499.99))
      .toBe("₹499.99");
  });

  it("should format zero", () => {
    expect(formatCurrency(0))
      .toBe("₹0.00");
  });

  it("should use Indian number grouping", () => {
    expect(formatCurrency(100000))
      .toBe("₹1,00,000.00");
  });

});