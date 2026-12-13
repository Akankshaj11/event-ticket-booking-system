import axios from "axios";

import type {
  ApiErrorResponse,
} from "../../types/api.types";

export const getErrorMessage = (
  error: unknown
): string => {

  if (
    axios.isAxiosError<ApiErrorResponse>(error)
  ) {

    if (error.response?.data?.message) {
      return error.response.data.message;
    }

    if (error.code === "ECONNABORTED") {
      return "The request timed out. Please try again.";
    }

    if (!error.response) {
      return "Unable to connect to the server. Please check your connection.";
    }

    return "Something went wrong. Please try again.";
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected error occurred.";
};