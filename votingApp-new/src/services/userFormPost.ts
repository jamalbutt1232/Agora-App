import { apiClient } from "./apiClient";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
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
    if (isRecord(data) && typeof data.error === "string") {
      throw new Error(data.error);
    }
    throw new Error(`Request failed (${status})`);
  }

  if (isRecord(data) && data.error != null) {
    throw new Error(
      typeof data.error === "string" ? data.error : JSON.stringify(data.error),
    );
  }

  return data;
}
