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

describe("GET /api/events/search", () => {
  let userToken: string;
  let adminToken: string;

  const DAY = 24 * 60 * 60 * 1000;

  const futureDate = (days: number) => {
    return new Date(Date.now() + days * DAY);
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

    // Create sample events
    await Event.insertMany([
      {
        eventCode: "TECH001",
        name: "Tech Conference",
        venue: "Pune Convention Centre",
        category: "Technology",
        eventDate: futureDate(5),
        ticketPrice: 49900,
        seatsAvailable: 100,
      },
      {
        eventCode: "MUSIC001",
        name: "Music Festival",
        venue: "Mumbai",
        category: "Music",
        eventDate: futureDate(10),
        ticketPrice: 99900,
        seatsAvailable: 50,
      },
      {
        eventCode: "TECH002",
        name: "AI Workshop",
        venue: "Pune",
        category: "Technology",
        eventDate: futureDate(15),
        ticketPrice: 29900,
        seatsAvailable: 25,
      },
      {
        eventCode: "SPORT001",
        name: "Cricket Tournament",
        venue: "Delhi",
        category: "Sports",
        eventDate: futureDate(20),
        ticketPrice: 149900,
        seatsAvailable: 0,
      },
      {
        eventCode: "PAST001",
        name: "Past Tech Event",
        venue: "Pune",
        category: "Technology",
        eventDate: futureDate(-5),
        ticketPrice: 19900,
        seatsAvailable: 100,
      },
    ]);
  }, 30000);

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  // Test 1: Authenticated user
  it("should allow authenticated users to search events", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveLength(4);
  });

  // Test 2: Administrator
  it("should allow administrators to search events", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
  });

  // Test 3: Missing authentication
  it("should reject unauthenticated requests", async () => {
    const response = await request(app)
      .get("/api/events/search");

    expect(response.status).toBe(401);
  });

  // Test 4: Invalid token
  it("should reject invalid JWT tokens", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  // Test 5: Search by name
  it("should search events by name", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({ name: "Tech Conference" })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].eventCode)
      .toBe("TECH001");
  });

  // Test 6: Partial name search
  it("should support partial name matching", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({ name: "Conference" })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].eventCode)
      .toBe("TECH001");
  });

  // Test 7: Case-insensitive search
  it("should perform case-insensitive name searches", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({ name: "TECH CONFERENCE" })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
  });

  // Test 8: Venue search
  it("should search events by venue", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({ venue: "Pune" })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
  });

  // Test 9: Category search
  it("should search events by category", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({ category: "Technology" })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
  });

  // Test 10: Case-insensitive category
  it("should perform case-insensitive category searches", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({ category: "technology" })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
  });

  // Test 11: Minimum price
  it("should filter events by minimum ticket price", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({ minPrice: 500 })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);

    expect(
      response.body.data.every(
        (event: { ticketPrice: number }) =>
          event.ticketPrice >= 500
      )
    ).toBe(true);
  });

  // Test 12: Maximum price
  it("should filter events by maximum ticket price", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({ maxPrice: 500 })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
  });

  // Test 13: Price range
  it("should filter events within a price range", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        minPrice: 300,
        maxPrice: 1000,
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);

    const codes = response.body.data.map(
      (event: { eventCode: string }) =>
        event.eventCode
    );

    expect(codes).toEqual([
      "TECH001",
      "MUSIC001",
    ]);
  });

  // Test 14: Inclusive price boundaries
  it("should include events matching exact price boundaries", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        minPrice: 499,
        maxPrice: 499,
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].ticketPrice)
      .toBe(499);
  });

  // Test 15: Starting date
  it("should filter events using a starting date", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        startDate: futureDate(12).toISOString(),
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
  });

  // Test 16: Ending date
  it("should filter events using an ending date", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        endDate: futureDate(12).toISOString(),
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
  });

  // Test 17: Date range
  it("should filter events within a date range", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        startDate: futureDate(7).toISOString(),
        endDate: futureDate(17).toISOString(),
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);

    const codes = response.body.data.map(
      (event: { eventCode: string }) =>
        event.eventCode
    );

    expect(codes).toEqual([
      "MUSIC001",
      "TECH002",
    ]);
  });

  // Test 18: Combined filters
  it("should support multiple filters simultaneously", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        venue: "Pune",
        category: "Technology",
        maxPrice: 400,
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].eventCode)
      .toBe("TECH002");
  });

  // Test 19: No matching results
  it("should return an empty array when no events match", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        name: "Nonexistent Event",
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  // Test 20: Exclude past events
  it("should exclude past events from search results", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        name: "Past Tech Event",
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  // Test 21: Include sold-out events
  it("should include upcoming sold-out events", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        category: "Sports",
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].seatsAvailable)
      .toBe(0);
  });

  // Test 22: Chronological sorting
  it("should sort search results by event date", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);

    const codes = response.body.data.map(
      (event: { eventCode: string }) =>
        event.eventCode
    );

    expect(codes).toEqual([
      "TECH001",
      "MUSIC001",
      "TECH002",
      "SPORT001",
    ]);
  });

  // Test 23: Negative price
  it("should reject negative ticket prices", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({ minPrice: -100 })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(400);
  });

  // Test 24: Invalid price
  it("should reject non-numeric ticket prices", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({ maxPrice: "abc" })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(400);
  });

  // Test 25: Invalid price range
  it("should reject a minimum price greater than maximum price", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        minPrice: 1000,
        maxPrice: 100,
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(400);
  });

  // Test 26: Invalid date
  it("should reject invalid dates", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        startDate: "invalid-date",
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(400);
  });

  // Test 27: Invalid date range
  it("should reject a starting date after the ending date", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        startDate: futureDate(20).toISOString(),
        endDate: futureDate(5).toISOString(),
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(400);
  });

  // Test 28: Regex safety
  it("should treat regex special characters as literal text", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        name: ".*",
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  // Test 29: Unsupported query parameters
  it("should reject unsupported search parameters", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        unknownFilter: "test",
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(400);
  });

  // Test 30: Search must not modify database
  it("should not modify event records during searching", async () => {
    const countBefore = await Event.countDocuments();

    const response = await request(app)
      .get("/api/events/search")
      .query({
        category: "Technology",
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);

    const countAfter = await Event.countDocuments();

    expect(countAfter).toBe(countBefore);
  });

  // Test 31: Inclusive ending date
  it("should include events throughout the specified ending day", async () => {
    const day = futureDate(30)
      .toISOString()
      .slice(0, 10);

    await Event.create({
      eventCode: "LATE001",
      name: "Late Evening Event",
      venue: "Pune",
      category: "Music",
      eventDate: new Date(`${day}T23:30:00.000Z`),
      ticketPrice: 10000,
      seatsAvailable: 20,
    });

    const response = await request(app)
      .get("/api/events/search")
      .query({
        name: "Late Evening Event",
        endDate: day,
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
  });

  // Test 32: Invalid calendar date
  it("should reject impossible calendar dates", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .query({
        startDate: "2027-02-30",
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(400);
  });
});