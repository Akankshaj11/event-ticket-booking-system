import request from "supertest";
import mongoose from "mongoose";

import app from "../../src/app";

import User from "../../src/models/User";
import Event from "../../src/models/Event";
import Booking from "../../src/models/Booking";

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

describe("POST /api/events/:id/add-seats", () => {
  let adminToken: string;
  let userToken: string;
  let eventId: string;

  const DAY = 24 * 60 * 60 * 1000;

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
      eventDate: new Date(Date.now() + 7 * DAY),
      ticketPrice: 49900,
      seatsAvailable: 100,
    });

    eventId = event._id.toString();

  }, 30000);

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  // Reusable add seats request
  const addSeats = (
    seats: unknown,
    token = adminToken,
    id = eventId
  ) => {
    return request(app)
      .post(`/api/events/${id}/add-seats`)
      .set("Authorization", `Bearer ${token}`)
      .send({ seats });
  };

  // Test 1: Successful seat addition
  it("should allow administrators to add available seats", async () => {
    const response = await addSeats(50);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.data.seatsAvailable)
      .toBe(150);
  });

  // Test 2: Persist seats in MongoDB
  it("should persist the updated seat count in MongoDB", async () => {
    const response = await addSeats(25);

    expect(response.status).toBe(200);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(125);
  });

  // Test 3: Add one seat
  it("should allow adding a single seat", async () => {
    const response = await addSeats(1);

    expect(response.status).toBe(200);

    expect(response.body.data.seatsAvailable)
      .toBe(101);
  });

  // Test 4: Missing authentication
  it("should reject unauthenticated requests", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .send({
        seats: 50,
      });

    expect(response.status).toBe(401);
  });

  // Test 5: Invalid JWT
  it("should reject invalid authentication tokens", async () => {
    const response = await addSeats(
      50,
      "invalid-token"
    );

    expect(response.status).toBe(401);
  });

  // Test 6: Normal user forbidden
  it("should prevent normal users from adding seats", async () => {
    const response = await addSeats(
      50,
      userToken
    );

    expect(response.status).toBe(403);
  });

  // Test 7: Invalid event ID
  it("should reject an invalid event ID", async () => {
    const response = await addSeats(
      50,
      adminToken,
      "invalid-event-id"
    );

    expect(response.status).toBe(400);
  });

  // Test 8: Event not found
  it("should return 404 when the event does not exist", async () => {
    const nonexistentId =
      new mongoose.Types.ObjectId().toString();

    const response = await addSeats(
      50,
      adminToken,
      nonexistentId
    );

    expect(response.status).toBe(404);

    expect(response.body.message)
      .toBe("Event not found");
  });

  // Test 9: Zero seats
  it("should reject adding zero seats", async () => {
    const response = await addSeats(0);

    expect(response.status).toBe(400);
  });

  // Test 10: Negative seats
  it("should reject negative seat quantities", async () => {
    const response = await addSeats(-10);

    expect(response.status).toBe(400);
  });

  // Test 11: Fractional seats
  it("should reject fractional seat quantities", async () => {
    const response = await addSeats(5.5);

    expect(response.status).toBe(400);
  });

  // Test 12: String seat quantity
  it("should reject seat quantities provided as strings", async () => {
    const response = await addSeats("50");

    expect(response.status).toBe(400);
  });

  // Test 13: Missing seats field
  it("should reject requests without a seat quantity", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({});

    expect(response.status).toBe(400);
  });

  // Test 14: Null value
  it("should reject null seat quantities", async () => {
    const response = await addSeats(null);

    expect(response.status).toBe(400);
  });

  // Test 15: Boolean value
  it("should reject boolean seat quantities", async () => {
    const response = await addSeats(true);

    expect(response.status).toBe(400);
  });

  // Test 16: Preserve seats on invalid request
  it("should preserve available seats when validation fails", async () => {
    const response = await addSeats(-50);

    expect(response.status).toBe(400);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(100);
  });

  // Test 17: Preserve seats on unauthorized request
  it("should preserve available seats when authorization fails", async () => {
    const response = await addSeats(
      50,
      userToken
    );

    expect(response.status).toBe(403);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(100);
  });

  // Test 18: Restock sold-out event
  it("should allow administrators to add seats to sold-out events", async () => {
    await Event.findByIdAndUpdate(eventId, {
      seatsAvailable: 0,
    });

    const response = await addSeats(50);

    expect(response.status).toBe(200);

    expect(response.body.data.seatsAvailable)
      .toBe(50);
  });

  // Test 19: Multiple seat additions
  it("should accumulate seats across multiple valid requests", async () => {
    const first = await addSeats(20);
    const second = await addSeats(30);
    const third = await addSeats(50);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(third.status).toBe(200);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(200);
  });

  // Test 20: Preserve other event information
  it("should not modify other event properties", async () => {
    const before = await Event.findById(eventId);

    const response = await addSeats(50);

    expect(response.status).toBe(200);

    const after = await Event.findById(eventId);

    expect(after?.eventCode).toBe(before?.eventCode);
    expect(after?.name).toBe(before?.name);
    expect(after?.venue).toBe(before?.venue);
    expect(after?.category).toBe(before?.category);
    expect(after?.ticketPrice).toBe(before?.ticketPrice);
    expect(after?.eventDate).toEqual(before?.eventDate);

    expect(after?.seatsAvailable).toBe(150);
  });

  // Test 21: Reject unexpected fields
  it("should reject requests attempting to modify unrelated event fields", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        seats: 50,
        ticketPrice: 0,
        name: "Modified Event",
      });

    expect(response.status).toBe(400);

    const event = await Event.findById(eventId);

    expect(event?.ticketPrice).toBe(49900);
    expect(event?.name).toBe("Tech Conference");
    expect(event?.seatsAvailable).toBe(100);
  });

  // Test 22: Preserve existing bookings
  it("should preserve existing booking records when seats are added", async () => {
    const bookingResponse = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        tickets: 3,
      });

    expect(bookingResponse.status).toBe(201);

    const bookingId = bookingResponse.body.data.id;

    const response = await addSeats(50);

    expect(response.status).toBe(200);

    const event = await Event.findById(eventId);

    const booking = await Booking.findById(
      bookingId
    );

    expect(event?.seatsAvailable).toBe(147);
    expect(booking?.tickets).toBe(3);
    expect(booking?.status).toBe("CONFIRMED");
    expect(booking?.totalPrice).toBe(149700);
    expect(await Booking.countDocuments()).toBe(1);
  });

  // Test 23: Concurrent seat additions
  it("should correctly handle concurrent seat addition requests", async () => {
    const responses = await Promise.all([
      addSeats(20),
      addSeats(30),
      addSeats(50),
    ]);

    responses.forEach((response) => {
      expect(response.status).toBe(200);
    });

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(200);
  });

  // Test 24: Concurrent booking and seat addition
  it("should maintain correct seat availability during concurrent booking and seat addition", async () => {
    const [seatResponse, bookingResponse] =
      await Promise.all([
        addSeats(50),

        request(app)
          .post(`/api/events/${eventId}/book`)
          .set("Authorization", `Bearer ${userToken}`)
          .send({
            tickets: 10,
          }),
      ]);

    expect(seatResponse.status).toBe(200);
    expect(bookingResponse.status).toBe(201);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(140);

    expect(await Booking.countDocuments()).toBe(1);
  });

  // Test 25: Unsafe input quantity
  it("should reject seat quantities exceeding the safe integer limit", async () => {
    const response = await addSeats(
      Number.MAX_SAFE_INTEGER + 1
    );

    expect(response.status).toBe(400);
  });

  // Test 26: Prevent seat count overflow
  it("should prevent the total seat count from exceeding the safe integer limit", async () => {
    await Event.findByIdAndUpdate(eventId, {
      seatsAvailable:
        Number.MAX_SAFE_INTEGER - 10,
    });

    const response = await addSeats(20);

    expect(response.status).toBe(409);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(
      Number.MAX_SAFE_INTEGER - 10
    );
  });

  // Test 27: Concurrent overflow protection
  it("should prevent overflow during concurrent seat additions", async () => {
    await Event.findByIdAndUpdate(eventId, {
      seatsAvailable:
        Number.MAX_SAFE_INTEGER - 10,
    });

    const responses = await Promise.all([
      addSeats(10),
      addSeats(10),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([200, 409]);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(
      Number.MAX_SAFE_INTEGER
    );
  });

  // Test 28: Response structure
  it("should return all required updated event information", async () => {
    const response = await addSeats(50);

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual(
      expect.objectContaining({
        id: eventId,
        eventCode: "EVT001",
        name: "Tech Conference",
        venue: "Pune",
        category: "Technology",
        eventDate: expect.any(String),
        ticketPrice: 499,
        seatsAvailable: 150,
      })
    );
  });

  // Test 29: Booking after restocking
  it("should allow users to book tickets after a sold-out event is restocked", async () => {
    await Event.findByIdAndUpdate(eventId, {
      seatsAvailable: 0,
    });

    const seatResponse = await addSeats(10);

    expect(seatResponse.status).toBe(200);

    const bookingResponse = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        tickets: 3,
      });

    expect(bookingResponse.status).toBe(201);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(7);
  });

  // Test 30: Concurrent cancellation and seat addition
  it("should maintain correct seat availability during concurrent cancellation and seat addition", async () => {
    const bookingResponse = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        tickets: 3,
      });

    expect(bookingResponse.status).toBe(201);

    const bookingId = bookingResponse.body.data.id;

    const [seatResponse, cancelResponse] =
      await Promise.all([
        addSeats(50),

        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set("Authorization", `Bearer ${userToken}`),
      ]);

    expect(seatResponse.status).toBe(200);
    expect(cancelResponse.status).toBe(200);

    const event = await Event.findById(eventId);

    const booking = await Booking.findById(
      bookingId
    );

    expect(event?.seatsAvailable).toBe(150);
    expect(booking?.status).toBe("CANCELLED");
  });
});