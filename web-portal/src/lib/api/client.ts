import {
  extractServerError,
  mapNetworkFailureMessage,
  mapStatusToUserMessage,
} from "./errors";

export {
  BACKEND_UNREACHABLE_MESSAGE,
  extractServerError,
  mapNetworkFailureMessage,
  mapStatusToUserMessage,
} from "./errors";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  token?: string | null;
  body?: Record<string, string | number | boolean | undefined>;
  json?: unknown;
  loginRequest?: boolean;
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 30_000;

function getBaseUrl(): string {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "");
  if (!base) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not set");
  }
  return base;
}

async function parseJsonResponse(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

function buildApiError(
  status: number,
  body: unknown,
  options: Pick<RequestOptions, "loginRequest">,
): ApiError {
  const serverError = extractServerError(body);
  const message = mapStatusToUserMessage(status, serverError, options);
  return new ApiError(message, status, body);
}

async function apiRequest<T>(
  path: string,
  options: RequestOptions & {
    headers: Record<string, string>;
    body?: BodyInit;
  },
): Promise<T> {
  const {
    method = "POST",
    loginRequest,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    headers,
    body,
  } = options;

  let res: Response;
  try {
    res = await fetch(`${getBaseUrl()}${path}`, {
      method,
      headers,
      body: method === "GET" ? undefined : body,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new ApiError(mapNetworkFailureMessage(), 0);
  }

  const data = await parseJsonResponse(res);
  if (!res.ok) {
    throw buildApiError(res.status, data, { loginRequest });
  }
  return data as T;
}

/** Form-encoded POST (matches legacy admin/citizen API). */
export async function apiFormPost<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { token, body, loginRequest, timeoutMs, method = "POST" } = options;
  const headers: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const params = new URLSearchParams();
  if (body) {
    for (const [k, v] of Object.entries(body)) {
      if (v !== undefined && v !== null) params.append(k, String(v));
    }
  }

  return apiRequest<T>(path, {
    method,
    loginRequest,
    timeoutMs,
    headers,
    body: method === "GET" ? undefined : params.toString(),
  });
}

export async function apiJson<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { token, json, loginRequest, timeoutMs, method = "POST" } = options;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  return apiRequest<T>(path, {
    method,
    loginRequest,
    timeoutMs,
    headers,
    body: json ? JSON.stringify(json) : undefined,
  });
}

export async function apiGet<T>(
  path: string,
  options: Omit<RequestOptions, "method" | "body" | "json"> = {},
): Promise<T> {
  const { token, loginRequest, timeoutMs } = options;
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  return apiRequest<T>(path, {
    method: "GET",
    loginRequest,
    timeoutMs,
    headers,
  });
}

export { getBaseUrl };
