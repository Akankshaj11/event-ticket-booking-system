import mongoose from "mongoose";

import Booking from "../models/Booking";
import Event, { type IEvent } from "../models/Event";
import EventFeedback, { type FeedbackSentiment } from "../models/EventFeedback";
import SearchHistory from "../models/SearchHistory";
import User from "../models/User";
import { AppError } from "../utils/AppError";
import { formatEvent } from "../utils/event.mapper";
import { paiseToRupees, rupeesToPaise } from "../utils/money";
import type {
  EventFeedbackInput,
  UpdatePreferencesInput,
} from "../validators/recommendation.validator";
import { cosineSimilarity } from "./ai.service";

const SOLD_OUT_RETENTION_MS = 24 * 60 * 60 * 1000;
const MAX_SEARCH_HISTORY_USED = 20;

const STOP_WORDS = new Set([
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
  "pune",
  "mumbai",
  "bengaluru",
  "bangalore",
  "delhi",
  "hyderabad",
  "chennai",
]);

const clamp01 = (value: number): number => {
  return Math.max(0, Math.min(1, value));
};

const round4 = (value: number): number => {
  return Math.round(clamp01(value) * 10000) / 10000;
};

const tokenize = (text: string): string[] => {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));
};

const extractLocationTokens = (venue: string): string[] => {
  // Split "Pune Convention Centre, Baner" into meaningful parts
  return venue
    .split(/[,|-]/)
    .flatMap((part) => part.trim().split(/\s+/))
    .map((word) => word.trim().toLowerCase())
    .filter(
      (word) =>
        word.length >= 3 &&
        ![
          "hall",
          "centre",
          "center",
          "park",
          "club",
          "studio",
          "hub",
          "arena",
          "stadium",
          "auditorium",
          "convention",
          "world",
          "garden",
          "road",
          "street",
          "tech",
          "cowork",
          "lounge",
        ].includes(word)
    );
};

export interface RecordSearchHistoryInput {
  userId: string;
  query: string;
  category?: string;
  venue?: string;
  maxPrice?: number; // in rupees
  queryEmbedding?: number[];
}

export const recordSearchHistory = async (
  input: RecordSearchHistoryInput
): Promise<void> => {
  try {
    const trimmed = input.query.trim();
    if (!trimmed || !mongoose.isObjectIdOrHexString(input.userId)) {
      return;
    }

    await SearchHistory.create({
      userId: input.userId,
      query: trimmed.slice(0, 500),
      category: input.category?.trim() || undefined,
      venue: input.venue?.trim() || undefined,
      maxPrice:
        input.maxPrice !== undefined && input.maxPrice >= 0
          ? rupeesToPaise(input.maxPrice)
          : undefined,
      queryEmbedding:
        input.queryEmbedding && input.queryEmbedding.length > 0
          ? input.queryEmbedding
          : undefined,
    });
  } catch (error) {
    console.warn(
      "Warning: Failed to record search history:",
      error instanceof Error ? error.message : String(error)
    );
  }
};

export interface FormattedUserPreferences {
  preferredCategories: string[];
  preferredLocation?: string;
  maxBudget?: number; // rupees
  savedEventIds: string[];
}

const formatPreferences = (
  user: {
    preferences?: {
      preferredCategories?: string[];
      preferredLocation?: string;
      maxBudget?: number;
      savedEventIds?: mongoose.Types.ObjectId[];
    };
  }
): FormattedUserPreferences => {
  const prefs = user.preferences;
  return {
    preferredCategories: prefs?.preferredCategories ?? [],
    preferredLocation: prefs?.preferredLocation,
    maxBudget:
      prefs?.maxBudget !== undefined ? paiseToRupees(prefs.maxBudget) : undefined,
    savedEventIds: (prefs?.savedEventIds ?? []).map((id) => id.toString()),
  };
};

export const getUserPreferences = async (
  userId: string
): Promise<FormattedUserPreferences> => {
  const user = await User.findById(userId).select("preferences");
  if (!user) {
    throw new AppError(404, "User not found");
  }

  return formatPreferences(user);
};

export const updateUserPreferences = async (
  userId: string,
  input: UpdatePreferencesInput
): Promise<FormattedUserPreferences> => {
  const setFields: Record<string, unknown> = {};
  const unsetFields: Record<string, ""> = {};

  if (input.preferredCategories !== undefined) {
    const deduped = Array.from(
      new Set(input.preferredCategories.map((c) => c.trim()).filter(Boolean))
    );
    setFields["preferences.preferredCategories"] = deduped;
  }

  if (input.preferredLocation === null || input.preferredLocation === "") {
    unsetFields["preferences.preferredLocation"] = "";
  } else if (input.preferredLocation !== undefined) {
    setFields["preferences.preferredLocation"] = input.preferredLocation.trim();
  }

  if (input.maxBudget === null) {
    unsetFields["preferences.maxBudget"] = "";
  } else if (input.maxBudget !== undefined) {
    setFields["preferences.maxBudget"] = rupeesToPaise(input.maxBudget);
  }

  const updateQuery: {
    $set?: Record<string, unknown>;
    $unset?: Record<string, "">;
  } = {};

  if (Object.keys(setFields).length > 0) updateQuery.$set = setFields;
  if (Object.keys(unsetFields).length > 0) updateQuery.$unset = unsetFields;

  const updated =
    Object.keys(updateQuery).length > 0
      ? await User.findByIdAndUpdate(userId, updateQuery, {
          returnDocument: "after",
          runValidators: true,
        }).select("preferences")
      : await User.findById(userId).select("preferences");

  if (!updated) {
    throw new AppError(404, "User not found");
  }

  return formatPreferences(updated);
};

export const getSavedEvents = async (userId: string) => {
  const user = await User.findById(userId).select("preferences.savedEventIds");
  if (!user) {
    throw new AppError(404, "User not found");
  }

  const savedIds = user.preferences?.savedEventIds ?? [];
  if (savedIds.length === 0) {
    return [];
  }

  const events = await Event.find({
    _id: { $in: savedIds },
  });

  const eventMap = new Map(events.map((ev) => [ev._id.toString(), ev]));

  // Return in reverse saved order (most recently saved first), skipping deleted events
  return [...savedIds]
    .reverse()
    .map((id) => eventMap.get(id.toString()))
    .filter((ev): ev is NonNullable<typeof ev> => Boolean(ev))
    .map((ev) => formatEvent(ev));
};

export const saveEvent = async (
  userId: string,
  eventId: string
): Promise<{ savedEventIds: string[] }> => {
  if (!mongoose.isObjectIdOrHexString(eventId)) {
    throw new AppError(400, "Invalid event ID");
  }

  const exists = await Event.exists({ _id: eventId });
  if (!exists) {
    throw new AppError(404, "Event not found");
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    {
      $addToSet: {
        "preferences.savedEventIds": new mongoose.Types.ObjectId(eventId),
      },
    },
    { returnDocument: "after" }
  ).select("preferences.savedEventIds");

  if (!updated) {
    throw new AppError(404, "User not found");
  }

  return {
    savedEventIds: (updated.preferences?.savedEventIds ?? []).map((id) =>
      id.toString()
    ),
  };
};

export const unsaveEvent = async (
  userId: string,
  eventId: string
): Promise<{ savedEventIds: string[] }> => {
  if (!mongoose.isObjectIdOrHexString(eventId)) {
    throw new AppError(400, "Invalid event ID");
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    {
      $pull: {
        "preferences.savedEventIds": new mongoose.Types.ObjectId(eventId),
      },
    },
    { returnDocument: "after" }
  ).select("preferences.savedEventIds");

  if (!updated) {
    throw new AppError(404, "User not found");
  }

  return {
    savedEventIds: (updated.preferences?.savedEventIds ?? []).map((id) =>
      id.toString()
    ),
  };
};

export const setEventFeedback = async (
  userId: string,
  eventId: string,
  input: EventFeedbackInput
): Promise<{ eventId: string; sentiment: FeedbackSentiment }> => {
  if (!mongoose.isObjectIdOrHexString(eventId)) {
    throw new AppError(400, "Invalid event ID");
  }

  const exists = await Event.exists({ _id: eventId });
  if (!exists) {
    throw new AppError(404, "Event not found");
  }

  await EventFeedback.findOneAndUpdate(
    {
      userId: new mongoose.Types.ObjectId(userId),
      eventId: new mongoose.Types.ObjectId(eventId),
    },
    {
      $set: { sentiment: input.sentiment },
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
    }
  );

  return {
    eventId,
    sentiment: input.sentiment,
  };
};

export const removeEventFeedback = async (
  userId: string,
  eventId: string
): Promise<{ eventId: string; removed: boolean }> => {
  if (!mongoose.isObjectIdOrHexString(eventId)) {
    throw new AppError(400, "Invalid event ID");
  }

  const deleted = await EventFeedback.findOneAndDelete({
    userId: new mongoose.Types.ObjectId(userId),
    eventId: new mongoose.Types.ObjectId(eventId),
  });

  return {
    eventId,
    removed: Boolean(deleted),
  };
};

export const getUserInteractions = async (
  userId: string
): Promise<{
  savedEventIds: string[];
  feedback: Record<string, FeedbackSentiment>;
  preferences: FormattedUserPreferences;
}> => {
  const [user, feedbackDocs] = await Promise.all([
    User.findById(userId).select("preferences"),
    EventFeedback.find({ userId }).select("eventId sentiment"),
  ]);

  if (!user) {
    throw new AppError(404, "User not found");
  }

  const preferences = formatPreferences(user);
  const feedback: Record<string, FeedbackSentiment> = {};
  for (const doc of feedbackDocs) {
    feedback[doc.eventId.toString()] = doc.sentiment;
  }

  return {
    savedEventIds: preferences.savedEventIds,
    feedback,
    preferences,
  };
};

export interface RecommendationScoreBreakdown {
  content: number;
  semantic: number;
  collaborative: number;
  hybrid: number;
}

export interface RecommendedEventItem extends ReturnType<typeof formatEvent> {
  scoreBreakdown: RecommendationScoreBreakdown;
  reasons: string[];
}

export interface RecommendationWeights {
  content: number;
  semantic: number;
  collaborative: number;
}

export interface RecommendationDataSignals {
  bookingsCount: number;
  savedCount: number;
  likesCount: number;
  dislikesCount: number;
  searchesCount: number;
  similarUsersCount: number;
  hasExplicitPreferences: boolean;
  semanticMode: "embeddings" | "keywords" | "none";
}

export interface PersonalizedRecommendationsResult {
  weightsUsed: RecommendationWeights;
  activeTechniques: Array<"content_based" | "semantic" | "collaborative">;
  dataSignals: RecommendationDataSignals;
  isColdStart: boolean;
  recommendations: RecommendedEventItem[];
}

type EventWithIdAndEmbedding = IEvent & {
  _id: mongoose.Types.ObjectId;
  embedding?: number[];
};

const addWeightedVector = (
  accumulator: number[] | null,
  vector: number[],
  weight: number
): number[] => {
  if (!accumulator || accumulator.length !== vector.length) {
    return vector.map((v) => v * weight);
  }

  for (let i = 0; i < vector.length; i += 1) {
    accumulator[i] += vector[i] * weight;
  }

  return accumulator;
};

export const getPersonalizedRecommendations = async (
  userId: string,
  limit: number = 6
): Promise<PersonalizedRecommendationsResult> => {
  const now = new Date();
  const soldOutCutoff = new Date(now.getTime() - SOLD_OUT_RETENTION_MS);

  const [user, userBookings, userFeedback, recentSearches, candidateEvents] =
    await Promise.all([
      User.findById(userId).select("preferences"),
      Booking.find({ userId }).sort({ bookedAt: -1 }).limit(50),
      EventFeedback.find({ userId }),
      SearchHistory.find({ userId })
        .select("+queryEmbedding")
        .sort({ createdAt: -1 })
        .limit(MAX_SEARCH_HISTORY_USED),
      Event.find({
        eventDate: { $gt: now },
        $or: [
          { seatsAvailable: { $gt: 0 } },
          { soldOutAt: { $exists: false } },
          { soldOutAt: null },
          { soldOutAt: { $gt: soldOutCutoff } },
        ],
      })
        .select("+embedding")
        .sort({ eventDate: 1, _id: 1 }),
    ]);

  if (!user) {
    throw new AppError(404, "User not found");
  }

  if (candidateEvents.length === 0) {
    return {
      weightsUsed: { content: 1, semantic: 0, collaborative: 0 },
      activeTechniques: ["content_based"],
      dataSignals: {
        bookingsCount: 0,
        savedCount: 0,
        likesCount: 0,
        dislikesCount: 0,
        searchesCount: 0,
        similarUsersCount: 0,
        hasExplicitPreferences: false,
        semanticMode: "none",
      },
      isColdStart: true,
      recommendations: [],
    };
  }

  const preferences = formatPreferences(user);
  const savedSet = new Set(preferences.savedEventIds);
  const confirmedBookedSet = new Set<string>();
  const likedSet = new Set<string>();
  const dislikedSet = new Set<string>();

  for (const booking of userBookings) {
    if (booking.status === "CONFIRMED") {
      confirmedBookedSet.add(booking.eventId.toString());
    }
  }

  for (const fb of userFeedback) {
    const idStr = fb.eventId.toString();
    if (fb.sentiment === "LIKE") {
      likedSet.add(idStr);
    } else {
      dislikedSet.add(idStr);
    }
  }

  // Load metadata + embeddings for all events the user has interacted with (including past ones)
  const interactedIds = Array.from(
    new Set([...confirmedBookedSet, ...savedSet, ...likedSet, ...dislikedSet])
  );

  const interactedEvents =
    interactedIds.length > 0
      ? await Event.find({
          _id: {
            $in: interactedIds.map((id) => new mongoose.Types.ObjectId(id)),
          },
        }).select("+embedding")
      : [];

  const interactedEventMap = new Map<string, EventWithIdAndEmbedding>();
  for (const ev of interactedEvents) {
    interactedEventMap.set(ev._id.toString(), ev as EventWithIdAndEmbedding);
  }

  // Positive interacted event set for collaborative filtering
  const positiveUserEventIds = new Set<string>([
    ...confirmedBookedSet,
    ...savedSet,
    ...likedSet,
  ]);

  // ---------------------------------------------------
  // 1. BUILD CONTENT-BASED USER PROFILE
  // ---------------------------------------------------
  const categoryScores = new Map<string, number>();
  const locationScores = new Map<string, number>();
  const priceSamplesPaise: number[] = [];
  const profileTokens = new Set<string>();

  const bumpCategory = (category: string | undefined, weight: number) => {
    if (!category) return;
    const key = category.trim().toLowerCase();
    if (!key) return;
    categoryScores.set(key, (categoryScores.get(key) ?? 0) + weight);
  };

  const bumpLocation = (location: string | undefined, weight: number) => {
    if (!location) return;
    for (const token of extractLocationTokens(location)) {
      locationScores.set(token, (locationScores.get(token) ?? 0) + weight);
    }
  };

  // Explicit preferences get high priority
  for (const cat of preferences.preferredCategories) {
    bumpCategory(cat, 3.0);
  }
  if (preferences.preferredLocation) {
    bumpLocation(preferences.preferredLocation, 3.0);
    // Also store full normalized preference string for clean reason display
  }

  // Learned signals from interacted events
  for (const [idStr, ev] of interactedEventMap.entries()) {
    const isLiked = likedSet.has(idStr);
    const isSaved = savedSet.has(idStr);
    const isBooked = confirmedBookedSet.has(idStr);
    const isDisliked = dislikedSet.has(idStr);

    let eventWeight = 0;
    if (isLiked) eventWeight += 2.2;
    if (isSaved) eventWeight += 1.8;
    if (isBooked) eventWeight += 2.0;
    if (isDisliked) eventWeight -= 1.5;

    bumpCategory(ev.category, eventWeight);

    if (eventWeight > 0) {
      bumpLocation(ev.venue, eventWeight * 0.6);
      priceSamplesPaise.push(ev.ticketPrice);
      for (const token of tokenize(
        `${ev.name} ${ev.category} ${ev.description ?? ""}`
      )) {
        profileTokens.add(token);
      }
    }
  }

  // Signals from search history (recency-weighted)
  recentSearches.forEach((entry, idx) => {
    const decay = Math.max(0.35, 1 - idx * 0.05);
    bumpCategory(entry.category, 1.4 * decay);
    bumpLocation(entry.venue, 1.2 * decay);
    if (entry.maxPrice !== undefined) {
      priceSamplesPaise.push(entry.maxPrice);
    }
    for (const token of tokenize(entry.query)) {
      profileTokens.add(token);
    }
  });

  const maxCategoryAffinity = Math.max(
    0,
    ...Array.from(categoryScores.values())
  );
  const maxLocationAffinity = Math.max(
    0,
    ...Array.from(locationScores.values())
  );

  // Target budget ceiling in paise (explicit preference takes precedence)
  const explicitMaxBudgetPaise =
    preferences.maxBudget !== undefined
      ? rupeesToPaise(preferences.maxBudget)
      : undefined;

  const inferredBudgetPaise =
    explicitMaxBudgetPaise !== undefined
      ? explicitMaxBudgetPaise
      : priceSamplesPaise.length > 0
        ? Math.round(
            priceSamplesPaise.reduce((sum, p) => sum + p, 0) /
              priceSamplesPaise.length
          )
        : undefined;

  const hasExplicitPreferences =
    preferences.preferredCategories.length > 0 ||
    Boolean(preferences.preferredLocation) ||
    preferences.maxBudget !== undefined;

  const hasUserSignals =
    hasExplicitPreferences ||
    positiveUserEventIds.size > 0 ||
    recentSearches.length > 0 ||
    dislikedSet.size > 0;

  // ---------------------------------------------------
  // 2. BUILD SEMANTIC USER INTEREST VECTOR
  // ---------------------------------------------------
  let userVector: number[] | null = null;
  let vectorDim = 0;

  const considerVector = (vec: number[] | undefined, weight: number) => {
    if (!Array.isArray(vec) || vec.length === 0) return;
    if (vectorDim === 0) {
      vectorDim = vec.length;
    } else if (vec.length !== vectorDim) {
      return;
    }
    userVector = addWeightedVector(userVector, vec, weight);
  };

  for (const [idStr, ev] of interactedEventMap.entries()) {
    if (likedSet.has(idStr)) considerVector(ev.embedding, 1.5);
    if (savedSet.has(idStr)) considerVector(ev.embedding, 1.3);
    if (confirmedBookedSet.has(idStr)) considerVector(ev.embedding, 1.2);
    if (dislikedSet.has(idStr)) considerVector(ev.embedding, -0.5);
  }

  recentSearches.forEach((entry, idx) => {
    const decay = Math.max(0.3, 1 - idx * 0.06);
    considerVector(entry.queryEmbedding, 0.9 * decay);
  });

  const hasAnyCandidateEmbeddings =
    vectorDim > 0 &&
    candidateEvents.some(
      (ev) => Array.isArray(ev.embedding) && ev.embedding.length === vectorDim
    );

  const semanticMode: RecommendationDataSignals["semanticMode"] =
    userVector !== null && hasAnyCandidateEmbeddings
      ? "embeddings"
      : profileTokens.size > 0
        ? "keywords"
        : "none";

  // ---------------------------------------------------
  // 3. COLLABORATIVE FILTERING (USER-USER JACCARD) + POPULARITY
  // ---------------------------------------------------
  const [peerBookings, peerLikes, peerSaves] = await Promise.all([
    Booking.find({ status: "CONFIRMED" }).select("userId eventId"),
    EventFeedback.find({ sentiment: "LIKE" }).select("userId eventId"),
    User.find({
      _id: { $ne: userId },
      "preferences.savedEventIds.0": { $exists: true },
    }).select("_id preferences.savedEventIds"),
  ]);

  const popularityCounts = new Map<string, number>();
  const peerInteractions = new Map<string, Set<string>>();

  const recordPeerInteraction = (peerId: string, eventId: string) => {
    popularityCounts.set(eventId, (popularityCounts.get(eventId) ?? 0) + 1);
    if (peerId === userId) return;

    let set = peerInteractions.get(peerId);
    if (!set) {
      set = new Set<string>();
      peerInteractions.set(peerId, set);
    }
    set.add(eventId);
  };

  for (const b of peerBookings) {
    recordPeerInteraction(b.userId.toString(), b.eventId.toString());
  }
  for (const fb of peerLikes) {
    recordPeerInteraction(fb.userId.toString(), fb.eventId.toString());
  }
  for (const u of peerSaves) {
    const peerId = u._id.toString();
    for (const savedId of u.preferences?.savedEventIds ?? []) {
      recordPeerInteraction(peerId, savedId.toString());
    }
  }

  const collaborativeEventWeights = new Map<string, number>();
  let similarUsersCount = 0;

  if (positiveUserEventIds.size > 0) {
    for (const [, peerSet] of peerInteractions.entries()) {
      let intersection = 0;
      for (const evId of peerSet) {
        if (positiveUserEventIds.has(evId)) {
          intersection += 1;
        }
      }

      if (intersection === 0) continue;

      const union = positiveUserEventIds.size + peerSet.size - intersection;
      const jaccard = union > 0 ? intersection / union : 0;

      if (jaccard <= 0) continue;
      similarUsersCount += 1;

      for (const evId of peerSet) {
        if (!positiveUserEventIds.has(evId)) {
          collaborativeEventWeights.set(
            evId,
            (collaborativeEventWeights.get(evId) ?? 0) + jaccard
          );
        }
      }
    }
  }

  const maxCollabWeight = Math.max(
    0,
    ...Array.from(collaborativeEventWeights.values())
  );
  const maxPopularity = Math.max(0, ...Array.from(popularityCounts.values()));
  const hasCollaborativeSignal = similarUsersCount > 0 && maxCollabWeight > 0;

  // ---------------------------------------------------
  // 4. DYNAMIC HYBRID WEIGHTS
  // ---------------------------------------------------
  let weights: RecommendationWeights;
  const activeTechniques: Array<
    "content_based" | "semantic" | "collaborative"
  > = ["content_based"];

  if (semanticMode !== "none" && hasCollaborativeSignal) {
    weights = { content: 0.4, semantic: 0.35, collaborative: 0.25 };
    activeTechniques.push("semantic", "collaborative");
  } else if (semanticMode !== "none") {
    weights = { content: 0.55, semantic: 0.45, collaborative: 0 };
    activeTechniques.push("semantic");
  } else if (hasCollaborativeSignal) {
    weights = { content: 0.7, semantic: 0, collaborative: 0.3 };
    activeTechniques.push("collaborative");
  } else {
    weights = { content: 1.0, semantic: 0, collaborative: 0 };
  }

  // ---------------------------------------------------
  // 5. SCORE & EXPLAIN CANDIDATE EVENTS
  // ---------------------------------------------------
  const eligibleCandidates = candidateEvents.filter((ev) => {
    const idStr = ev._id.toString();
    // Exclude already-booked events and explicitly disliked events
    return !confirmedBookedSet.has(idStr) && !dislikedSet.has(idStr);
  });

  const scored: RecommendedEventItem[] = eligibleCandidates.map((ev) => {
    const idStr = ev._id.toString();
    const reasons: string[] = [];

    // --- Content Score ---
    let contentScore = 0;

    if (!hasUserSignals) {
      // Cold start: blend popularity + recency
      const popScore =
        maxPopularity > 0 ? (popularityCounts.get(idStr) ?? 0) / maxPopularity : 0;
      const daysAhead = Math.max(
        0,
        (ev.eventDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
      const recencyScore = clamp01(1 - daysAhead / 60);
      contentScore = 0.55 * popScore + 0.45 * recencyScore;
      if (popScore >= 0.5 && maxPopularity > 0) {
        reasons.push("Popular on Evently");
      } else {
        reasons.push("Coming up soon");
      }
    } else {
      let weightedSum = 0;
      let totalPossible = 0;

      // Category affinity
      if (maxCategoryAffinity > 0) {
        totalPossible += 0.5;
        const catRaw = categoryScores.get(ev.category.trim().toLowerCase()) ?? 0;
        const catNorm = catRaw > 0 ? clamp01(catRaw / maxCategoryAffinity) : 0;
        weightedSum += 0.5 * catNorm;
        if (catNorm >= 0.45) {
          reasons.push(`Matches your interest in ${ev.category}`);
        }
      }

      // Location affinity
      if (maxLocationAffinity > 0) {
        totalPossible += 0.25;
        let locBest = 0;
        const venueLower = ev.venue.toLowerCase();
        for (const [token, score] of locationScores.entries()) {
          if (venueLower.includes(token)) {
            locBest = Math.max(locBest, score / maxLocationAffinity);
          }
        }
        weightedSum += 0.25 * clamp01(locBest);
        if (locBest >= 0.5) {
          const locLabel = preferences.preferredLocation || ev.venue;
          reasons.push(`Near your preferred location (${locLabel})`);
        }
      }

      // Budget fit
      if (inferredBudgetPaise !== undefined) {
        totalPossible += 0.25;
        let budgetFit = 0;
        if (ev.ticketPrice <= inferredBudgetPaise) {
          budgetFit = 1;
          if (explicitMaxBudgetPaise !== undefined) {
            reasons.push(
              ev.ticketPrice === 0
                ? "Free event within your budget"
                : `Fits your ₹${preferences.maxBudget} budget`
            );
          }
        } else {
          const overRatio =
            inferredBudgetPaise === 0
              ? 1
              : (ev.ticketPrice - inferredBudgetPaise) / inferredBudgetPaise;
          budgetFit = clamp01(1 - overRatio * 0.75);
        }
        weightedSum += 0.25 * budgetFit;
      }

      contentScore = totalPossible > 0 ? weightedSum / totalPossible : 0.4;

      if (savedSet.has(idStr)) {
        contentScore = clamp01(contentScore + 0.15);
        reasons.unshift("Saved in your bookmarks");
      }
    }

    // --- Semantic Score ---
    let semanticScore = 0;
    if (
      semanticMode === "embeddings" &&
      userVector !== null &&
      Array.isArray(ev.embedding) &&
      ev.embedding.length === vectorDim
    ) {
      const cos = cosineSimilarity(userVector, ev.embedding);
      // Map cosine similarity [-1, 1] -> [0, 1] with slight focus on positive similarity
      semanticScore = clamp01((cos + 1) / 2);
      if (cos >= 0.55) {
        reasons.push("Matches your interests semantically");
      }
    } else if (semanticMode === "keywords") {
      const eventTokens = tokenize(
        `${ev.name} ${ev.category} ${ev.description ?? ""}`
      );
      if (eventTokens.length > 0 && profileTokens.size > 0) {
        const hits = eventTokens.filter((t) => profileTokens.has(t)).length;
        semanticScore = clamp01(hits / Math.min(4, profileTokens.size));
        if (hits >= 2) {
          reasons.push("Similar to events you explored");
        }
      }
    }

    // --- Collaborative Score ---
    let collaborativeScore = 0;
    if (hasCollaborativeSignal) {
      const rawCollab = collaborativeEventWeights.get(idStr) ?? 0;
      collaborativeScore = rawCollab / maxCollabWeight;
      if (collaborativeScore >= 0.4) {
        reasons.push("Liked by users with similar taste");
      }
    }

    const hybridScore =
      weights.content * contentScore +
      weights.semantic * semanticScore +
      weights.collaborative * collaborativeScore;

    if (reasons.length === 0) {
      reasons.push("Recommended upcoming pick");
    }

    const roundedContent = round4(contentScore);
    const roundedSemantic = round4(semanticScore);
    const roundedCollab = round4(collaborativeScore);
    const roundedHybrid = round4(hybridScore);

    return {
      ...formatEvent(ev, roundedHybrid),
      scoreBreakdown: {
        content: roundedContent,
        semantic: roundedSemantic,
        collaborative: roundedCollab,
        hybrid: roundedHybrid,
      },
      reasons: Array.from(new Set(reasons)).slice(0, 3),
    };
  });

  scored.sort(
    (a, b) =>
      b.scoreBreakdown.hybrid - a.scoreBreakdown.hybrid ||
      new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime()
  );

  return {
    weightsUsed: weights,
    activeTechniques,
    dataSignals: {
      bookingsCount: confirmedBookedSet.size,
      savedCount: savedSet.size,
      likesCount: likedSet.size,
      dislikesCount: dislikedSet.size,
      searchesCount: recentSearches.length,
      similarUsersCount,
      hasExplicitPreferences,
      semanticMode,
    },
    isColdStart: !hasUserSignals,
    recommendations: scored.slice(0, limit),
  };
};
