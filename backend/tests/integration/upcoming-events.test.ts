import request from "supertest";

import app from "../../src/app";
import User from "../../src/models/User";
import Event from "../../src/models/Event";

import { hashPassword } from "../../src/utils/password";

import {
  connectTestDatabase,
  clearTestDatabase,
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

describe("GET /api/events", () => {
  let userToken: string;
  let adminToken: string;

  const DAY = 24 * 60 * 60 * 1000;

  const createTestEvent = async (
    eventCode: string,
    daysFromNow: number,
    seatsAvailable = 100,
    ticketPrice = 49900
  ) => {
    return Event.create({
      eventCode,
      name: `Event ${eventCode}`,
      venue: "Pune",
      category: "Technology",
      eventDate: new Date(
        Date.now() + daysFromNow * DAY
      ),
      ticketPrice,
      seatsAvailable,
    });
  };

  beforeAll(async () => {
    await connectTestDatabase();
    await User.init();
    await Event.init();
  }, 60000);

  beforeEach(async () => {
    await clearTestDatabase();

    const passwordHash = await hashPassword(
      "Password123!"
    );

    // Create normal user
    await User.create({
      name: "Test User",
      email: "user@example.com",
      passwordHash,
      role: "USER",
    });

    // Create administrator
    await User.create({
      name: "Test Admin",
      email: "admin@example.com",
      passwordHash,
      role: "ADMIN",
    });

    // Login normal user
    const userLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: "user@example.com",
        password: "Password123!",
      });

    expect(userLogin.status).toBe(200);

    userToken = userLogin.body.data.token;

    // Login administrator
    const adminLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: "admin@example.com",
        password: "Password123!",
      });

    expect(adminLogin.status).toBe(200);

    adminToken = adminLogin.body.data.token;
  });

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  // Test 1: Authenticated normal user
  it("should allow a normal user to view upcoming events", async () => {
    await createTestEvent("EVT001", 5);

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].eventCode).toBe("EVT001");
  });

  // Test 2: Administrator access
  it("should allow an admin to view upcoming events", async () => {
    await createTestEvent("EVT001", 5);

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
  });

  // Test 3: Missing authentication
  it("should reject unauthenticated requests", async () => {
    const response = await request(app)
      .get("/api/events");

    expect(response.status).toBe(401);
  });

  // Test 4: Invalid JWT
  it("should reject requests with an invalid token", async () => {
    const response = await request(app)
      .get("/api/events")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  // Test 5: Exclude past events
  it("should return only upcoming events", async () => {
    await createTestEvent("PAST001", -5);
    await createTestEvent("FUTURE001", 5);
    await createTestEvent("FUTURE002", 10);

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);

    const eventCodes = response.body.data.map(
      (event: { eventCode: string }) => event.eventCode
    );

    expect(eventCodes).toContain("FUTURE001");
    expect(eventCodes).toContain("FUTURE002");
    expect(eventCodes).not.toContain("PAST001");
  });

  // Test 6: Chronological sorting
  it("should sort events by upcoming event date", async () => {
    await createTestEvent("EVT003", 15);
    await createTestEvent("EVT001", 2);
    await createTestEvent("EVT002", 7);

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);

    const eventCodes = response.body.data.map(
      (event: { eventCode: string }) => event.eventCode
    );

    expect(eventCodes).toEqual([
      "EVT001",
      "EVT002",
      "EVT003",
    ]);
  });

  // Test 7: Empty database
  it("should return an empty array when no events exist", async () => {
    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  // Test 8: Only past events exist
  it("should return an empty array when all events are past events", async () => {
    await createTestEvent("PAST001", -5);
    await createTestEvent("PAST002", -10);

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  // Test 9: Sold-out events
  it("should include upcoming sold-out events", async () => {
    await createTestEvent("SOLDOUT001", 5, 0);

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].seatsAvailable).toBe(0);
  });

  // Test 10: Price conversion
  it("should return ticket prices in rupees instead of paise", async () => {
    await createTestEvent("EVT001", 5, 100, 49999);

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data[0].ticketPrice).toBe(499.99);
  });

  // Test 11: Required event information
  it("should return all required event information", async () => {
    const event = await createTestEvent("EVT001", 5);

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);

    expect(response.body.data[0]).toEqual(
      expect.objectContaining({
        id: event._id.toString(),
        eventCode: "EVT001",
        name: "Event EVT001",
        venue: "Pune",
        category: "Technology",
        eventDate: expect.any(String),
        ticketPrice: 499,
        seatsAvailable: 100,
      })
    );
  });

  // Test 12: Event that has already started
  it("should exclude events that have already started today", async () => {
    await Event.create({
      eventCode: "STARTED001",
      name: "Started Event",
      venue: "Pune",
      category: "Music",
      eventDate: new Date(Date.now() - 1000),
      ticketPrice: 10000,
      seatsAvailable: 50,
    });

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });
});