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
  afterAll,
  jest
} from "@jest/globals";

describe("POST /api/events/:id/book", () => {
  let userToken: string;
  let secondUserToken: string;
  let adminToken: string;
  let userId: string;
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

    const user = await User.create({
      name: "Test User",
      email: "user@example.com",
      passwordHash,
      role: "USER",
    });

    userId = user._id.toString();

    await User.create({
      name: "Second User",
      email: "second@example.com",
      passwordHash,
      role: "USER",
    });

    await User.create({
      name: "Test Admin",
      email: "admin@example.com",
      passwordHash,
      role: "ADMIN",
    });

    const userLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: "user@example.com",
        password: "Password123!",
      });

    expect(userLogin.status).toBe(200);

    userToken = userLogin.body.data.token;

    const secondLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: "second@example.com",
        password: "Password123!",
      });

    expect(secondLogin.status).toBe(200);

    secondUserToken = secondLogin.body.data.token;

    const adminLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: "admin@example.com",
        password: "Password123!",
      });

    expect(adminLogin.status).toBe(200);

    adminToken = adminLogin.body.data.token;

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

  const bookTickets = (
    tickets: unknown,
    token = userToken,
    id = eventId
  ) => {
    return request(app)
      .post(`/api/events/${id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets });
  };

  // Test 1: Successful booking
  it("should allow a user to book tickets", async () => {
    const response = await bookTickets(2);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.tickets).toBe(2);
    expect(response.body.data.status).toBe("CONFIRMED");
  });

  // Test 2: Correct total price
  it("should calculate the correct total booking price", async () => {
    const response = await bookTickets(3);

    expect(response.status).toBe(201);
    expect(response.body.data.totalPrice).toBe(1497);
  });

  // Test 3: Reduce available seats
  it("should reduce available seats after booking", async () => {
    const response = await bookTickets(4);

    expect(response.status).toBe(201);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(96);
  });

  // Test 4: Persist booking
  it("should save the booking in MongoDB", async () => {
    const response = await bookTickets(2);

    expect(response.status).toBe(201);

    const booking = await Booking.findById(
      response.body.data.id
    );

    expect(booking).not.toBeNull();
    expect(booking?.userId.toString()).toBe(userId);
    expect(booking?.eventId.toString()).toBe(eventId);
    expect(booking?.tickets).toBe(2);
    expect(booking?.totalPrice).toBe(99800);
    expect(booking?.status).toBe("CONFIRMED");
    expect(booking?.bookedAt).toBeInstanceOf(Date);
  });

  // Test 5: Missing authentication
  it("should reject unauthenticated bookings", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .send({ tickets: 2 });

    expect(response.status).toBe(401);
  });

  // Test 6: Invalid JWT
  it("should reject invalid authentication tokens", async () => {
    const response = await bookTickets(
      2,
      "invalid-token"
    );

    expect(response.status).toBe(401);
  });

  // Test 7: Administrator booking
  it("should allow authenticated administrators to book tickets", async () => {
    const response = await bookTickets(
      2,
      adminToken
    );

    expect(response.status).toBe(201);
  });

  // Test 8: Invalid event ID
  it("should reject an invalid event ID", async () => {
    const response = await bookTickets(
      2,
      userToken,
      "invalid-id"
    );

    expect(response.status).toBe(400);
  });

  // Test 9: Event does not exist
  it("should return 404 when the event does not exist", async () => {
    const nonexistentId =
      new mongoose.Types.ObjectId().toString();

    const response = await bookTickets(
      2,
      userToken,
      nonexistentId
    );

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Event not found");
  });

  // Test 10: Zero tickets
  it("should reject booking zero tickets", async () => {
    const response = await bookTickets(0);

    expect(response.status).toBe(400);
  });

  // Test 11: Negative tickets
  it("should reject negative ticket quantities", async () => {
    const response = await bookTickets(-2);

    expect(response.status).toBe(400);
  });

  // Test 12: Fractional tickets
  it("should reject fractional ticket quantities", async () => {
    const response = await bookTickets(2.5);

    expect(response.status).toBe(400);
  });

  // Test 13: String ticket quantity
  it("should reject ticket quantities provided as strings", async () => {
    const response = await bookTickets("2");

    expect(response.status).toBe(400);
  });

  // Test 14: Missing tickets
  it("should reject requests without ticket quantity", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({});

    expect(response.status).toBe(400);
  });

  // Test 15: Insufficient seats
  it("should reject bookings exceeding available seats", async () => {
    const response = await bookTickets(101);

    expect(response.status).toBe(409);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(100);
    expect(await Booking.countDocuments()).toBe(0);
  });

  // Test 16: Sold-out event
  it("should reject bookings for sold-out events", async () => {
    await Event.findByIdAndUpdate(eventId, {
      seatsAvailable: 0,
    });

    const response = await bookTickets(1);

    expect(response.status).toBe(409);
    expect(await Booking.countDocuments()).toBe(0);
  });

  // Test 17: Book all remaining seats
  it("should allow booking exactly the available seats", async () => {
    const response = await bookTickets(100);

    expect(response.status).toBe(201);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(0);
  });

  // Test 18: Past event
  it("should reject bookings for past events", async () => {
    await Event.findByIdAndUpdate(eventId, {
      eventDate: new Date(Date.now() - DAY),
    });

    const response = await bookTickets(2);

    expect(response.status).toBe(409);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(100);
    expect(await Booking.countDocuments()).toBe(0);
  });

  // Test 19: Already started event
  it("should reject bookings for events that have already started", async () => {
    await Event.findByIdAndUpdate(eventId, {
      eventDate: new Date(Date.now() - 1000),
    });

    const response = await bookTickets(1);

    expect(response.status).toBe(409);
  });

  // Test 20: Invalid booking must not change seats
  it("should preserve available seats when validation fails", async () => {
    const response = await bookTickets(-5);

    expect(response.status).toBe(400);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(100);
    expect(await Booking.countDocuments()).toBe(0);
  });

  // Test 21: Unauthorized request must not change seats
  it("should preserve available seats when authentication fails", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .send({ tickets: 5 });

    expect(response.status).toBe(401);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(100);
    expect(await Booking.countDocuments()).toBe(0);
  });

  // Test 22: Multiple bookings by same user
  it("should allow multiple valid bookings by the same user", async () => {
    const firstResponse = await bookTickets(2);
    const secondResponse = await bookTickets(3);

    expect(firstResponse.status).toBe(201);
    expect(secondResponse.status).toBe(201);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(95);

    expect(
      await Booking.countDocuments({ userId })
    ).toBe(2);
  });

  // Test 23: Free event
  it("should allow booking tickets for free events", async () => {
    await Event.findByIdAndUpdate(eventId, {
      ticketPrice: 0,
    });

    const response = await bookTickets(2);

    expect(response.status).toBe(201);
    expect(response.body.data.totalPrice).toBe(0);
  });

  // Test 24: Decimal price accuracy
  it("should calculate decimal ticket prices accurately", async () => {
    await Event.findByIdAndUpdate(eventId, {
      ticketPrice: 49999,
    });

    const response = await bookTickets(3);

    expect(response.status).toBe(201);
    expect(response.body.data.totalPrice).toBe(1499.97);

    const booking = await Booking.findById(
      response.body.data.id
    );

    expect(booking?.totalPrice).toBe(149997);
  });

  // Test 25: Reject client-supplied price
  it("should reject client-supplied booking prices", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        tickets: 2,
        totalPrice: 1,
      });

    expect(response.status).toBe(400);
    expect(await Booking.countDocuments()).toBe(0);
  });

  // Test 26: Reject client-supplied user ID
  it("should reject client-supplied user IDs", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        tickets: 2,
        userId: new mongoose.Types.ObjectId().toString(),
      });

    expect(response.status).toBe(400);
    expect(await Booking.countDocuments()).toBe(0);
  });

  // Test 27: Historical price preservation
  it("should preserve booking price after event price changes", async () => {
    const response = await bookTickets(2);

    expect(response.status).toBe(201);

    await Event.findByIdAndUpdate(eventId, {
      ticketPrice: 99900,
    });

    const booking = await Booking.findById(
      response.body.data.id
    );

    expect(booking?.totalPrice).toBe(99800);
  });

  // Test 28: Prevent concurrent overbooking
  it("should prevent overbooking during concurrent requests", async () => {
    await Event.findByIdAndUpdate(eventId, {
      seatsAvailable: 5,
    });

    const responses = await Promise.all([
      bookTickets(4, userToken),
      bookTickets(4, secondUserToken),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(1);
    expect(await Booking.countDocuments()).toBe(1);
  });

  // Test 29: Concurrent valid bookings
  it("should allow concurrent bookings when sufficient seats exist", async () => {
    await Event.findByIdAndUpdate(eventId, {
      seatsAvailable: 10,
    });

    const responses = await Promise.all([
      bookTickets(4, userToken),
      bookTickets(5, secondUserToken),
    ]);

    expect(
      responses.every(
        (response) => response.status === 201
      )
    ).toBe(true);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(1);
    expect(await Booking.countDocuments()).toBe(2);
  });

  // Test 30: Booking response structure
  it("should return all required booking information", async () => {
    const response = await bookTickets(2);

    expect(response.status).toBe(201);

    expect(response.body.data).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        userId,
        eventId,
        tickets: 2,
        totalPrice: 998,
        bookedAt: expect.any(String),
        status: "CONFIRMED",
      })
    );
  });

  // Test 31: Transaction rollback
  it("should restore seats if booking creation fails", async () => {
    const createSpy = jest
      .spyOn(Booking, "create")
      .mockRejectedValueOnce(
        new Error("Simulated booking creation failure")
      );

    try {
      const response = await bookTickets(3);

      expect(response.status).toBe(500);

      const event = await Event.findById(eventId);

      expect(event?.seatsAvailable).toBe(100);
      expect(await Booking.countDocuments()).toBe(0);

    } finally {
      createSpy.mockRestore();
    }
  });

// Test 32: Prevent deletion of booked event
it("should prevent deleting an event with existing bookings", async () => {
  const bookingResponse = await bookTickets(2);

  expect(bookingResponse.status).toBe(201);

  const response = await request(app)
    .delete(`/api/events/${eventId}`)
    .set("Authorization", `Bearer ${adminToken}`);

  expect(response.status).toBe(409);

  expect(
    await Event.findById(eventId)
  ).not.toBeNull();

  expect(
    await Booking.countDocuments({ eventId })
  ).toBe(1);
});

// Test 33: Preserve cancelled booking history
it("should prevent deleting an event with cancelled booking history", async () => {
  const bookingResponse = await bookTickets(2);

  expect(bookingResponse.status).toBe(201);

  await Booking.findByIdAndUpdate(
    bookingResponse.body.data.id,
    {
      status: "CANCELLED",
      cancelledAt: new Date(),
    }
  );

  const response = await request(app)
    .delete(`/api/events/${eventId}`)
    .set("Authorization", `Bearer ${adminToken}`);

  expect(response.status).toBe(409);

  expect(
    await Event.findById(eventId)
  ).not.toBeNull();
});

// Test 34: Concurrent booking and deletion
it("should prevent orphaned bookings during concurrent booking and deletion", async () => {
  const [bookingResponse, deleteResponse] =
    await Promise.all([
      bookTickets(2),

      request(app)
        .delete(`/api/events/${eventId}`)
        .set(
          "Authorization",
          `Bearer ${adminToken}`
        ),
    ]);

  const event = await Event.findById(eventId);

  const bookings = await Booking.find({
    eventId,
  });

  if (bookingResponse.status === 201) {
    expect(deleteResponse.status).toBe(409);
    expect(event).not.toBeNull();
    expect(bookings).toHaveLength(1);
    expect(event?.seatsAvailable).toBe(98);
  } else {
    expect(bookingResponse.status).toBe(404);
    expect(deleteResponse.status).toBe(200);
    expect(event).toBeNull();
    expect(bookings).toHaveLength(0);
  }
});
});