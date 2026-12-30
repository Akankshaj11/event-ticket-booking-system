import type { HydratedDocument, PipelineStage } from "mongoose";

import { env } from "../config/env";
import Event, { type IEvent } from "../models/Event";
import { AppError } from "../utils/AppError";
import { escapeRegex } from "../utils/escapeRegex";
import { formatEvent } from "../utils/event.mapper";
import { rupeesToPaise } from "../utils/money";
import type {
  DiscoverEventsInput,
  ExtractedDiscoveryIntent,
} from "../validators/event.validator";
import {
  buildEventEmbeddingText,
  cosineSimilarity,
  extractDiscoveryIntent,
  generateEmbedding,
  isAiConfigured,
} from "./ai.service";
import { recordSearchHistory } from "./recommendation.service";

const SOLD_OUT_RETENTION_MS = 24 * 60 * 60 * 1000;

export type DiscoverySearchMode =
  | "atlas_vector"
  | "vector_fallback"
  | "keyword_fallback";

export interface DiscoveryExtractedFilters {
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  isFreeOnly?: boolean;
}

export interface DiscoverEventsResult {
  query: string;
  searchMode: DiscoverySearchMode;
  aiSummary: string;
  extractedFilters: DiscoveryExtractedFilters;
  events: Array<ReturnType<typeof formatEvent>>;
}

const parseFilterDate = (value: string, endOfDay: boolean): Date | undefined => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(
      endOfDay
        ? `${value}T23:59:59.999+05:30`
        : `${value}T00:00:00.000+05:30`
    );
    return Number.isNaN(parsed.getTime()) ? undefined : parsed;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
};

const roundScore = (score: number): number => {
  return Math.round(Math.max(0, Math.min(1, score)) * 10000) / 10000;
};

const buildFilterObjects = (
  intent: ExtractedDiscoveryIntent,
  now: Date
) => {
  const soldOutCutoff = new Date(now.getTime() - SOLD_OUT_RETENTION_MS);

  const dateFilter: { $gt: Date; $gte?: Date; $lte?: Date } = {
    $gt: now,
  };

  let parsedStartDate: Date | undefined;
  let parsedEndDate: Date | undefined;

  if (intent.startDate) {
    parsedStartDate = parseFilterDate(intent.startDate, false);
    if (parsedStartDate) {
      dateFilter.$gte = parsedStartDate;
    }
  }

  if (intent.endDate) {
    parsedEndDate = parseFilterDate(intent.endDate, true);
    if (parsedEndDate) {
      dateFilter.$lte = parsedEndDate;
    }
  }

  // Ensure startDate <= endDate after parsing
  if (
    dateFilter.$gte &&
    dateFilter.$lte &&
    dateFilter.$gte > dateFilter.$lte
  ) {
    delete dateFilter.$gte;
    delete dateFilter.$lte;
    parsedStartDate = undefined;
    parsedEndDate = undefined;
  }

  const priceFilter: { $gte?: number; $lte?: number } = {};
  if (intent.minPrice !== undefined) {
    priceFilter.$gte = rupeesToPaise(intent.minPrice);
  }
  if (intent.maxPrice !== undefined) {
    priceFilter.$lte = rupeesToPaise(intent.maxPrice);
  }

  const hasPriceFilter =
    priceFilter.$gte !== undefined || priceFilter.$lte !== undefined;

  const mongoFilter: Record<string, unknown> = {
    eventDate: dateFilter,
    $or: [
      { seatsAvailable: { $gt: 0 } },
      { soldOutAt: { $exists: false } },
      { soldOutAt: null },
      { soldOutAt: { $gt: soldOutCutoff } },
    ],
  };

  if (hasPriceFilter) {
    mongoFilter.ticketPrice = priceFilter;
  }

  if (intent.venue) {
    mongoFilter.venue = {
      $regex: escapeRegex(intent.venue),
      $options: "i",
    };
  }

  if (intent.category) {
    mongoFilter.category = {
      $regex: `^${escapeRegex(intent.category)}$`,
      $options: "i",
    };
  }

  // Pre-filter for Atlas $vectorSearch (only indexed filter paths)
  const atlasPreFilter: Record<string, unknown> = {
    eventDate: dateFilter,
  };

  if (hasPriceFilter) {
    atlasPreFilter.ticketPrice = priceFilter;
  }

  const postVectorMatch: Record<string, unknown> = {
    $or: mongoFilter.$or,
  };

  if (intent.venue) {
    postVectorMatch.venue = mongoFilter.venue;
  }

  if (intent.category) {
    postVectorMatch.category = mongoFilter.category;
  }

  const extractedFilters: DiscoveryExtractedFilters = {};
  if (intent.venue) extractedFilters.venue = intent.venue;
  if (intent.category) extractedFilters.category = intent.category;
  if (parsedStartDate) extractedFilters.startDate = parsedStartDate.toISOString();
  if (parsedEndDate) extractedFilters.endDate = parsedEndDate.toISOString();
  if (intent.minPrice !== undefined) extractedFilters.minPrice = intent.minPrice;
  if (intent.maxPrice !== undefined) extractedFilters.maxPrice = intent.maxPrice;
  if (intent.isFreeOnly) extractedFilters.isFreeOnly = true;

  return {
    mongoFilter,
    atlasPreFilter,
    postVectorMatch,
    extractedFilters,
  };
};

type EventWithVectorScore = IEvent & {
  _id: { toString(): string };
  vectorScore?: number;
};

const runAtlasVectorSearch = async (
  queryVector: number[],
  atlasPreFilter: Record<string, unknown>,
  postVectorMatch: Record<string, unknown>,
  limit: number
): Promise<EventWithVectorScore[] | null> => {
  try {
    const pipeline: PipelineStage[] = [
      {
        $vectorSearch: {
          index: env.VECTOR_SEARCH_INDEX_NAME,
          path: "embedding",
          queryVector,
          numCandidates: Math.max(limit * 15, 100),
          limit: Math.max(limit * 5, 50),
          filter: atlasPreFilter,
        },
      } as unknown as PipelineStage,
      {
        $addFields: {
          vectorScore: { $meta: "vectorSearchScore" },
        },
      },
      {
        $match: postVectorMatch,
      },
      {
        $limit: limit,
      },
      {
        $project: {
          embedding: 0,
          embeddingUpdatedAt: 0,
        },
      },
    ];

    const docs = await Event.aggregate<EventWithVectorScore>(pipeline);
    return docs;
  } catch {
    // Gracefully fall back when Atlas Vector Search index is missing or unsupported
    return null;
  }
};

const tokenizeForKeywordFallback = (
  query: string,
  intent: ExtractedDiscoveryIntent
): string[] => {
  const stopWords = new Set([
    "a",
    "an",
    "the",
    "in",
    "on",
    "at",
    "to",
    "for",
    "of",
    "and",
    "or",
    "is",
    "are",
    "me",
    "my",
    "i",
    "can",
    "find",
    "show",
    "suggest",
    "something",
    "with",
    "about",
    "under",
    "over",
    "this",
    "next",
    "events",
    "event",
    "attend",
    "learn",
    "suitable",
    "interesting",
  ]);

  const combined = [
    ...(intent.suggestedKeywords ?? []),
    ...query.split(/[^a-zA-Z0-9]+/),
  ];

  const unique = new Set<string>();
  for (const raw of combined) {
    const token = raw.trim().toLowerCase();
    if (token.length >= 2 && !stopWords.has(token)) {
      unique.add(token);
    }
  }

  return Array.from(unique);
};

export const syncEventEmbedding = async (
  eventOrId: string | HydratedDocument<IEvent>
): Promise<boolean> => {
  if (!isAiConfigured()) {
    return false;
  }

  try {
    const event =
      typeof eventOrId === "string"
        ? await Event.findById(eventOrId)
        : eventOrId;

    if (!event) {
      return false;
    }

    const text = buildEventEmbeddingText({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      description: event.description,
      eventDate: event.eventDate,
      ticketPrice: event.ticketPrice,
    });

    const embedding = await generateEmbedding(text, "RETRIEVAL_DOCUMENT");

    await Event.updateOne(
      { _id: event._id },
      {
        $set: {
          embedding,
          embeddingUpdatedAt: new Date(),
        },
      }
    );

    return true;
  } catch (error) {
    console.warn(
      "Warning: Failed to sync event embedding:",
      error instanceof Error ? error.message : String(error)
    );
    return false;
  }
};

export const discoverEvents = async (
  input: DiscoverEventsInput,
  userId?: string
): Promise<DiscoverEventsResult> => {
  if (!isAiConfigured()) {
    throw new AppError(
      503,
      "AI Event Discovery is not configured. Please add GEMINI_API_KEY to the backend environment."
    );
  }

  const { query, limit } = input;
  const now = new Date();

  const availableCategories = await Event.distinct("category", {
    eventDate: { $gt: now },
  });

  // Extract structured intent and generate query embedding in parallel for low latency
  let intent: ExtractedDiscoveryIntent;
  let queryVector: number[] | null = null;

  try {
    const [intentResult, embeddingResult] = await Promise.allSettled([
      extractDiscoveryIntent(
        query,
        now,
        availableCategories.filter((c): c is string => typeof c === "string")
      ),
      generateEmbedding(query, "RETRIEVAL_QUERY"),
    ]);

    if (intentResult.status === "fulfilled") {
      intent = intentResult.value;
    } else {
      throw intentResult.reason;
    }

    if (embeddingResult.status === "fulfilled") {
      queryVector = embeddingResult.value;
    } else {
      console.warn(
        "Warning: Failed to generate query embedding, falling back to structured search:",
        embeddingResult.reason instanceof Error
          ? embeddingResult.reason.message
          : String(embeddingResult.reason)
      );
    }
  } catch (error) {
    console.error("AI discovery intent extraction failed:", error);
    throw new AppError(
      502,
      "AI Event Discovery is temporarily unavailable. Please try standard search."
    );
  }

  const {
    mongoFilter,
    atlasPreFilter,
    postVectorMatch,
    extractedFilters,
  } = buildFilterObjects(intent, now);

  const aiSummary =
    intent.summary || `Showing relevant events for "${query}"`;

  // Best-effort search history logging to feed personalized recommendations
  if (userId) {
    void recordSearchHistory({
      userId,
      query,
      category: extractedFilters.category,
      venue: extractedFilters.venue,
      maxPrice: extractedFilters.maxPrice,
      queryEmbedding: queryVector ?? undefined,
    });
  }

  // Tier 1: MongoDB Atlas Vector Search
  if (queryVector) {
    const atlasResults = await runAtlasVectorSearch(
      queryVector,
      atlasPreFilter,
      postVectorMatch,
      limit
    );

    if (atlasResults && atlasResults.length > 0) {
      return {
        query,
        searchMode: "atlas_vector",
        aiSummary,
        extractedFilters,
        events: atlasResults.map((doc) =>
          formatEvent(
            doc,
            doc.vectorScore !== undefined
              ? roundScore(doc.vectorScore)
              : undefined
          )
        ),
      };
    }
  }

  // Tier 2 & 3: Fetch candidates matching structured filters (including embeddings if present)
  const candidates = await Event.find(mongoFilter)
    .select("+embedding")
    .sort({ eventDate: 1, _id: 1 });

  if (candidates.length === 0) {
    return {
      query,
      searchMode: queryVector ? "vector_fallback" : "keyword_fallback",
      aiSummary,
      extractedFilters,
      events: [],
    };
  }

  // Tier 2: In-memory cosine similarity fallback
  if (queryVector) {
    const embeddedCandidates = candidates
      .filter(
        (doc) =>
          Array.isArray(doc.embedding) &&
          doc.embedding.length === queryVector.length
      )
      .map((doc) => ({
        doc,
        score: cosineSimilarity(queryVector, doc.embedding as number[]),
      }))
      .sort((a, b) => b.score - a.score);

    if (embeddedCandidates.length > 0) {
      const top = embeddedCandidates.slice(0, limit);
      return {
        query,
        searchMode: "vector_fallback",
        aiSummary,
        extractedFilters,
        events: top.map(({ doc, score }) =>
          formatEvent(doc, roundScore(score))
        ),
      };
    }
  }

  // Tier 3: Structured filter + keyword scoring fallback (before embeddings are generated)
  const keywords = tokenizeForKeywordFallback(query, intent);
  const scored = candidates.map((doc) => {
    const haystack = [doc.name, doc.venue, doc.category, doc.description ?? ""]
      .join(" ")
      .toLowerCase();

    let hits = 0;
    for (const kw of keywords) {
      if (haystack.includes(kw)) {
        hits += 1;
      }
    }

    return { doc, hits };
  });

  const matchingScored =
    keywords.length > 0 && scored.some((item) => item.hits > 0)
      ? scored
          .filter((item) => item.hits > 0)
          .sort(
            (a, b) =>
              b.hits - a.hits ||
              a.doc.eventDate.getTime() - b.doc.eventDate.getTime()
          )
      : scored;

  return {
    query,
    searchMode: "keyword_fallback",
    aiSummary,
    extractedFilters,
    events: matchingScored
      .slice(0, limit)
      .map(({ doc, hits }) =>
        formatEvent(
          doc,
          keywords.length > 0 && hits > 0
            ? roundScore(hits / keywords.length)
            : undefined
        )
      ),
  };
};
