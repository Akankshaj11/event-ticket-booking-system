import type { Event } from "./event.types";

export type FeedbackSentiment = "LIKE" | "DISLIKE";

export interface UserPreferences {
  preferredCategories: string[];
  preferredLocation?: string;
  maxBudget?: number;
  savedEventIds: string[];
}

export interface UpdatePreferencesInput {
  preferredCategories?: string[];
  preferredLocation?: string | null;
  maxBudget?: number | null;
}

export interface UserInteractions {
  savedEventIds: string[];
  feedback: Record<string, FeedbackSentiment>;
  preferences: UserPreferences;
}

export interface RecommendationScoreBreakdown {
  content: number;
  semantic: number;
  collaborative: number;
  hybrid: number;
}

export interface RecommendedEvent extends Event {
  scoreBreakdown: RecommendationScoreBreakdown;
  reasons: string[];
}

export type RecommendationTechnique =
  | "content_based"
  | "semantic"
  | "collaborative";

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

export interface PersonalizedRecommendationsResponse {
  weightsUsed: RecommendationWeights;
  activeTechniques: RecommendationTechnique[];
  dataSignals: RecommendationDataSignals;
  isColdStart: boolean;
  recommendations: RecommendedEvent[];
}
