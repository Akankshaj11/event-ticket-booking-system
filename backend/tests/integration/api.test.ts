import request from "supertest";
import mongoose from "mongoose";

import app from "../../src/app";

import {
  connectTestDatabase,
  disconnectTestDatabase,
} from "../helpers/database";

import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll
} from "@jest/globals";

describe("Backend API Completion", () => {

  beforeAll(async () => {
    await connectTestDatabase();
  }, 60000);

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  // Test 1
  it("should return API information from the root endpoint", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBeDefined();
  });

  // Test 2
  it("should return a successful health check", async () => {
    const response = await request(app)
      .get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.status).toBe("healthy");
  });

  // Test 3
  it("should report the database connection status", async () => {
    const response = await request(app)
      .get("/api/health");

    expect(response.body.database).toBe("connected");
  });

  // Test 4
  it("should return a health check timestamp", async () => {
    const response = await request(app)
      .get("/api/health");

    expect(response.body.timestamp)
      .toEqual(expect.any(String));

    expect(
      Number.isNaN(Date.parse(response.body.timestamp))
    ).toBe(false);
  });

  // Test 5
  it("should report unhealthy status when the database is unavailable", async () => {
    await mongoose.disconnect();

    try {
      const response = await request(app)
        .get("/api/health");

      expect(response.status).toBe(503);
      expect(response.body.success).toBe(false);
      expect(response.body.database)
        .toBe("disconnected");

    } finally {
      await connectTestDatabase();
    }
  });

  // Test 6
  it("should return a JSON response for unknown API routes", async () => {
    const response = await request(app)
      .get("/api/unknown-route");

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Route not found");
  });

  // Test 7
  it("should return 404 for unknown POST routes", async () => {
    const response = await request(app)
      .post("/api/unknown-route")
      .send({});

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });

  // Test 8
  it("should handle malformed JSON requests", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .set("Content-Type", "application/json")
      .send('{"name":');

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  // Test 9
  it("should include security response headers", async () => {
    const response = await request(app).get("/");

    expect(
      response.headers["x-content-type-options"]
    ).toBe("nosniff");

    expect(
      response.headers["x-powered-by"]
    ).toBeUndefined();
  });

  // Test 10
  it("should not expose stack traces in error responses", async () => {
    const response = await request(app)
      .get("/api/unknown-route");

    expect(response.status).toBe(404);
    expect(response.body.stack).toBeUndefined();
  });

  // Test 11
  it("should return JSON content type for API responses", async () => {
    const response = await request(app)
      .get("/api/health");

    expect(response.headers["content-type"])
      .toMatch(/application\/json/);
  });

  // Test 12
  it("should reject unauthenticated access to protected endpoints", async () => {
    const endpoints = [
      "/api/auth/me",
      "/api/events",
      "/api/events/search",
      "/api/bookings/me",
    ];

    for (const endpoint of endpoints) {
      const response = await request(app)
        .get(endpoint);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    }
  });

});