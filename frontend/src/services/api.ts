import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL;

if (!baseURL) {
  throw new Error(
    "VITE_API_URL is not configured"
  );
}

const api = axios.create({
  baseURL,

  timeout: 15000,

  headers: {
    "Content-Type": "application/json",
  },
});

let accessToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const setAccessToken = (
  token: string | null
): void => {
  accessToken = token;
};

export const setUnauthorizedHandler = (
  handler: (() => void) | null
): void => {
  onUnauthorized = handler;
};

api.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers.Authorization =
        `Bearer ${accessToken}`;
    }

    return config;
  },

  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      accessToken &&
      !error.config?.url?.includes("/auth/login") &&
      !error.config?.url?.includes("/auth/register")
    ) {
      onUnauthorized?.();
    }

    return Promise.reject(error);
  }
);

export default api;
