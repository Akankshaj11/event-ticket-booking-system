import request from "supertest";
import mongoose from "mongoose";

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

describe("PUT /api/events/:id", () => {
  let adminToken: string;
  let userToken: string;
  let eventId: string;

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

    // Create an event in the test database
    const event = await Event.create({
      eventCode: "EVT001",
      name: "Tech Conference",
      venue: "Pune",
      category: "Technology",
      eventDate: new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
      ),
      ticketPrice: 49900,
      seatsAvailable: 100,
    });

    eventId = event._id.toString();
  });

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  // Test 1: Successful update
  it("should allow an admin to update an event", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Tech Conference",
        venue: "Mumbai",
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.data.name)
      .toBe("Updated Tech Conference");

    expect(response.body.data.venue)
      .toBe("Mumbai");
  });

  // Test 2: Unauthenticated request
  it("should reject unauthenticated requests", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .send({
        name: "Updated Event",
      });

    expect(response.status).toBe(401);
  });

  // Test 3: Normal user access
  it("should prevent normal users from updating events", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        name: "Updated Event",
      });

    expect(response.status).toBe(403);
  });

  // Test 4: Invalid event ID
  it("should reject an invalid event ID", async () => {
    const response = await request(app)
      .put("/api/events/invalid-id")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Event",
      });

    expect(response.status).toBe(400);
  });

  // Test 5: Event does not exist
  it("should return 404 when the event does not exist", async () => {
    const nonexistentId =
      new mongoose.Types.ObjectId().toString();

    const response = await request(app)
      .put(`/api/events/${nonexistentId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Event",
      });

    expect(response.status).toBe(404);
  });

  // Test 6: Partial update
  it("should preserve fields that are not updated", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "New Event Name",
      });

    expect(response.status).toBe(200);
    expect(response.body.data.name).toBe("New Event Name");
    expect(response.body.data.venue).toBe("Pune");
    expect(response.body.data.category).toBe("Technology");
    expect(response.body.data.ticketPrice).toBe(499);
    expect(response.body.data.seatsAvailable).toBe(100);
  });

  // Test 7: Update event code
  it("should allow updating the event code", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "EVT002",
      });

    expect(response.status).toBe(200);
    expect(response.body.data.eventCode).toBe("EVT002");
  });

  // Test 8: Same event code
  it("should allow retaining the existing event code", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "EVT001",
        name: "Updated Conference",
      });

    expect(response.status).toBe(200);
    expect(response.body.data.eventCode).toBe("EVT001");
  });

  // Test 9: Duplicate event code
  it("should reject an event code belonging to another event", async () => {
    await Event.create({
      eventCode: "EVT002",
      name: "Music Festival",
      venue: "Mumbai",
      category: "Music",
      eventDate: new Date(
        Date.now() + 86400000
      ),
      ticketPrice: 99900,
      seatsAvailable: 50,
    });

    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "EVT002",
      });

    expect(response.status).toBe(409);
  });

  // Test 10: Negative ticket price
  it("should reject a negative ticket price", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ticketPrice: -500,
      });

    expect(response.status).toBe(400);
  });

  // Test 11: Invalid event date
  it("should reject an invalid event date", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventDate: "invalid-date",
      });

    expect(response.status).toBe(400);
  });

  // Test 12: Empty request body
  it("should reject an empty update request", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({});

    expect(response.status).toBe(400);
  });

  // Test 13: Update ticket price
  it("should update ticket price and store it in paise", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ticketPrice: 799.99,
      });

    expect(response.status).toBe(200);
    expect(response.body.data.ticketPrice).toBe(799.99);

    const event = await Event.findById(eventId);

    expect(event?.ticketPrice).toBe(79999);
  });

  // Test 14: Database persistence
  it("should persist updated event details in MongoDB", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Conference",
        category: "Education",
      });

    expect(response.status).toBe(200);

    const event = await Event.findById(eventId);

    expect(event?.name).toBe("Updated Conference");
    expect(event?.category).toBe("Education");
  });

  // Test 15: Prevent direct seat modification
  it("should reject direct modification of available seats", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        seatsAvailable: 500,
      });

    expect(response.status).toBe(400);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(100);
  });

  // Test 16: Invalid request must not modify event
  it("should not modify an event when validation fails", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Invalid Update",
        ticketPrice: -100,
      });

    expect(response.status).toBe(400);

    const event = await Event.findById(eventId);

    expect(event?.name).toBe("Tech Conference");
    expect(event?.ticketPrice).toBe(49900);
  });

  // Test 17: Unauthorized update must not modify event
  it("should not modify an event when access is denied", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        name: "Unauthorized Update",
      });

    expect(response.status).toBe(403);

    const event = await Event.findById(eventId);

    expect(event?.name).toBe("Tech Conference");
  });

  // Test 18: Case-insensitive uniqueness
  it("should reject duplicate event codes regardless of case", async () => {
    await Event.create({
      eventCode: "EVT002",
      name: "Another Event",
      venue: "Mumbai",
      category: "Music",
      eventDate: new Date(
        Date.now() + 86400000
      ),
      ticketPrice: 99900,
      seatsAvailable: 50,
    });

    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "evt002",
      });

    expect(response.status).toBe(409);
  });

  // Test 19: Unknown fields
  it("should reject unsupported update fields", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Event",
        createdAt: "2025-01-01",
      });

    expect(response.status).toBe(400);
  });

  // Test 20: Concurrent duplicate updates
  it("should prevent concurrent updates to the same event code", async () => {
    const secondEvent = await Event.create({
      eventCode: "EVT002",
      name: "Second Event",
      venue: "Mumbai",
      category: "Music",
      eventDate: new Date(
        Date.now() + 86400000
      ),
      ticketPrice: 99900,
      seatsAvailable: 50,
    });

    const responses = await Promise.all([
      request(app)
        .put(`/api/events/${eventId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          eventCode: "SHARED001",
        }),

      request(app)
        .put(`/api/events/${secondEvent._id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          eventCode: "SHARED001",
        }),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([200, 409]);

    const count = await Event.countDocuments({
      eventCode: "SHARED001",
    });

    expect(count).toBe(1);
  });
});