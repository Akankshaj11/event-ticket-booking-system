import { describe, it, expect } from "@jest/globals";

import {
  buildEventEmbeddingText,
  cosineSimilarity,
} from "../../src/services/ai.service";
import {
  discoverEventsSchema,
  extractedDiscoveryIntentSchema,
} from "../../src/validators/event.validator";

describe("AI Service helpers and validators", () => {
  describe("buildEventEmbeddingText", () => {
    it("formats event metadata including INR price and IST date", () => {
      const text = buildEventEmbeddingText({
        eventCode: "AI-101",
        name: "Generative AI Workshop",
        venue: "Pune Tech Hub",
        category: "Technology",
        description: "Hands-on LLM and RAG bootcamp for developers.",
        eventDate: new Date("2027-01-10T10:00:00+05:30"),
        ticketPrice: 99900,
      });

      expect(text).toContain("Event: Generative AI Workshop");
      expect(text).toContain("Category: Technology");
      expect(text).toContain("Venue: Pune Tech Hub");
      expect(text).toContain("₹999");
      expect(text).toContain("Code: AI-101");
      expect(text).toContain("Hands-on LLM and RAG bootcamp for developers.");
    });

    it("labels zero-priced events as free", () => {
      const text = buildEventEmbeddingText({
        name: "Open Source Meetup",
        venue: "Bengaluru Studio",
        category: "Networking",
        eventDate: new Date("2027-01-15T18:00:00+05:30"),
        ticketPrice: 0,
      });

      expect(text).toContain("Free event (₹0)");
    });
  });

  describe("cosineSimilarity", () => {
    it("returns 1 for identical vectors and 0 for orthogonal vectors", () => {
      expect(cosineSimilarity([1, 2, 3], [1, 2, 3])).toBeCloseTo(1, 5);
      expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0, 5);
    });

    it("returns 0 for mismatched lengths or zero vectors", () => {
      expect(cosineSimilarity([1, 2], [1, 2, 3])).toBe(0);
      expect(cosineSimilarity([0, 0], [1, 2])).toBe(0);
      expect(cosineSimilarity([], [])).toBe(0);
    });
  });

  describe("discoverEventsSchema", () => {
    it("accepts valid query and applies default limit", () => {
      const parsed = discoverEventsSchema.parse({
        query: "  Find AI events in Pune  ",
      });

      expect(parsed.query).toBe("Find AI events in Pune");
      expect(parsed.limit).toBe(12);
    });

    it("rejects empty or overly short queries and unknown fields", () => {
      expect(discoverEventsSchema.safeParse({ query: "a" }).success).toBe(false);
      expect(
        discoverEventsSchema.safeParse({ query: "valid query", extra: true })
          .success
      ).toBe(false);
    });
  });

  describe("extractedDiscoveryIntentSchema", () => {
    it("normalizes null fields to undefined and preserves valid filters", () => {
      const parsed = extractedDiscoveryIntentSchema.parse({
        semanticQuery: "artificial intelligence workshop",
        venue: "Pune",
        category: null,
        startDate: "2027-01-02",
        endDate: "2027-01-03",
        minPrice: null,
        maxPrice: 1000,
        isFreeOnly: null,
        summary: "Finding AI events in Pune under ₹1,000",
        suggestedKeywords: ["ai", "machine learning"],
      });

      expect(parsed.venue).toBe("Pune");
      expect(parsed.category).toBeUndefined();
      expect(parsed.minPrice).toBeUndefined();
      expect(parsed.maxPrice).toBe(1000);
      expect(parsed.isFreeOnly).toBeUndefined();
      expect(parsed.suggestedKeywords).toEqual(["ai", "machine learning"]);
    });
  });
});
