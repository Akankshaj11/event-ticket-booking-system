import request from "supertest";
import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
  jest,
} from "@jest/globals";

import app from "../../src/app";
import User from "../../src/models/User";
import Event from "../../src/models/Event";
import { hashPassword } from "../../src/utils/password";
import * as aiService from "../../src/services/ai.service";
import {
  connectTestDatabase,
  clearTestDatabase,
  disconnectTestDatabase,
} from "../helpers/database";

describe("POST /api/events/discover", () => {
  let userToken: string;

  const DAY = 24 * 60 * 60 * 1000;
  const futureDate = (days: number) => new Date(Date.now() + days * DAY);

  beforeAll(async () => {
    await connectTestDatabase();
    await User.init();
    await Event.init();
  }, 60000);

  beforeEach(async () => {
    jest.restoreAllMocks();
    await clearTestDatabase();

    const passwordHash = await hashPassword("Password123!");
    await User.create({
      name: "Discovery User",
      email: "discover@example.com",
      passwordHash,
      role: "USER",
    });

    const loginRes = await request(app).post("/api/auth/login").send({
      email: "discover@example.com",
      password: "Password123!",
    });

    expect(loginRes.status).toBe(200);
    userToken = loginRes.body.data.token;
  });

  afterAll(async () => {
    jest.restoreAllMocks();
    await disconnectTestDatabase();
  });

  it("requires authentication", async () => {
    const res = await request(app)
      .post("/api/events/discover")
      .send({ query: "Find tech events in Pune" });

    expect(res.status).toBe(401);
  });

  it("validates request body", async () => {
    const res = await request(app)
      .post("/api/events/discover")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ query: "a" });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("returns 503 when Gemini API key is not configured", async () => {
    jest.spyOn(aiService, "isAiConfigured").mockReturnValue(false);

    const res = await request(app)
      .post("/api/events/discover")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ query: "Find technology events in Pune under 1000" });

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
  });

  it("extracts filters and ranks embedded events via semantic cosine fallback", async () => {
    jest.spyOn(aiService, "isAiConfigured").mockReturnValue(true);
    jest.spyOn(aiService, "extractDiscoveryIntent").mockResolvedValue({
      semanticQuery: "artificial intelligence workshop for developers",
      venue: "Pune",
      category: "Technology",
      maxPrice: 1000,
      summary: "Showing Technology events in Pune under ₹1,000.",
      suggestedKeywords: ["ai", "technology"],
    });
    jest.spyOn(aiService, "generateEmbedding").mockResolvedValue([1, 0, 0]);

    await Event.insertMany([
      {
        eventCode: "PUNE-AI-1",
        name: "Applied AI Bootcamp",
        venue: "Pune Tech Park",
        category: "Technology",
        description: "Learn practical generative AI and LLMs",
        eventDate: futureDate(3),
        ticketPrice: 79900,
        seatsAvailable: 50,
        embedding: [0.98, 0.2, 0],
      },
      {
        eventCode: "PUNE-WEB-1",
        name: "CSS Layout Meetup",
        venue: "Pune Cowork Hub",
        category: "Technology",
        description: "Grid and Flexbox tips",
        eventDate: futureDate(4),
        ticketPrice: 49900,
        seatsAvailable: 30,
        embedding: [0.2, 0.98, 0],
      },
      {
        eventCode: "PUNE-EXP-1",
        name: "Enterprise AI Summit",
        venue: "Pune Convention Centre",
        category: "Technology",
        eventDate: futureDate(5),
        ticketPrice: 250000, // over ₹1,000
        seatsAvailable: 100,
        embedding: [1, 0, 0],
      },
      {
        eventCode: "MUM-AI-1",
        name: "Mumbai AI Expo",
        venue: "Mumbai World Centre",
        category: "Technology",
        eventDate: futureDate(3),
        ticketPrice: 50000,
        seatsAvailable: 80,
        embedding: [1, 0, 0],
      },
      {
        eventCode: "PAST-AI-1",
        name: "Past AI Talk",
        venue: "Pune Hall",
        category: "Technology",
        eventDate: futureDate(-2),
        ticketPrice: 30000,
        seatsAvailable: 20,
        embedding: [1, 0, 0],
      },
    ]);

    const res = await request(app)
      .post("/api/events/discover")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        query: "Find technology events in Pune under ₹1,000 about AI",
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.searchMode).toBe("vector_fallback");
    expect(res.body.data.aiSummary).toBe(
      "Showing Technology events in Pune under ₹1,000."
    );
    expect(res.body.data.extractedFilters).toEqual({
      venue: "Pune",
      category: "Technology",
      maxPrice: 1000,
    });

    const returned = res.body.data.events;
    expect(returned).toHaveLength(2);
    expect(returned[0].eventCode).toBe("PUNE-AI-1");
    expect(returned[1].eventCode).toBe("PUNE-WEB-1");
    expect(returned[0].relevanceScore).toBeGreaterThan(
      returned[1].relevanceScore
    );
    // Embedding vectors must not leak in API response
    expect(returned[0].embedding).toBeUndefined();
  });

  it("falls back to keyword matching when events have no embeddings yet", async () => {
    jest.spyOn(aiService, "isAiConfigured").mockReturnValue(true);
    jest.spyOn(aiService, "extractDiscoveryIntent").mockResolvedValue({
      semanticQuery: "networking for software developers",
      summary: "Showing networking events for software developers.",
      suggestedKeywords: ["networking", "developers"],
    });
    jest.spyOn(aiService, "generateEmbedding").mockResolvedValue([0, 1, 0]);

    await Event.insertMany([
      {
        eventCode: "NET-DEV-1",
        name: "Developer Networking Mixer",
        venue: "Bengaluru Lounge",
        category: "Networking",
        description: "Meet software developers and tech founders",
        eventDate: futureDate(6),
        ticketPrice: 0,
        seatsAvailable: 40,
      },
      {
        eventCode: "MUSIC-1",
        name: "Classical Flute Night",
        venue: "Chennai Hall",
        category: "Music",
        eventDate: futureDate(6),
        ticketPrice: 50000,
        seatsAvailable: 40,
      },
    ]);

    const res = await request(app)
      .post("/api/events/discover")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        query: "Show me networking events suitable for software developers",
      });

    expect(res.status).toBe(200);
    expect(res.body.data.searchMode).toBe("keyword_fallback");
    expect(res.body.data.events).toHaveLength(1);
    expect(res.body.data.events[0].eventCode).toBe("NET-DEV-1");
  });

  it("returns atlas_vector mode when Atlas $vectorSearch yields results", async () => {
    jest.spyOn(aiService, "isAiConfigured").mockReturnValue(true);
    jest.spyOn(aiService, "extractDiscoveryIntent").mockResolvedValue({
      semanticQuery: "fun Sunday hangout with friends",
      summary: "Suggesting fun events for Sunday.",
      suggestedKeywords: ["sunday", "fun"],
    });
    jest.spyOn(aiService, "generateEmbedding").mockResolvedValue([0.5, 0.5]);

    const created = await Event.create({
      eventCode: "SUN-FUN-1",
      name: "Standup Comedy Evening",
      venue: "Pune Comedy Club",
      category: "Comedy",
      eventDate: futureDate(2),
      ticketPrice: 49900,
      seatsAvailable: 25,
    });

    const aggregateSpy = jest
      .spyOn(Event, "aggregate")
      .mockResolvedValueOnce([
        {
          ...created.toObject(),
          vectorScore: 0.9123,
        },
      ]);

    const res = await request(app)
      .post("/api/events/discover")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        query: "Suggest something interesting to attend with my friends on Sunday",
      });

    expect(res.status).toBe(200);
    expect(aggregateSpy).toHaveBeenCalledTimes(1);
    expect(res.body.data.searchMode).toBe("atlas_vector");
    expect(res.body.data.events).toHaveLength(1);
    expect(res.body.data.events[0].eventCode).toBe("SUN-FUN-1");
    expect(res.body.data.events[0].relevanceScore).toBeCloseTo(0.9123, 4);
  });
});
