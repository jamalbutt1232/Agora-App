import axios from "axios";

import { apiRoutes } from "../constants/apiRoutes";
import { appConfig } from "../constants/appConfig";
import { apiClient } from "./apiClient";
import type {
  PoliticianApplicationStatus,
  PoliticianSession,
  PoliticianSignupPayload,
  PoliticianSignupResult,
} from "../types/politician";

import { LOGIN_FAILED_MESSAGE } from "../constants/authMessages";

export class PoliticianApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "PoliticianApiError";
    this.status = status;
  }
}

function parseApiError(data: unknown, status: number): PoliticianApiError {
  if (typeof data === "object" && data && "error" in data) {
    return new PoliticianApiError(String((data as { error: string }).error), status);
  }
  return new PoliticianApiError(`Request failed (${status})`, status);
}

export function isPoliticianAuthError(error: unknown): boolean {
  return (
    error instanceof PoliticianApiError &&
    (error.status === 401 || error.status === 403)
  );
}

/** Politician APIs use separate auth — do not send citizen JWT. */
const publicClient = axios.create({
  baseURL: appConfig.apiBaseUrl,
  timeout: 30_000,
  headers: { Accept: "application/json" },
});

export async function politicianSignup(
  payload: PoliticianSignupPayload,
  citizenToken?: string | null,
): Promise<PoliticianSignupResult> {
  const { data, status } = await publicClient.post<unknown>(
    apiRoutes.politician.signup,
    {
      fullName: payload.fullName.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      role: payload.role.trim(),
      organization: payload.organization.trim(),
      territoryType: payload.territoryType,
      territoryLabel: payload.territoryLabel.trim(),
      ...(payload.officialSourceUrl?.trim()
        ? { officialSourceUrl: payload.officialSourceUrl.trim() }
        : {}),
      ...(payload.pictureUrl?.trim()
        ? { pictureUrl: payload.pictureUrl.trim() }
        : {}),
    },
    {
      validateStatus: () => true,
      headers: citizenToken
        ? { Authorization: `Bearer ${citizenToken}` }
        : undefined,
    },
  );
  if (status < 200 || status >= 300) {
    throw parseApiError(data, status);
  }
  const body = data as PoliticianSignupResult;
  if (!body?.applicationId) {
    throw new Error("Unexpected signup response");
  }
  return body;
}

export async function politicianLogin(
  email: string,
  password: string,
): Promise<PoliticianSession> {
  const body = new URLSearchParams();
  body.set("email", email.trim().toLowerCase());
  body.set("pass", password);

  const { data, status } = await publicClient.post<unknown>(
    apiRoutes.politician.login,
    body.toString(),
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      validateStatus: () => true,
    },
  );
  if (status !== 200) {
    if (status === 401) {
      throw new PoliticianApiError(LOGIN_FAILED_MESSAGE, status);
    }
    throw parseApiError(data, status);
  }
  const session = data as PoliticianSession;
  if (!session?.token) {
    throw new Error("Unexpected login response");
  }
  return session;
}

export async function fetchMyPoliticianApplications(): Promise<
  PoliticianApplicationStatus[]
> {
  const { data, status } = await apiClient.get<unknown>(
    apiRoutes.user.politicianApplications,
    { validateStatus: () => true },
  );
  if (status !== 200) {
    throw parseApiError(data, status);
  }
  return Array.isArray(data) ? (data as PoliticianApplicationStatus[]) : [];
}

export async function fetchPoliticianStatus(
  politicianToken: string,
): Promise<PoliticianApplicationStatus> {
  const { data, status } = await publicClient.get<unknown>(
    apiRoutes.politician.status,
    {
      headers: { Authorization: `Bearer ${politicianToken}` },
      validateStatus: () => true,
    },
  );
  if (status !== 200) {
    throw parseApiError(data, status);
  }
  return data as PoliticianApplicationStatus;
}
