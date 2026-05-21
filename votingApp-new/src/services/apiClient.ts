import axios from "axios";

import { appConfig } from "../constants/appConfig";
import { useAuthStore } from "../store/authStore";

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
