import axios from "axios";

import { appConfig } from "../constants/appConfig";
import { useAuthStore } from "../store/authStore";
import {
  ApiRequestError,
  isLoginRequestUrl,
  mapNetworkFailureMessage,
  toApiRequestError,
} from "./apiErrors";

/** Axios instance; `baseURL` from `EXPO_PUBLIC_API_BASE_URL` in `.env` (see `appConfig`). */
export const apiClient = axios.create({
  baseURL: appConfig.apiBaseUrl,
  timeout: 30_000,
  headers: {
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().session?.token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!axios.isAxiosError(error) || !error.response) {
      return Promise.reject(
        new ApiRequestError(mapNetworkFailureMessage(), 0),
      );
    }

    const loginRequest = isLoginRequestUrl(error.config?.url);
    return Promise.reject(
      toApiRequestError(
        error.response.status,
        error.response.data,
        loginRequest,
      ),
    );
  },
);

export {
  ApiRequestError,
  BACKEND_UNREACHABLE_MESSAGE,
  mapNetworkFailureMessage,
} from "./apiErrors";
