import request from "supertest";
import mongoose from "mongoose";

import app from "../../src/app";
import User from "../../src/models/User";
import Event from "../../src/models/Event";

import { hashPassword } from "../../src/utils/password";
import Booking from "../../src/models/Booking";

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

describe("DELETE /api/events/:id", () => {
  let adminToken: string;
  let userToken: string;
  let eventId: string;

  beforeAll(async () => {
  await connectTestDatabase();

  await User.init();
  await Event.init();
  await Booking.init();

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

    // Create test event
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

  // Test 1: Successful deletion
  it("should allow an admin to delete an event", async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.message)
      .toBe("Event deleted successfully");
  });

  // Test 2: Unauthenticated request
  it("should reject unauthenticated requests", async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`);

    expect(response.status).toBe(401);
  });

  // Test 3: Normal user access
  it("should prevent normal users from deleting events", async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(403);
  });

  // Test 4: Invalid JWT
  it("should reject requests with an invalid token", async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  // Test 5: Invalid event ID
  it("should reject an invalid event ID", async () => {
    const response = await request(app)
      .delete("/api/events/invalid-id")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(400);
  });

  // Test 6: Event does not exist
  it("should return 404 when the event does not exist", async () => {
    const nonexistentId =
      new mongoose.Types.ObjectId().toString();

    const response = await request(app)
      .delete(`/api/events/${nonexistentId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Event not found");
  });

  // Test 7: Database deletion
  it("should permanently remove the event from MongoDB", async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);

    const event = await Event.findById(eventId);

    expect(event).toBeNull();
  });

  // Test 8: Double deletion
  it("should reject deletion of an already deleted event", async () => {
    const firstResponse = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(firstResponse.status).toBe(200);

    const secondResponse = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(secondResponse.status).toBe(404);
  });

  // Test 9: Unauthorized request must not delete event
  it("should preserve the event when access is denied", async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(403);

    const event = await Event.findById(eventId);

    expect(event).not.toBeNull();
  });

  // Test 10: Unauthenticated request must not delete event
  it("should preserve the event when authentication is missing", async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`);

    expect(response.status).toBe(401);

    const event = await Event.findById(eventId);

    expect(event).not.toBeNull();
  });

  // Test 11: Other events must remain unaffected
  it("should not delete other events", async () => {
    const secondEvent = await Event.create({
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
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);

    const deletedEvent = await Event.findById(eventId);

    const remainingEvent = await Event.findById(
      secondEvent._id
    );

    expect(deletedEvent).toBeNull();
    expect(remainingEvent).not.toBeNull();
    expect(await Event.countDocuments()).toBe(1);
  });

  // Test 12: Deleted event must not appear in upcoming events
  it("should exclude deleted events from upcoming events", async () => {
    const deleteResponse = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(deleteResponse.status).toBe(200);

    const eventsResponse = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(eventsResponse.status).toBe(200);
    expect(eventsResponse.body.data).toEqual([]);
  });

  // Test 13: Concurrent deletion
  it("should handle concurrent deletion requests safely", async () => {
    const responses = await Promise.all([
      request(app)
        .delete(`/api/events/${eventId}`)
        .set("Authorization", `Bearer ${adminToken}`),

      request(app)
        .delete(`/api/events/${eventId}`)
        .set("Authorization", `Bearer ${adminToken}`),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([200, 404]);

    const event = await Event.findById(eventId);

    expect(event).toBeNull();
  });
});