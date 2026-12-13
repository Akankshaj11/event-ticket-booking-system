import request from "supertest";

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

describe("GET /api/bookings/me", () => {
  let userToken: string;
  let secondUserToken: string;
  let adminToken: string;

  let userId: string;
  let secondUserId: string;
  let adminId: string;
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

    // Create first user
    const user = await User.create({
      name: "Test User",
      email: "user@example.com",
      passwordHash,
      role: "USER",
    });

    userId = user._id.toString();

    // Create second user
    const secondUser = await User.create({
      name: "Second User",
      email: "second@example.com",
      passwordHash,
      role: "USER",
    });

    secondUserId = secondUser._id.toString();

    // Create administrator
    const admin = await User.create({
      name: "Test Admin",
      email: "admin@example.com",
      passwordHash,
      role: "ADMIN",
    });

    adminId = admin._id.toString();

    // Login first user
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

    // Create event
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

  // Reusable booking creation helper
  const createBooking = (
    tickets: number,
    token = userToken,
    id = eventId
  ) => {
    return request(app)
      .post(`/api/events/${id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets });
  };

  // Reusable My Bookings request
  const getMyBookings = (
    token = userToken
  ) => {
    return request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${token}`);
  };

  // Test 1: Retrieve bookings
  it("should retrieve bookings for an authenticated user", async () => {
    const bookingResponse = await createBooking(2);

    expect(bookingResponse.status).toBe(201);

    const response = await getMyBookings();

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].tickets).toBe(2);
  });

  // Test 2: Empty booking history
  it("should return an empty array when the user has no bookings", async () => {
    const response = await getMyBookings();

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  // Test 3: Missing authentication
  it("should reject unauthenticated requests", async () => {
    const response = await request(app)
      .get("/api/bookings/me");

    expect(response.status).toBe(401);
  });

  // Test 4: Invalid token
  it("should reject invalid JWT tokens", async () => {
    const response = await getMyBookings(
      "invalid-token"
    );

    expect(response.status).toBe(401);
  });

  // Test 5: Booking ownership
  it("should return only the authenticated user's bookings", async () => {
    const firstBooking = await createBooking(
      2,
      userToken
    );

    const secondBooking = await createBooking(
      3,
      secondUserToken
    );

    expect(firstBooking.status).toBe(201);
    expect(secondBooking.status).toBe(201);

    const response = await getMyBookings(
      userToken
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].userId).toBe(userId);
    expect(response.body.data[0].tickets).toBe(2);
  });

  // Test 6: Second user's bookings
  it("should isolate booking history between different users", async () => {
    const firstBooking = await createBooking(
      2,
      userToken
    );

    const secondBooking = await createBooking(
      5,
      secondUserToken
    );

    expect(firstBooking.status).toBe(201);
    expect(secondBooking.status).toBe(201);

    const response = await getMyBookings(
      secondUserToken
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].userId)
      .toBe(secondUserId);

    expect(response.body.data[0].tickets).toBe(5);
  });

  // Test 7: Administrator ownership
  it("should return only the administrator's own bookings", async () => {
    const userBooking = await createBooking(
      2,
      userToken
    );

    const adminBooking = await createBooking(
      4,
      adminToken
    );

    expect(userBooking.status).toBe(201);
    expect(adminBooking.status).toBe(201);

    const response = await getMyBookings(
      adminToken
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].userId).toBe(adminId);
    expect(response.body.data[0].tickets).toBe(4);
  });

  // Test 8: Multiple bookings
  it("should return multiple bookings belonging to the same user", async () => {
    const first = await createBooking(2);
    const second = await createBooking(3);
    const third = await createBooking(4);

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(third.status).toBe(201);

    const response = await getMyBookings();

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(3);
  });

  // Test 9: Event details
  it("should include associated event information", async () => {
    const booking = await createBooking(2);

    expect(booking.status).toBe(201);

    const response = await getMyBookings();

    expect(response.status).toBe(200);

    expect(response.body.data[0].event).toEqual(
      expect.objectContaining({
        id: eventId,
        eventCode: "EVT001",
        name: "Tech Conference",
        venue: "Pune",
        category: "Technology",
        ticketPrice: 499,
        eventDate: expect.any(String),
      })
    );
  });

  // Test 10: Booking response structure
  it("should return all required booking fields", async () => {
    const booking = await createBooking(3);

    expect(booking.status).toBe(201);

    const response = await getMyBookings();

    expect(response.status).toBe(200);

    expect(response.body.data[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        userId,
        eventId,
        tickets: 3,
        totalPrice: 1497,
        bookedAt: expect.any(String),
        status: "CONFIRMED",
        event: expect.any(Object),
        canCancel: true,
      })
    );
  });

  // Test 11: Historical booking price
  it("should preserve the original booking price after event price changes", async () => {
    const booking = await createBooking(2);

    expect(booking.status).toBe(201);

    await Event.findByIdAndUpdate(eventId, {
      ticketPrice: 99900,
    });

    const response = await getMyBookings();

    expect(response.status).toBe(200);

    expect(response.body.data[0].totalPrice)
      .toBe(998);

    expect(response.body.data[0].event.ticketPrice)
      .toBe(999);
  });

  // Test 12: Cancelled bookings
  it("should include cancelled bookings in booking history", async () => {
    const booking = await createBooking(2);

    expect(booking.status).toBe(201);

    await Booking.findByIdAndUpdate(
      booking.body.data.id,
      {
        status: "CANCELLED",
        cancelledAt: new Date(),
      }
    );

    const response = await getMyBookings();

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);

    expect(response.body.data[0].status)
      .toBe("CANCELLED");

    expect(response.body.data[0].cancelledAt)
      .toEqual(expect.any(String));
  });

  // Test 13: Past event bookings
  it("should include bookings for past events", async () => {
    const booking = await createBooking(2);

    expect(booking.status).toBe(201);

    await Event.findByIdAndUpdate(eventId, {
      eventDate: new Date(Date.now() - DAY),
    });

    const response = await getMyBookings();

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].eventId).toBe(eventId);
  });

  // Test 14: Cancellation eligibility
  it("should allow cancellation eligibility for confirmed upcoming bookings", async () => {
    const booking = await createBooking(2);

    expect(booking.status).toBe(201);

    const response = await getMyBookings();

    expect(response.status).toBe(200);
    expect(response.body.data[0].canCancel).toBe(true);
  });

  // Test 15: Cancelled booking eligibility
  it("should disable cancellation eligibility for cancelled bookings", async () => {
    const booking = await createBooking(2);

    expect(booking.status).toBe(201);

    await Booking.findByIdAndUpdate(
      booking.body.data.id,
      {
        status: "CANCELLED",
        cancelledAt: new Date(),
      }
    );

    const response = await getMyBookings();

    expect(response.status).toBe(200);
    expect(response.body.data[0].canCancel).toBe(false);
  });

  // Test 16: Past event cancellation eligibility
  it("should disable cancellation eligibility for past events", async () => {
    const booking = await createBooking(2);

    expect(booking.status).toBe(201);

    await Event.findByIdAndUpdate(eventId, {
      eventDate: new Date(Date.now() - DAY),
    });

    const response = await getMyBookings();

    expect(response.status).toBe(200);
    expect(response.body.data[0].canCancel).toBe(false);
  });

  // Test 17: Chronological sorting
  it("should return the newest bookings first", async () => {
    const olderBooking = await Booking.create({
      userId,
      eventId,
      tickets: 1,
      totalPrice: 49900,
      bookedAt: new Date(Date.now() - 2 * DAY),
      status: "CONFIRMED",
    });

    const newerBooking = await Booking.create({
      userId,
      eventId,
      tickets: 2,
      totalPrice: 99800,
      bookedAt: new Date(Date.now() - DAY),
      status: "CONFIRMED",
    });

    const response = await getMyBookings();

    expect(response.status).toBe(200);

    expect(response.body.data[0].id)
      .toBe(newerBooking._id.toString());

    expect(response.body.data[1].id)
      .toBe(olderBooking._id.toString());
  });

  // Test 18: Prevent user ID manipulation
  it("should not expose another user's bookings through query parameters", async () => {
    const booking = await createBooking(
      3,
      secondUserToken
    );

    expect(booking.status).toBe(201);

    const response = await request(app)
      .get("/api/bookings/me")
      .query({
        userId: secondUserId,
      })
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  // Test 19: Database integrity
  it("should not modify bookings or available seats when retrieving history", async () => {
    const booking = await createBooking(2);

    expect(booking.status).toBe(201);

    const eventBefore = await Event.findById(eventId);

    const countBefore = await Booking.countDocuments();

    const response = await getMyBookings();

    expect(response.status).toBe(200);

    const eventAfter = await Event.findById(eventId);

    const countAfter = await Booking.countDocuments();

    expect(eventAfter?.seatsAvailable)
      .toBe(eventBefore?.seatsAvailable);

    expect(countAfter).toBe(countBefore);
  });

  // Test 20: Missing associated event
  it("should preserve booking history when associated event data is missing", async () => {
    const booking = await createBooking(2);

    expect(booking.status).toBe(201);

    // Simulate legacy or inconsistent database data
    await Event.findByIdAndDelete(eventId);

    const response = await getMyBookings();

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].eventId).toBe(eventId);
    expect(response.body.data[0].event).toBeNull();
    expect(response.body.data[0].canCancel).toBe(false);
  });

  // Test 21: Decimal price accuracy
  it("should return booking prices accurately in rupees", async () => {
    await Event.findByIdAndUpdate(eventId, {
      ticketPrice: 49999,
    });

    const booking = await createBooking(3);

    expect(booking.status).toBe(201);

    const response = await getMyBookings();

    expect(response.status).toBe(200);
    expect(response.body.data[0].totalPrice)
      .toBe(1499.97);

    expect(response.body.data[0].event.ticketPrice)
      .toBe(499.99);
  });

  // Test 22: Sensitive information
  it("should not expose sensitive user information", async () => {
    const booking = await createBooking(2);

    expect(booking.status).toBe(201);

    const response = await getMyBookings();

    expect(response.status).toBe(200);

    const bookingData = response.body.data[0];

    expect(bookingData).not.toHaveProperty("password");
    expect(bookingData).not.toHaveProperty("passwordHash");
    expect(bookingData).not.toHaveProperty("user");
  });
});