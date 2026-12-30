import api from "./api";
import type { ApiResponse } from "../types/api.types";
import type { Event } from "../types/event.types";
import type {
  FeedbackSentiment,
  PersonalizedRecommendationsResponse,
  UpdatePreferencesInput,
  UserInteractions,
  UserPreferences,
} from "../types/recommendation.types";

export const getRecommendations = async (
  limit: number = 6
): Promise<PersonalizedRecommendationsResponse> => {
  const response = await api.get<
    ApiResponse<PersonalizedRecommendationsResponse>
  >("/recommendations", {
    params: { limit },
  });
  return response.data.data;
};

export const getUserInteractions = async (): Promise<UserInteractions> => {
  const response = await api.get<ApiResponse<UserInteractions>>(
    "/recommendations/interactions"
  );
  return response.data.data;
};

export const updatePreferences = async (
  input: UpdatePreferencesInput
): Promise<UserPreferences> => {
  const response = await api.put<ApiResponse<UserPreferences>>(
    "/recommendations/preferences",
    input
  );
  return response.data.data;
};

export const getSavedEvents = async (): Promise<Event[]> => {
  const response = await api.get<ApiResponse<Event[]>>(
    "/recommendations/saved"
  );
  return response.data.data;
};

export const saveEvent = async (
  eventId: string
): Promise<{ savedEventIds: string[] }> => {
  const response = await api.post<ApiResponse<{ savedEventIds: string[] }>>(
    `/recommendations/saved/${eventId}`
  );
  return response.data.data;
};

export const unsaveEvent = async (
  eventId: string
): Promise<{ savedEventIds: string[] }> => {
  const response = await api.delete<ApiResponse<{ savedEventIds: string[] }>>(
    `/recommendations/saved/${eventId}`
  );
  return response.data.data;
};

export const submitEventFeedback = async (
  eventId: string,
  sentiment: FeedbackSentiment
): Promise<{ eventId: string; sentiment: FeedbackSentiment }> => {
  const response = await api.post<
    ApiResponse<{ eventId: string; sentiment: FeedbackSentiment }>
  >(`/recommendations/feedback/${eventId}`, { sentiment });
  return response.data.data;
};

export const clearEventFeedback = async (
  eventId: string
): Promise<{ eventId: string; removed: boolean }> => {
  const response = await api.delete<
    ApiResponse<{ eventId: string; removed: boolean }>
  >(`/recommendations/feedback/${eventId}`);
  return response.data.data;
};
