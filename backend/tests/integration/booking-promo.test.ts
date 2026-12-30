import request from "supertest";
import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
} from "@jest/globals";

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

describe("POST /api/events/:id/book promo codes", () => {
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

    const passwordHash = await hashPassword("Password123!");
    await User.create({
      name: "Promo User",
      email: "promo@example.com",
      passwordHash,
      role: "USER",
    });

    const login = await request(app)
      .post("/api/auth/login")
      .send({
        email: "promo@example.com",
        password: "Password123!",
      });

    userToken = login.body.data.token;

    const event = await Event.create({
      eventCode: "PROMO-1",
      name: "Music Festival",
      venue: "Mumbai",
      category: "Music",
      eventDate: new Date(Date.now() + 7 * DAY),
      ticketPrice: 100000, // ₹1,000.00
      seatsAvailable: 50,
    });

    eventId = event._id.toString();
  }, 30000);

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  it("applies percentage promo code (EVENTLY10, case-insensitive) in integer paise", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        tickets: 2,
        promoCode: "evently10",
      });

    expect(response.status).toBe(201);
    expect(response.body.data.promoCode).toBe("EVENTLY10");
    expect(response.body.data.discountAmount).toBe(200);
    expect(response.body.data.totalPrice).toBe(1800);

    const booking = await Booking.findById(response.body.data.id);
    expect(booking?.totalPrice).toBe(180000);
    expect(booking?.discountAmount).toBe(20000);
    expect(booking?.promoCode).toBe("EVENTLY10");
  });

  it("applies flat promo code (SAVE100) and caps discount at subtotal", async () => {
    await Event.findByIdAndUpdate(eventId, { ticketPrice: 5000 }); // ₹50.00

    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        tickets: 1,
        promoCode: "SAVE100",
      });

    expect(response.status).toBe(201);
    expect(response.body.data.promoCode).toBe("SAVE100");
    expect(response.body.data.discountAmount).toBe(50);
    expect(response.body.data.totalPrice).toBe(0);
  });

  it("rejects an invalid promo code with 400 and preserves seats", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        tickets: 2,
        promoCode: "FAKECODE",
      });

    expect(response.status).toBe(400);
    expect(await Booking.countDocuments()).toBe(0);
    const event = await Event.findById(eventId);
    expect(event?.seatsAvailable).toBe(50);
  });

  it("rejects promo code on free events with 400", async () => {
    await Event.findByIdAndUpdate(eventId, { ticketPrice: 0 });

    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        tickets: 1,
        promoCode: "EVENTLY10",
      });

    expect(response.status).toBe(400);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it("applies event discountPercent and event-specific promoCode together in integer paise", async () => {
    const passwordHash = await hashPassword("Password123!");
    await User.create({
      name: "Admin",
      email: "admin-offer@example.com",
      passwordHash,
      role: "ADMIN",
    });
    const adminLogin = await request(app).post("/api/auth/login").send({
      email: "admin-offer@example.com",
      password: "Password123!",
    });
    const adminToken = adminLogin.body.data.token;

    // Missing promoDiscount should fail validation
    const invalidCreate = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "BAD-OFFER",
        name: "Invalid Offer",
        venue: "Pune",
        category: "Music",
        description: "Evening concert with special guests.",
        eventDate: new Date(Date.now() + 10 * DAY).toISOString(),
        ticketPrice: 1000,
        seatsAvailable: 20,
        promoCode: "ONLYCODE",
      });
    expect(invalidCreate.status).toBe(400);

    // Valid event with 10% discount and ₹150 promo code
    const createRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "OFFER-10",
        name: "Discounted Event",
        venue: "Delhi",
        category: "Music",
        description: "Evening concert with special guests.",
        eventDate: new Date(Date.now() + 10 * DAY).toISOString(),
        ticketPrice: 1000,
        seatsAvailable: 20,
        discountPercent: 10,
        promoCode: "fest150",
        promoDiscount: 150,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.description).toBe(
      "Evening concert with special guests."
    );
    expect(createRes.body.data.discountPercent).toBe(10);
    expect(createRes.body.data.promoCode).toBe("FEST150");
    expect(createRes.body.data.promoDiscount).toBe(150);

    const createdEventId = createRes.body.data.id;

    // Book 1 ticket with FEST150: ₹1000 - 10% (₹100) = ₹900 - ₹150 = ₹750
    const bookRes = await request(app)
      .post(`/api/events/${createdEventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        tickets: 1,
        promoCode: "FEST150",
      });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.promoCode).toBe("FEST150");
    expect(bookRes.body.data.discountAmount).toBe(250);
    expect(bookRes.body.data.totalPrice).toBe(750);

    const saved = await Booking.findById(bookRes.body.data.id);
    expect(saved?.totalPrice).toBe(75000);
    expect(saved?.discountAmount).toBe(25000);

    // Update event to clear discount and promo fields
    const clearRes = await request(app)
      .put(`/api/events/${createdEventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        discountPercent: null,
        promoCode: null,
        promoDiscount: null,
      });

    expect(clearRes.status).toBe(200);
    expect(clearRes.body.data.discountPercent).toBeUndefined();
    expect(clearRes.body.data.promoCode).toBeUndefined();
    expect(clearRes.body.data.promoDiscount).toBeUndefined();
  });

  it("validates and persists venue map coordinates and map URL", async () => {
    const passwordHash = await hashPassword("Password123!");
    await User.create({
      name: "Map Admin",
      email: "map-admin@example.com",
      passwordHash,
      role: "ADMIN",
    });
    const adminLogin = await request(app).post("/api/auth/login").send({
      email: "map-admin@example.com",
      password: "Password123!",
    });
    const adminToken = adminLogin.body.data.token;

    // Unpaired latitude without longitude should fail
    const badCoords = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "MAP-BAD-1",
        name: "Bad Coords Event",
        venue: "Mumbai",
        venueLat: 19.076,
        category: "Music",
        eventDate: new Date(Date.now() + 10 * DAY).toISOString(),
        ticketPrice: 500,
        seatsAvailable: 10,
      });
    expect(badCoords.status).toBe(400);

    // Unsafe javascript: URL should fail
    const badUrl = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "MAP-BAD-2",
        name: "Bad URL Event",
        venue: "Mumbai",
        venueMapUrl: "javascript:alert(1)",
        category: "Music",
        eventDate: new Date(Date.now() + 10 * DAY).toISOString(),
        ticketPrice: 500,
        seatsAvailable: 10,
      });
    expect(badUrl.status).toBe(400);

    // Valid map coordinates and URL should persist
    const createRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: "MAP-OK",
        name: "Mapped Event",
        venue: "Jio World Garden",
        venueLat: 19.0679,
        venueLng: 72.8685,
        venueMapUrl: "https://maps.google.com/?q=19.0679,72.8685",
        category: "Music",
        eventDate: new Date(Date.now() + 10 * DAY).toISOString(),
        ticketPrice: 500,
        seatsAvailable: 10,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.venueLat).toBe(19.0679);
    expect(createRes.body.data.venueLng).toBe(72.8685);
    expect(createRes.body.data.venueMapUrl).toBe(
      "https://maps.google.com/?q=19.0679,72.8685"
    );

    const clearRes = await request(app)
      .put(`/api/events/${createRes.body.data.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        venueLat: null,
        venueLng: null,
        venueMapUrl: null,
      });

    expect(clearRes.status).toBe(200);
    expect(clearRes.body.data.venueLat).toBeUndefined();
    expect(clearRes.body.data.venueLng).toBeUndefined();
    expect(clearRes.body.data.venueMapUrl).toBeUndefined();
  });

  it("hides sold-out events after 24 hours and restores visibility when seats return", async () => {
    const passwordHash = await hashPassword("Password123!");
    await User.create({
      name: "SoldOut Admin",
      email: "soldout-admin@example.com",
      passwordHash,
      role: "ADMIN",
    });
    const adminLogin = await request(app).post("/api/auth/login").send({
      email: "soldout-admin@example.com",
      password: "Password123!",
    });
    const adminToken = adminLogin.body.data.token;

    // Book all 50 seats -> marks event soldOutAt
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 50 });
    expect(bookRes.status).toBe(201);

    const soldOutEvent = await Event.findById(eventId);
    expect(soldOutEvent?.seatsAvailable).toBe(0);
    expect(soldOutEvent?.soldOutAt).toBeDefined();

    // Still visible within 24 hours
    const freshList = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);
    expect(
      freshList.body.data.some((ev: { id: string }) => ev.id === eventId)
    ).toBe(true);

    // Backdate soldOutAt past 24 hours -> excluded from listings
    await Event.findByIdAndUpdate(eventId, {
      soldOutAt: new Date(Date.now() - 25 * 60 * 60 * 1000),
    });

    const expiredList = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);
    expect(
      expiredList.body.data.some((ev: { id: string }) => ev.id === eventId)
    ).toBe(false);

    // Booking history in /api/bookings/me still preserves event details
    const myBookings = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.data[0].event.id).toBe(eventId);

    // Adding seats clears soldOutAt and restores listing
    const addSeatsRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 5 });
    expect(addSeatsRes.status).toBe(200);
    expect(addSeatsRes.body.data.soldOutAt).toBeUndefined();

    const restoredList = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);
    expect(
      restoredList.body.data.some((ev: { id: string }) => ev.id === eventId)
    ).toBe(true);
  });
});
