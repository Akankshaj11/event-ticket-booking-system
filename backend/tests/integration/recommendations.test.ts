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
import Booking from "../../src/models/Booking";
import Event from "../../src/models/Event";
import EventFeedback from "../../src/models/EventFeedback";
import SearchHistory from "../../src/models/SearchHistory";
import User from "../../src/models/User";
import { hashPassword } from "../../src/utils/password";
import {
  clearTestDatabase,
  connectTestDatabase,
  disconnectTestDatabase,
} from "../helpers/database";

describe("Personalized Event Recommendation Engine API", () => {
  let userToken: string;
  let userId: string;
  let peerId: string;

  const DAY = 24 * 60 * 60 * 1000;
  const futureDate = (days: number) => new Date(Date.now() + days * DAY);

  beforeAll(async () => {
    await connectTestDatabase();
    await Promise.all([
      User.init(),
      Event.init(),
      Booking.init(),
      EventFeedback.init(),
      SearchHistory.init(),
    ]);
  }, 60000);

  beforeEach(async () => {
    await clearTestDatabase();
    const passwordHash = await hashPassword("Password123!");

    const mainUser = await User.create({
      name: "Priya",
      email: "priya@example.com",
      passwordHash,
      role: "USER",
    });
    userId = mainUser._id.toString();

    const peerUser = await User.create({
      name: "Rohan",
      email: "rohan@example.com",
      passwordHash,
      role: "USER",
    });
    peerId = peerUser._id.toString();

    const loginRes = await request(app).post("/api/auth/login").send({
      email: "priya@example.com",
      password: "Password123!",
    });
    expect(loginRes.status).toBe(200);
    userToken = loginRes.body.data.token;
  });

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  it("requires authentication for recommendation endpoints", async () => {
    const res = await request(app).get("/api/recommendations");
    expect(res.status).toBe(401);
  });

  it("returns cold-start recommendations for a new user with no signals", async () => {
    await Event.insertMany([
      {
        eventCode: "COLD-1",
        name: "Indie Concert",
        venue: "Mumbai Arena",
        category: "Music",
        eventDate: futureDate(3),
        ticketPrice: 99900,
        seatsAvailable: 50,
      },
      {
        eventCode: "COLD-2",
        name: "Startup Mixer",
        venue: "Pune Hub",
        category: "Networking",
        eventDate: futureDate(5),
        ticketPrice: 0,
        seatsAvailable: 30,
      },
    ]);

    const res = await request(app)
      .get("/api/recommendations")
      .set("Authorization", `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.isColdStart).toBe(true);
    expect(res.body.data.activeTechniques).toEqual(["content_based"]);
    expect(res.body.data.recommendations).toHaveLength(2);
    expect(res.body.data.recommendations[0].reasons.length).toBeGreaterThan(0);
  });

  it("supports updating preferences, saving events, and submitting feedback", async () => {
    const event = await Event.create({
      eventCode: "TECH-PREF-1",
      name: "TypeScript Summit",
      venue: "Pune Tech Park",
      category: "Technology",
      eventDate: futureDate(4),
      ticketPrice: 80000,
      seatsAvailable: 40,
    });
    const eventId = event._id.toString();

    const prefRes = await request(app)
      .put("/api/recommendations/preferences")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        preferredCategories: ["Technology", "Design"],
        preferredLocation: "Pune",
        maxBudget: 1000,
      });

    expect(prefRes.status).toBe(200);
    expect(prefRes.body.data.preferredCategories).toEqual([
      "Technology",
      "Design",
    ]);
    expect(prefRes.body.data.preferredLocation).toBe("Pune");
    expect(prefRes.body.data.maxBudget).toBe(1000);

    const saveRes = await request(app)
      .post(`/api/recommendations/saved/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(saveRes.status).toBe(200);
    expect(saveRes.body.data.savedEventIds).toContain(eventId);

    const savedListRes = await request(app)
      .get("/api/recommendations/saved")
      .set("Authorization", `Bearer ${userToken}`);
    expect(savedListRes.status).toBe(200);
    expect(savedListRes.body.data).toHaveLength(1);
    expect(savedListRes.body.data[0].id).toBe(eventId);
    expect(savedListRes.body.data[0].eventCode).toBe("TECH-PREF-1");
    expect(savedListRes.body.data[0].ticketPrice).toBe(800);

    const likeRes = await request(app)
      .post(`/api/recommendations/feedback/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ sentiment: "LIKE" });
    expect(likeRes.status).toBe(200);
    expect(likeRes.body.data.sentiment).toBe("LIKE");

    const interactionsRes = await request(app)
      .get("/api/recommendations/interactions")
      .set("Authorization", `Bearer ${userToken}`);
    expect(interactionsRes.status).toBe(200);
    expect(interactionsRes.body.data.savedEventIds).toEqual([eventId]);
    expect(interactionsRes.body.data.feedback[eventId]).toBe("LIKE");
    expect(interactionsRes.body.data.preferences.preferredLocation).toBe("Pune");

    await request(app)
      .delete(`/api/recommendations/saved/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .expect(200);

    await request(app)
      .delete(`/api/recommendations/feedback/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .expect(200);

    const afterRes = await request(app)
      .get("/api/recommendations/interactions")
      .set("Authorization", `Bearer ${userToken}`);
    expect(afterRes.body.data.savedEventIds).toEqual([]);
    expect(afterRes.body.data.feedback).toEqual({});
  });

  it("combines content-based, semantic embeddings, and collaborative filtering while excluding booked & disliked events", async () => {
    const [bookedAi, targetHybrid, dislikedTech, unrelatedMusic] =
      await Event.insertMany([
        {
          eventCode: "BOOKED-AI",
          name: "AI Fundamentals Workshop",
          venue: "Pune Hub",
          category: "Technology",
          description: "Intro to artificial intelligence and machine learning",
          eventDate: futureDate(2),
          ticketPrice: 50000,
          seatsAvailable: 20,
          embedding: [1, 0, 0],
        },
        {
          eventCode: "TARGET-ML",
          name: "Applied ML & LLMs Bootcamp",
          venue: "Pune Convention Centre",
          category: "Technology",
          description: "Deep dive into generative AI systems",
          eventDate: futureDate(6),
          ticketPrice: 80000,
          seatsAvailable: 30,
          embedding: [0.95, 0.3, 0],
        },
        {
          eventCode: "DISLIKED-TECH",
          name: "Legacy ERP Seminar",
          venue: "Pune Hall",
          category: "Technology",
          eventDate: futureDate(5),
          ticketPrice: 40000,
          seatsAvailable: 30,
          embedding: [0.6, 0.8, 0],
        },
        {
          eventCode: "OTHER-MUSIC",
          name: "Opera Night",
          venue: "Kolkata Auditorium",
          category: "Music",
          description: "Classical vocal concert",
          eventDate: futureDate(4),
          ticketPrice: 450000,
          seatsAvailable: 50,
          embedding: [0, 0, 1],
        },
      ]);

    // User preferences
    await User.findByIdAndUpdate(userId, {
      $set: {
        "preferences.preferredCategories": ["Technology"],
        "preferences.preferredLocation": "Pune",
        "preferences.maxBudget": 100000, // ₹1,000
      },
    });

    // Main user booked BOOKED-AI and disliked DISLIKED-TECH
    await Booking.create({
      userId,
      eventId: bookedAi._id,
      tickets: 1,
      totalPrice: 50000,
      status: "CONFIRMED",
    });

    await EventFeedback.create({
      userId,
      eventId: dislikedTech._id,
      sentiment: "DISLIKE",
    });

    // Search history signal
    await SearchHistory.create({
      userId,
      query: "artificial intelligence workshop Pune",
      category: "Technology",
      venue: "Pune",
      maxPrice: 100000,
      queryEmbedding: [1, 0, 0],
    });

    // Similar peer also booked BOOKED-AI and liked TARGET-ML (collaborative signal!)
    await Booking.create({
      userId: peerId,
      eventId: bookedAi._id,
      tickets: 1,
      totalPrice: 50000,
      status: "CONFIRMED",
    });
    await EventFeedback.create({
      userId: peerId,
      eventId: targetHybrid._id,
      sentiment: "LIKE",
    });

    const res = await request(app)
      .get("/api/recommendations?limit=5")
      .set("Authorization", `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    const data = res.body.data;
    expect(data.isColdStart).toBe(false);
    expect(data.activeTechniques).toEqual([
      "content_based",
      "semantic",
      "collaborative",
    ]);
    expect(data.dataSignals.semanticMode).toBe("embeddings");
    expect(data.dataSignals.similarUsersCount).toBe(1);
    expect(data.dataSignals.bookingsCount).toBe(1);
    expect(data.dataSignals.dislikesCount).toBe(1);
    expect(data.dataSignals.searchesCount).toBe(1);

    const codes = data.recommendations.map((e: { eventCode: string }) => e.eventCode);
    // Booked and disliked events are excluded
    expect(codes).not.toContain("BOOKED-AI");
    expect(codes).not.toContain("DISLIKED-TECH");
    // Hybrid top pick beats unrelated event
    expect(codes[0]).toBe("TARGET-ML");
    expect(codes).toContain(unrelatedMusic.eventCode);

    const topRec = data.recommendations[0];
    expect(topRec.scoreBreakdown.content).toBeGreaterThan(0.8);
    expect(topRec.scoreBreakdown.semantic).toBeGreaterThan(0.8);
    expect(topRec.scoreBreakdown.collaborative).toBeGreaterThan(0.8);
    expect(topRec.reasons.length).toBeGreaterThan(0);
    expect(topRec.embedding).toBeUndefined();
  });
});
