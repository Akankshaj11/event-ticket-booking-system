import { describe, it, expect, beforeEach, vi } from "vitest";

describe("api client configuration", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
  });

  it("uses localhost API URL during development", async () => {
    vi.stubEnv("PROD", false);
    vi.stubEnv("VITE_API_URL", "http://localhost:5000/api");

    const { default: api } = await import("./api");
    expect(api.defaults.baseURL).toBe("http://localhost:5000/api");
  });

  it("uses same-origin /api in production when VITE_API_URL is omitted or localhost", async () => {
    vi.stubEnv("PROD", true);
    vi.stubEnv("VITE_API_URL", "http://localhost:5000/api");

    const { default: api } = await import("./api");
    expect(api.defaults.baseURL).toBe("/api");
  });

  it("uses custom VITE_API_URL in production when explicitly configured", async () => {
    vi.stubEnv("PROD", true);
    vi.stubEnv("VITE_API_URL", "/api");

    const { default: api } = await import("./api");
    expect(api.defaults.baseURL).toBe("/api");
  });
});
