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

describe("POST /api/bookings/:id/cancel", () => {
  let userToken: string;
  let secondUserToken: string;
  let adminToken: string;

  let userId: string;
  let eventId: string;
  let bookingId: string;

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

    // Create booking owner
    const user = await User.create({
      name: "Test User",
      email: "user@example.com",
      passwordHash,
      role: "USER",
    });

    userId = user._id.toString();

    // Create second user
    await User.create({
      name: "Second User",
      email: "second@example.com",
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

    // Login booking owner
    const userLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: "user@example.com",
        password: "Password123!",
      });

    expect(userLogin.status).toBe(200);

    userToken = userLogin.body.data.token;

    // Login second user
    const secondLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: "second@example.com",
        password: "Password123!",
      });

    expect(secondLogin.status).toBe(200);

    secondUserToken = secondLogin.body.data.token;

    // Login administrator
    const adminLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: "admin@example.com",
        password: "Password123!",
      });

    expect(adminLogin.status).toBe(200);

    adminToken = adminLogin.body.data.token;

    // Create upcoming event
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

    // Book three tickets
    const bookingResponse = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        tickets: 3,
      });

    expect(bookingResponse.status).toBe(201);

    bookingId = bookingResponse.body.data.id;

    const updatedEvent = await Event.findById(
      eventId
    );

    expect(updatedEvent?.seatsAvailable).toBe(97);

  }, 30000);

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  // Reusable cancellation request
  const cancelBooking = (
    id = bookingId,
    token = userToken
  ) => {
    return request(app)
      .post(`/api/bookings/${id}/cancel`)
      .set("Authorization", `Bearer ${token}`);
  };

  // Test 1: Successful cancellation
  it("should allow the booking owner to cancel a confirmed booking", async () => {
    const response = await cancelBooking();

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe("CANCELLED");
  });

  // Test 2: Restore available seats
  it("should restore available seats after cancellation", async () => {
    const response = await cancelBooking();

    expect(response.status).toBe(200);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(100);
  });

  // Test 3: Persist cancelled status
  it("should update booking status in MongoDB", async () => {
    const response = await cancelBooking();

    expect(response.status).toBe(200);

    const booking = await Booking.findById(
      bookingId
    );

    expect(booking?.status).toBe("CANCELLED");
  });

  // Test 4: Cancellation timestamp
  it("should store the cancellation timestamp", async () => {
    const response = await cancelBooking();

    expect(response.status).toBe(200);

    const booking = await Booking.findById(
      bookingId
    );

    expect(booking?.cancelledAt)
      .toBeInstanceOf(Date);

    expect(response.body.data.cancelledAt)
      .toEqual(expect.any(String));
  });

  // Test 5: Preserve booking record
  it("should preserve the original booking record", async () => {
    const response = await cancelBooking();

    expect(response.status).toBe(200);

    const booking = await Booking.findById(
      bookingId
    );

    expect(booking).not.toBeNull();
    expect(await Booking.countDocuments()).toBe(1);
  });

  // Test 6: Preserve historical price
  it("should preserve the original booking price", async () => {
    const response = await cancelBooking();

    expect(response.status).toBe(200);

    const booking = await Booking.findById(
      bookingId
    );

    expect(booking?.totalPrice).toBe(149700);
    expect(response.body.data.totalPrice).toBe(1497);
  });

  // Test 7: Preserve ticket quantity
  it("should preserve the original ticket quantity", async () => {
    const response = await cancelBooking();

    expect(response.status).toBe(200);

    const booking = await Booking.findById(
      bookingId
    );

    expect(booking?.tickets).toBe(3);
  });

  // Test 8: Missing authentication
  it("should reject unauthenticated cancellation requests", async () => {
    const response = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`);

    expect(response.status).toBe(401);
  });

  // Test 9: Invalid JWT
  it("should reject invalid JWT tokens", async () => {
    const response = await cancelBooking(
      bookingId,
      "invalid-token"
    );

    expect(response.status).toBe(401);
  });

  // Test 10: Another user cannot cancel
  it("should prevent users from cancelling another user's booking", async () => {
    const response = await cancelBooking(
      bookingId,
      secondUserToken
    );

    expect(response.status).toBe(403);

    const booking = await Booking.findById(
      bookingId
    );

    expect(booking?.status).toBe("CONFIRMED");
  });

  // Test 11: Administrator cannot cancel another user's booking
  it("should prevent administrators from cancelling bookings they do not own", async () => {
    const response = await cancelBooking(
      bookingId,
      adminToken
    );

    expect(response.status).toBe(403);
  });

  // Test 12: Invalid booking ID
  it("should reject an invalid booking ID", async () => {
    const response = await cancelBooking(
      "invalid-booking-id"
    );

    expect(response.status).toBe(400);
  });

  // Test 13: Booking not found
  it("should return 404 when the booking does not exist", async () => {
    const nonexistentId =
      new mongoose.Types.ObjectId().toString();

    const response = await cancelBooking(
      nonexistentId
    );

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      "Booking not found"
    );
  });

  // Test 14: Double cancellation
  it("should reject cancellation of an already cancelled booking", async () => {
    const firstResponse = await cancelBooking();

    expect(firstResponse.status).toBe(200);

    const secondResponse = await cancelBooking();

    expect(secondResponse.status).toBe(409);
  });

  // Test 15: Prevent double seat restoration
  it("should not restore seats twice when cancellation is repeated", async () => {
    const firstResponse = await cancelBooking();
    const secondResponse = await cancelBooking();

    expect(firstResponse.status).toBe(200);
    expect(secondResponse.status).toBe(409);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(100);
  });

  // Test 16: Past event
  it("should reject cancellation for past events", async () => {
    await Event.findByIdAndUpdate(eventId, {
      eventDate: new Date(Date.now() - DAY),
    });

    const response = await cancelBooking();

    expect(response.status).toBe(409);
  });

  // Test 17: Already started event
  it("should reject cancellation when the event has already started", async () => {
    await Event.findByIdAndUpdate(eventId, {
      eventDate: new Date(Date.now() - 1000),
    });

    const response = await cancelBooking();

    expect(response.status).toBe(409);
  });

  // Test 18: Preserve database state on invalid cancellation
  it("should preserve booking status and available seats when cancellation fails", async () => {
    await Event.findByIdAndUpdate(eventId, {
      eventDate: new Date(Date.now() - DAY),
    });

    const response = await cancelBooking();

    expect(response.status).toBe(409);

    const booking = await Booking.findById(
      bookingId
    );

    const event = await Event.findById(eventId);

    expect(booking?.status).toBe("CONFIRMED");
    expect(booking?.cancelledAt).toBeUndefined();
    expect(event?.seatsAvailable).toBe(97);
  });

  // Test 19: Unauthorized cancellation must not restore seats
  it("should not restore seats when cancellation is attempted by another user", async () => {
    const response = await cancelBooking(
      bookingId,
      secondUserToken
    );

    expect(response.status).toBe(403);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(97);
  });

  // Test 20: Missing associated event
  it("should reject cancellation when the associated event does not exist", async () => {
    // Simulate inconsistent legacy data
    await Event.findByIdAndDelete(eventId);

    const response = await cancelBooking();

    expect(response.status).toBe(409);

    const booking = await Booking.findById(
      bookingId
    );

    expect(booking?.status).toBe("CONFIRMED");
  });

  // Test 21: Concurrent cancellation
  it("should prevent double cancellation during concurrent requests", async () => {
    const responses = await Promise.all([
      cancelBooking(),
      cancelBooking(),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([200, 409]);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(100);

    const booking = await Booking.findById(
      bookingId
    );

    expect(booking?.status).toBe("CANCELLED");
  });

  // Test 22: Cancel multiple different bookings
  it("should allow users to cancel multiple different bookings", async () => {
    const secondBooking = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        tickets: 2,
      });

    expect(secondBooking.status).toBe(201);

    const firstResponse = await cancelBooking();

    const secondResponse = await cancelBooking(
      secondBooking.body.data.id
    );

    expect(firstResponse.status).toBe(200);
    expect(secondResponse.status).toBe(200);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(100);

    expect(
      await Booking.countDocuments({
        userId,
        status: "CANCELLED",
      })
    ).toBe(2);
  });

  // Test 23: Administrator can cancel own booking
  it("should allow administrators to cancel their own bookings", async () => {
    const adminBooking = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        tickets: 2,
      });

    expect(adminBooking.status).toBe(201);

    const response = await cancelBooking(
      adminBooking.body.data.id,
      adminToken
    );

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("CANCELLED");

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(97);
  });

  // Test 24: Booking history integration
  it("should display the cancelled booking in My Bookings", async () => {
    const cancelResponse = await cancelBooking();

    expect(cancelResponse.status).toBe(200);

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);

    expect(response.body.data[0].status)
      .toBe("CANCELLED");

    expect(response.body.data[0].canCancel)
      .toBe(false);
  });

  // Test 25: Response structure
  it("should return the required cancellation information", async () => {
    const response = await cancelBooking();

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual(
      expect.objectContaining({
        id: bookingId,
        userId,
        eventId,
        tickets: 3,
        totalPrice: 1497,
        status: "CANCELLED",
        cancelledAt: expect.any(String),
        remainingSeats: 100,
        canCancel: false,
      })
    );
  });

  // Test 26: Transaction rollback
  it("should roll back cancellation if seat restoration fails", async () => {
    const updateSpy = jest
      .spyOn(Event, "findOneAndUpdate")
      .mockImplementationOnce(() => {
        throw new Error(
          "Simulated seat restoration failure"
        );
      });

    try {
      const response = await cancelBooking();

      expect(response.status).toBe(500);

      const booking = await Booking.findById(
        bookingId
      );

      const event = await Event.findById(eventId);

      expect(booking?.status).toBe("CONFIRMED");

      expect(booking?.cancelledAt)
        .toBeUndefined();

      expect(event?.seatsAvailable).toBe(97);

    } finally {
      updateSpy.mockRestore();
    }
  });

  // Test 27: Cancellation and booking concurrency
  it("should maintain correct seat availability during concurrent booking and cancellation", async () => {
    const [cancelResponse, bookingResponse] =
      await Promise.all([
        cancelBooking(),

        request(app)
          .post(`/api/events/${eventId}/book`)
          .set(
            "Authorization",
            `Bearer ${secondUserToken}`
          )
          .send({
            tickets: 5,
          }),
      ]);

    expect(cancelResponse.status).toBe(200);
    expect(bookingResponse.status).toBe(201);

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(95);

    expect(
      await Booking.countDocuments({
        status: "CONFIRMED",
      })
    ).toBe(1);

    expect(
      await Booking.countDocuments({
        status: "CANCELLED",
      })
    ).toBe(1);
  });
});