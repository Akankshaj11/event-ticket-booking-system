import request from "supertest";

import app from "../../src/app";
import User from "../../src/models/User";
import Event from "../../src/models/Event";

import {
  connectTestDatabase,
  clearTestDatabase,
  disconnectTestDatabase,
} from "../helpers/database";

import { hashPassword } from "../../src/utils/password";
import Booking from "../../src/models/Booking";

import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll
} from "@jest/globals";

describe("POST /api/events", () => {
  let adminToken: string;
  let userToken: string;

  const createEventData = () => ({
    eventCode: "EVT001",
    name: "Tech Conference 2027",
    venue: "Pune Convention Centre",
    category: "Technology",
    eventDate: new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    ).toISOString(),
    ticketPrice: 499,
    seatsAvailable: 100,
  });

  beforeAll(async () => {
  console.log("STEP 1: Connecting to test database...");

  await connectTestDatabase();

  console.log("STEP 2: Database connected");

  await User.init();

  console.log("STEP 3: User indexes initialized");

  await Event.init();

  console.log("STEP 4: Event indexes initialized");
  await Booking.init();

  console.log("STEP 5: Booking indexes initialized");

}, 60000);

  beforeEach(async () => {
    await clearTestDatabase();

    const passwordHash = await hashPassword("Password123!");

    // Create administrator
    await User.create({
      name: "Test Admin",
      email: "admin@example.com",
      passwordHash,
      role: "ADMIN",
    });

    // Create normal user
    await User.create({
      name: "Test User",
      email: "user@example.com",
      passwordHash,
      role: "USER",
    });

    // Login administrator
    const adminLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: "admin@example.com",
        password: "Password123!",
      });

    expect(adminLogin.status).toBe(200);

    adminToken = adminLogin.body.data.token;

    // Login normal user
    const userLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: "user@example.com",
        password: "Password123!",
      });

    expect(userLogin.status).toBe(200);

    userToken = userLogin.body.data.token;
  });

  afterAll(async () => {
  console.log("Disconnecting test database...");

  await disconnectTestDatabase();

  console.log("Test database disconnected");
}, 30000);

  // Test 1: Successful event creation
  it("should allow an admin to create an event", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(createEventData());

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    expect(response.body.data.eventCode).toBe("EVT001");
    expect(response.body.data.name).toBe("Tech Conference 2027");
    expect(response.body.data.ticketPrice).toBe(499);
    expect(response.body.data.seatsAvailable).toBe(100);
    expect(response.body.data.id).toBeDefined();
  });

  // Test 2: Unauthenticated request
  it("should reject requests without authentication", async () => {
    const response = await request(app)
      .post("/api/events")
      .send(createEventData());

    expect(response.status).toBe(401);
  });

  // Test 3: Normal user
  it("should prevent normal users from creating events", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send(createEventData());

    expect(response.status).toBe(403);
  });

  // Test 4: Duplicate event code
  it("should reject duplicate event codes", async () => {
    const eventData = createEventData();

    const firstResponse = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(eventData);

    expect(firstResponse.status).toBe(201);

    const secondResponse = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(eventData);

    expect(secondResponse.status).toBe(409);
  });

  // Test 5: Missing event name
  it("should reject an event without a name", async () => {
    const { name, ...eventData } = createEventData();

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(eventData);

    expect(response.status).toBe(400);
  });

  // Test 6: Negative ticket price
  it("should reject a negative ticket price", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...createEventData(),
        ticketPrice: -500,
      });

    expect(response.status).toBe(400);
  });

  // Test 7: Negative available seats
  it("should reject negative available seats", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...createEventData(),
        seatsAvailable: -10,
      });

    expect(response.status).toBe(400);
  });

  // Test 8: Fractional available seats
  it("should reject fractional available seats", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...createEventData(),
        seatsAvailable: 10.5,
      });

    expect(response.status).toBe(400);
  });

  // Test 9: Invalid date
  it("should reject an invalid event date", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...createEventData(),
        eventDate: "invalid-date",
      });

    expect(response.status).toBe(400);
  });

  // Test 10: Missing event code
  it("should reject an event without an event code", async () => {
    const { eventCode, ...eventData } = createEventData();

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(eventData);

    expect(response.status).toBe(400);
  });

  // Test 11: Zero available seats
  it("should allow an event with zero available seats", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...createEventData(),
        seatsAvailable: 0,
      });

    expect(response.status).toBe(201);
    expect(response.body.data.seatsAvailable).toBe(0);
  });

  // Test 12: Free event
  it("should allow an event with zero ticket price", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...createEventData(),
        ticketPrice: 0,
      });

    expect(response.status).toBe(201);
    expect(response.body.data.ticketPrice).toBe(0);
  });

  // Test 13: Case-insensitive event code uniqueness
  it("should reject duplicate event codes regardless of case", async () => {
    const firstResponse = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(createEventData());

    expect(firstResponse.status).toBe(201);

    const secondResponse = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...createEventData(),
        eventCode: "evt001",
      });

    expect(secondResponse.status).toBe(409);
  });

  it("should persist the created event in MongoDB", async () => {
  const response = await request(app)
    .post("/api/events")
    .set("Authorization", `Bearer ${adminToken}`)
    .send(createEventData());

  expect(response.status).toBe(201);

  const event = await Event.findOne({
    eventCode: "EVT001",
  });

  expect(event).not.toBeNull();
  expect(event?.name).toBe("Tech Conference 2027");
  expect(event?.seatsAvailable).toBe(100);
});

it("should store ticket price in paise", async () => {
  const response = await request(app)
    .post("/api/events")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      ...createEventData(),
      ticketPrice: 499.99,
    });

  expect(response.status).toBe(201);
  expect(response.body.data.ticketPrice).toBe(499.99);

  const event = await Event.findOne({
    eventCode: "EVT001",
  });

  expect(event?.ticketPrice).toBe(49999);
});

it("should not create an event when a normal user sends a request", async () => {
  const response = await request(app)
    .post("/api/events")
    .set("Authorization", `Bearer ${userToken}`)
    .send(createEventData());

  expect(response.status).toBe(403);

  const count = await Event.countDocuments();

  expect(count).toBe(0);
});

it("should not create an event when validation fails", async () => {
  const response = await request(app)
    .post("/api/events")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      ...createEventData(),
      ticketPrice: -100,
    });

  expect(response.status).toBe(400);

  const count = await Event.countDocuments();

  expect(count).toBe(0);
});

it("should maintain only one event for a unique event code", async () => {
  const firstResponse = await request(app)
    .post("/api/events")
    .set("Authorization", `Bearer ${adminToken}`)
    .send(createEventData());

  expect(firstResponse.status).toBe(201);

  const secondResponse = await request(app)
    .post("/api/events")
    .set("Authorization", `Bearer ${adminToken}`)
    .send(createEventData());

  expect(secondResponse.status).toBe(409);

  const count = await Event.countDocuments({
    eventCode: "EVT001",
  });

  expect(count).toBe(1);
});

it("should prevent concurrent creation of duplicate event codes", async () => {
  const responses = await Promise.all([
    request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(createEventData()),

    request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(createEventData()),
  ]);

  const statuses = responses
    .map((response) => response.status)
    .sort((a, b) => a - b);

  expect(statuses).toEqual([201, 409]);

  const count = await Event.countDocuments({
    eventCode: "EVT001",
  });

  expect(count).toBe(1);
});
});