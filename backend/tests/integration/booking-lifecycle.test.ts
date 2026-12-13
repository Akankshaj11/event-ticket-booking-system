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

describe("Complete Event Booking Lifecycle", () => {

  beforeAll(async () => {

    await connectTestDatabase();

    await User.init();
    await Event.init();
    await Booking.init();

  }, 60000);

  beforeEach(async () => {
    await clearTestDatabase();
  }, 30000);

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  it("should complete the entire event booking lifecycle", async () => {

    // ======================================
    // STEP 1: CREATE ADMIN
    // ======================================

    const passwordHash = await hashPassword(
      "Password123!"
    );

    await User.create({
      name: "Test Admin",
      email: "admin@example.com",
      passwordHash,
      role: "ADMIN",
    });

    // ======================================
    // STEP 2: ADMIN LOGIN
    // ======================================

    const adminLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: "admin@example.com",
        password: "Password123!",
      });

    expect(adminLogin.status).toBe(200);

    const adminToken =
      adminLogin.body.data.token;

    // ======================================
    // STEP 3: REGISTER USER
    // ======================================

    const registration = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test Customer",
        email: "customer@example.com",
        password: "Password123!",
      });

    expect(registration.status).toBe(201);

    // ======================================
    // STEP 4: USER LOGIN
    // ======================================

    const userLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: "customer@example.com",
        password: "Password123!",
      });

    expect(userLogin.status).toBe(200);

    const userToken =
      userLogin.body.data.token;

    // ======================================
    // STEP 5: ADMIN CREATES EVENT
    // ======================================

    const createEvent = await request(app)
      .post("/api/events")
      .set(
        "Authorization",
        `Bearer ${adminToken}`
      )
      .send({
        eventCode: "LIFECYCLE001",
        name: "Technology Conference",
        venue: "Pune",
        category: "Technology",

        eventDate: new Date(
          Date.now() + 7 * 24 * 60 * 60 * 1000
        ).toISOString(),

        ticketPrice: 499,
        seatsAvailable: 100,
      });

    expect(createEvent.status).toBe(201);

    const eventId =
      createEvent.body.data.id;

    // ======================================
    // STEP 6: USER VIEWS UPCOMING EVENTS
    // ======================================

    const upcomingEvents = await request(app)
      .get("/api/events")
      .set(
        "Authorization",
        `Bearer ${userToken}`
      );

    expect(upcomingEvents.status).toBe(200);

    expect(upcomingEvents.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: eventId,
        }),
      ])
    );

    // ======================================
    // STEP 7: USER SEARCHES EVENT
    // ======================================

    const searchResponse = await request(app)
      .get("/api/events/search")
      .query({
        name: "Technology",
        venue: "Pune",
      })
      .set(
        "Authorization",
        `Bearer ${userToken}`
      );

    expect(searchResponse.status).toBe(200);

    expect(searchResponse.body.data).toHaveLength(1);

    // ======================================
    // STEP 8: USER BOOKS 5 TICKETS
    // ======================================

    const bookingResponse = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set(
        "Authorization",
        `Bearer ${userToken}`
      )
      .send({
        tickets: 5,
      });

    expect(bookingResponse.status).toBe(201);

    expect(
      bookingResponse.body.data.totalPrice
    ).toBe(2495);

    const bookingId =
      bookingResponse.body.data.id;

    let event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(95);

    // ======================================
    // STEP 9: USER VIEWS MY BOOKINGS
    // ======================================

    const myBookings = await request(app)
      .get("/api/bookings/me")
      .set(
        "Authorization",
        `Bearer ${userToken}`
      );

    expect(myBookings.status).toBe(200);

    expect(myBookings.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: bookingId,
          status: "CONFIRMED",
        }),
      ])
    );

    // ======================================
    // STEP 10: ADMIN ADDS 50 SEATS
    // ======================================

    const addSeats = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set(
        "Authorization",
        `Bearer ${adminToken}`
      )
      .send({
        seats: 50,
      });

    expect(addSeats.status).toBe(200);

    expect(
      addSeats.body.data.seatsAvailable
    ).toBe(145);

    // ======================================
    // STEP 11: ADMIN UPDATES TICKET PRICE
    // ======================================

    const updateEvent = await request(app)
      .put(`/api/events/${eventId}`)
      .set(
        "Authorization",
        `Bearer ${adminToken}`
      )
      .send({
        ticketPrice: 599,
      });

    expect(updateEvent.status).toBe(200);

    // Existing booking price remains unchanged
    let booking = await Booking.findById(
      bookingId
    );

    expect(booking?.totalPrice).toBe(249500);

    // ======================================
    // STEP 12: USER CANCELS BOOKING
    // ======================================

    const cancellation = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set(
        "Authorization",
        `Bearer ${userToken}`
      );

    expect(cancellation.status).toBe(200);

    event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(150);

    booking = await Booking.findById(
      bookingId
    );

    expect(booking?.status).toBe("CANCELLED");

    // ======================================
    // STEP 13: PREVENT DOUBLE CANCELLATION
    // ======================================

    const duplicateCancellation =
      await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set(
          "Authorization",
          `Bearer ${userToken}`
        );

    expect(duplicateCancellation.status).toBe(409);

    event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(150);

    // ======================================
    // STEP 14: PREVENT DELETING BOOKING HISTORY
    // ======================================

    const deletion = await request(app)
      .delete(`/api/events/${eventId}`)
      .set(
        "Authorization",
        `Bearer ${adminToken}`
      );

    expect(deletion.status).toBe(409);

    expect(
      await Event.findById(eventId)
    ).not.toBeNull();

    expect(
      await Booking.countDocuments({
        eventId,
      })
    ).toBe(1);

  }, 60000);

});