import { apiClient } from "./apiClient";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function apiErrorMessage(data: Record<string, unknown>, status: number): string {
  const err =
    typeof data.error === "string" ? data.error : `Request failed (${status})`;
  const ex = typeof data.exception === "string" ? data.exception.trim() : "";
  if (ex && !err.includes(ex)) {
    return `${err}: ${ex}`;
  }
  return err;
}

/**
 * `POST` with `application/x-www-form-urlencoded` body (matches Flask `request.form`).
 * Throws on non-2xx or JSON `{ error: ... }`.
 */
export async function postUserForm(path: string, fields: Record<string, string>) {
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(fields)) {
    body.set(k, v);
  }
  const { data, status } = await apiClient.post<unknown>(
    path,
    body.toString(),
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      validateStatus: () => true,
    },
  );

  if (status < 200 || status >= 300) {
    if (isRecord(data)) {
      throw new Error(apiErrorMessage(data, status));
    }
    throw new Error(`Request failed (${status})`);
  }

  if (isRecord(data) && data.error != null) {
    throw new Error(apiErrorMessage(data, status));
  }

  return data;
}
