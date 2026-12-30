import type { GoogleGenAI } from "@google/genai" with { "resolution-mode": "import" };

import { env } from "../config/env";
import { paiseToRupees } from "../utils/money";
import {
  extractedDiscoveryIntentSchema,
  type ExtractedDiscoveryIntent,
} from "../validators/event.validator";

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

const getClient = async (): Promise<GoogleGenAI> => {
  const apiKey = env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  if (!cachedClient || cachedApiKey !== apiKey) {
    const { GoogleGenAI } = await import("@google/genai");
    cachedClient = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }

  return cachedClient;
};

export const isAiConfigured = (): boolean => {
  return Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0);
};

export interface EmbeddableEvent {
  eventCode?: string;
  name: string;
  venue: string;
  category: string;
  description?: string;
  eventDate: Date;
  ticketPrice: number; // stored in paise
}

export const buildEventEmbeddingText = (event: EmbeddableEvent): string => {
  const rupees = paiseToRupees(event.ticketPrice);
  const priceLabel = rupees === 0 ? "Free event (₹0)" : `₹${rupees}`;
  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(event.eventDate));

  const parts = [
    `Event: ${event.name}`,
    `Category: ${event.category}`,
    `Venue: ${event.venue}`,
    `Date: ${dateLabel} IST`,
    `Price: ${priceLabel}`,
  ];

  if (event.eventCode) {
    parts.push(`Code: ${event.eventCode}`);
  }

  if (event.description?.trim()) {
    parts.push(`Description: ${event.description.trim()}`);
  }

  return parts.join("\n");
};

export type EmbeddingTaskType = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

export const generateEmbedding = async (
  text: string,
  taskType: EmbeddingTaskType = "RETRIEVAL_QUERY"
): Promise<number[]> => {
  const ai = await getClient();

  const response = await ai.models.embedContent({
    model: env.GEMINI_EMBEDDING_MODEL,
    contents: text,
    config: {
      outputDimensionality: env.GEMINI_EMBEDDING_DIMENSIONS,
      taskType,
    },
  });

  const values = response.embeddings?.[0]?.values;

  if (!values || values.length === 0) {
    throw new Error("Gemini returned an empty embedding vector");
  }

  return values;
};

const INTENT_JSON_SCHEMA = {
  type: "object",
  properties: {
    semanticQuery: {
      type: "string",
      description:
        "A concise descriptive query capturing the topic, vibe, audience, and intent for semantic vector search.",
    },
    venue: {
      type: ["string", "null"],
      description:
        "City name or venue keyword mentioned by the user (e.g. 'Pune', 'Mumbai', 'Convention Centre'), or null if not specified.",
    },
    category: {
      type: ["string", "null"],
      description:
        "Best matching event category (prefer an exact match from the provided available categories list), or null if ambiguous or not specified.",
    },
    startDate: {
      type: ["string", "null"],
      description:
        "Start of the requested date range as ISO-8601 datetime with +05:30 offset (IST) or YYYY-MM-DD, or null if not specified.",
    },
    endDate: {
      type: ["string", "null"],
      description:
        "End of the requested date range as ISO-8601 datetime with +05:30 offset (IST) or YYYY-MM-DD, or null if not specified.",
    },
    minPrice: {
      type: ["number", "null"],
      description:
        "Minimum ticket price in INR rupees (number), or null if not specified.",
    },
    maxPrice: {
      type: ["number", "null"],
      description:
        "Maximum ticket price in INR rupees (number), or null if not specified. Use 0 for free-only queries.",
    },
    isFreeOnly: {
      type: ["boolean", "null"],
      description: "true only if the user explicitly asks for free events, else null.",
    },
    summary: {
      type: "string",
      description:
        "A friendly, concise one-sentence summary of what the search understood (under 140 characters).",
    },
    suggestedKeywords: {
      type: "array",
      items: { type: "string" },
      description:
        "Up to 6 short single-word or two-word topic/intent keywords useful for fallback matching.",
    },
  },
  required: ["semanticQuery", "summary", "suggestedKeywords"],
};

const formatIstReferenceDate = (date: Date): string => {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return `${formatter.format(date)} IST (+05:30)`;
};

const sanitizeIntent = (
  intent: ExtractedDiscoveryIntent,
  originalQuery: string
): ExtractedDiscoveryIntent => {
  const sanitized: ExtractedDiscoveryIntent = {
    ...intent,
    semanticQuery: intent.semanticQuery?.trim() || originalQuery.trim(),
    summary:
      intent.summary?.trim() || `Showing relevant events for "${originalQuery.trim()}"`,
    suggestedKeywords: (intent.suggestedKeywords ?? []).slice(0, 8),
  };

  if (sanitized.isFreeOnly) {
    sanitized.minPrice = 0;
    sanitized.maxPrice = 0;
  }

  if (
    sanitized.minPrice !== undefined &&
    sanitized.maxPrice !== undefined &&
    sanitized.minPrice > sanitized.maxPrice
  ) {
    sanitized.minPrice = undefined;
    sanitized.maxPrice = undefined;
  }

  if (sanitized.startDate && sanitized.endDate) {
    const startMs = Date.parse(
      /^\d{4}-\d{2}-\d{2}$/.test(sanitized.startDate)
        ? `${sanitized.startDate}T00:00:00+05:30`
        : sanitized.startDate
    );
    const endMs = Date.parse(
      /^\d{4}-\d{2}-\d{2}$/.test(sanitized.endDate)
        ? `${sanitized.endDate}T23:59:59.999+05:30`
        : sanitized.endDate
    );

    if (
      !Number.isNaN(startMs) &&
      !Number.isNaN(endMs) &&
      startMs > endMs
    ) {
      sanitized.startDate = undefined;
      sanitized.endDate = undefined;
    }
  }

  return sanitized;
};

export const extractDiscoveryIntent = async (
  query: string,
  referenceDate: Date = new Date(),
  availableCategories: string[] = []
): Promise<ExtractedDiscoveryIntent> => {
  const ai = await getClient();

  const categoryHint =
    availableCategories.length > 0
      ? `Available categories in database: ${availableCategories.join(", ")}. Only set "category" to a value that closely matches one of these (prefer the exact spelling); otherwise leave "category" as null and capture the topic in "semanticQuery" and "suggestedKeywords".`
      : "No predefined category list provided. Only set \"category\" if the user clearly names a broad event category; otherwise use null.";

  const systemPrompt = [
    "You are an intelligent query parser for Evently, an Indian event ticket booking platform.",
    `Current date and time: ${formatIstReferenceDate(referenceDate)}.`,
    "All relative dates ('today', 'tomorrow', 'this weekend', 'Sunday', 'next week', 'this month') MUST be resolved in Asia/Kolkata (+05:30) timezone relative to the current date above.",
    "For 'this weekend', use the upcoming Saturday 00:00:00+05:30 through Sunday 23:59:59+05:30 (or if today is Saturday/Sunday, from today through Sunday 23:59:59+05:30).",
    "For a single weekday like 'Sunday', resolve to the upcoming Sunday (or today if today is Sunday) from 00:00:00+05:30 to 23:59:59+05:30.",
    "Prices are always in Indian Rupees (INR / ₹). 'under ₹1,000' -> maxPrice: 1000. 'free' -> isFreeOnly: true, minPrice: 0, maxPrice: 0.",
    "Do NOT invent filters the user did not imply. Leave unspecified fields as null.",
    "Be careful with broad or playful queries like 'Suggest something interesting to attend with my friends on Sunday' — keep category null so semantic search returns diverse fun events.",
    categoryHint,
  ].join("\n");

  const response = await ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: `User search query: "${query}"`,
    config: {
      systemInstruction: systemPrompt,
      temperature: 0.1,
      responseMimeType: "application/json",
      responseJsonSchema: INTENT_JSON_SCHEMA,
    },
  });

  const rawText = response.text;

  if (!rawText) {
    throw new Error("Gemini returned an empty intent response");
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new Error("Gemini returned invalid JSON for intent extraction");
  }

  const validated = extractedDiscoveryIntentSchema.parse(parsedJson);
  return sanitizeIntent(validated, query);
};

export const cosineSimilarity = (a: number[], b: number[]): number => {
  if (a.length === 0 || a.length !== b.length) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i += 1) {
    const valA = a[i];
    const valB = b[i];
    dotProduct += valA * valB;
    normA += valA * valA;
    normB += valB * valB;
  }

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
};
