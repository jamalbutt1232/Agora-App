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

/** JSON / form field map accepted by apiFormPost. */
export type ApiJsonFields = Record<
  string,
  string | number | boolean | null | undefined
>;

/** Body shapes supported when resolving a fetch request. */
export type ApiRequestBody =
  | BodyInit
  | string
  | URLSearchParams
  | FormData
  | ApiJsonFields;

/** Public API client options (does not intersect with RequestInit.body). */
export type ApiRequestOptions = Omit<
  RequestInit,
  "body" | "headers" | "method" | "signal" | "cache"
> & {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  token?: string | null;
  /** URL-encoded form fields (apiFormPost). */
  body?: ApiJsonFields;
  json?: unknown;
  loginRequest?: boolean;
  timeoutMs?: number;
};

/** @alias ApiRequestOptions */
export type RequestOptions = ApiRequestOptions;

type ResolvedFetchOptions = {
  method: NonNullable<ApiRequestOptions["method"]>;
  headers: Record<string, string>;
  body?: BodyInit | null;
  loginRequest?: boolean;
  timeoutMs: number;
};

const DEFAULT_TIMEOUT_MS = 30_000;

function getBaseUrl(): string {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "");
  if (!base) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not set");
  }
  return base;
}

function isApiJsonFields(value: ApiRequestBody): value is ApiJsonFields {
  return (
    typeof value === "object" &&
    value != null &&
    !(value instanceof URLSearchParams) &&
    !(value instanceof FormData) &&
    !(value instanceof Blob) &&
    !ArrayBuffer.isView(value) &&
    !(value instanceof ArrayBuffer)
  );
}

export function resolveFetchBody(
  body: ApiRequestBody | undefined | null,
): BodyInit | undefined {
  if (body == null) return undefined;
  if (typeof body === "string") return body;
  if (body instanceof URLSearchParams) return body.toString();
  if (isApiJsonFields(body)) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(body)) {
      if (v !== undefined && v !== null) params.append(k, String(v));
    }
    return params.toString();
  }
  return body as BodyInit;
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
  options: Pick<ApiRequestOptions, "loginRequest">,
): ApiError {
  const serverError = extractServerError(body);
  const message = mapStatusToUserMessage(status, serverError, options);
  return new ApiError(message, status, body);
}

async function apiRequest<T>(
  path: string,
  options: ResolvedFetchOptions,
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
      body: method === "GET" ? undefined : (body ?? undefined),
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
  options: ApiRequestOptions = {},
): Promise<T> {
  const { token, body, loginRequest, timeoutMs, method = "POST" } = options;
  const headers: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const fetchBody =
    method === "GET" ? undefined : resolveFetchBody(body ?? undefined);

  return apiRequest<T>(path, {
    method,
    loginRequest,
    timeoutMs: timeoutMs ?? DEFAULT_TIMEOUT_MS,
    headers,
    body: fetchBody,
  });
}

export async function apiJson<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { token, json, loginRequest, timeoutMs, method = "POST" } = options;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  return apiRequest<T>(path, {
    method,
    loginRequest,
    timeoutMs: timeoutMs ?? DEFAULT_TIMEOUT_MS,
    headers,
    body: json != null ? JSON.stringify(json) : undefined,
  });
}

export async function apiGet<T>(
  path: string,
  options: Omit<ApiRequestOptions, "method" | "body" | "json"> = {},
): Promise<T> {
  const { token, loginRequest, timeoutMs } = options;
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  return apiRequest<T>(path, {
    method: "GET",
    loginRequest,
    timeoutMs: timeoutMs ?? DEFAULT_TIMEOUT_MS,
    headers,
  });
}

export { getBaseUrl };
