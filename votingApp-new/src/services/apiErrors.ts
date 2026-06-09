import {
  LOGIN_FAILED_MESSAGE,
} from "../constants/authMessages";

export const BACKEND_UNREACHABLE_MESSAGE =
  "Backend server is not responding.";

export const GENERIC_SERVER_ERROR_MESSAGE =
  "Something went wrong. Please try again later.";

const UNSAFE_ERROR_MARKERS = [
  "traceback",
  "exception",
  "mysql",
  "werkzeug",
];

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: unknown,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export function isSafeServerError(message: string): boolean {
  const trimmed = message.trim();
  if (!trimmed || trimmed.length > 300) return false;
  const lower = trimmed.toLowerCase();
  return !UNSAFE_ERROR_MARKERS.some((marker) => lower.includes(marker));
}

export function extractServerError(body: unknown): string | undefined {
  if (typeof body !== "object" || !body || !("error" in body)) {
    return undefined;
  }
  const msg = String((body as { error: string }).error);
  return isSafeServerError(msg) ? msg : undefined;
}

const LOGIN_PATH_PATTERN =
  /\/auth\/login|\/admin\/login|\/politician\/login/i;

export function isLoginRequestUrl(url: string | undefined): boolean {
  return LOGIN_PATH_PATTERN.test(url ?? "");
}

export function mapStatusToUserMessage(
  status: number,
  serverError?: string,
  loginRequest = false,
): string {
  if (loginRequest && status === 401) {
    return LOGIN_FAILED_MESSAGE;
  }

  switch (status) {
    case 400:
      return serverError ?? "Invalid request.";
    case 401:
      return LOGIN_FAILED_MESSAGE;
    case 403:
      return serverError ?? "You don't have permission to perform this action.";
    case 404:
      return serverError ?? "The requested resource was not found.";
    case 429:
      return serverError ?? "Too many requests. Please wait and try again.";
    case 500:
    case 502:
    case 503:
      return GENERIC_SERVER_ERROR_MESSAGE;
    default:
      return serverError ?? GENERIC_SERVER_ERROR_MESSAGE;
  }
}

export function mapNetworkFailureMessage(): string {
  return BACKEND_UNREACHABLE_MESSAGE;
}

export function toApiRequestError(
  status: number,
  body: unknown,
  loginRequest: boolean,
): ApiRequestError {
  const serverError = extractServerError(body);
  const message = mapStatusToUserMessage(status, serverError, loginRequest);
  return new ApiRequestError(message, status, body);
}
