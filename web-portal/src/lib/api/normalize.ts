/**
 * Defensive parsing for Flask API responses.
 * Prevents runtime crashes when the backend returns null, an object wrapper, or a partial row.
 */

const ARRAY_KEYS = ["items", "results", "data", "applications", "rows"] as const;

/** Coerce unknown API payload to a plain array (never undefined). */
export function asArray<T>(data: unknown): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }
  if (data != null && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    for (const key of ARRAY_KEYS) {
      const nested = obj[key];
      if (Array.isArray(nested)) {
        return nested as T[];
      }
    }
  }
  return [];
}

/** Strict array guard for React state and UI iteration (no object unwrapping). */
export function toArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

/** Never throws when `value` is null, undefined, or a non-array. */
export function safeFilter<T>(
  value: unknown,
  predicate: (item: T, index: number, array: T[]) => boolean,
): T[] {
  return toArray<T>(value).filter(predicate);
}

export function safeMap<T, U>(
  value: unknown,
  mapper: (item: T, index: number, array: T[]) => U,
): U[] {
  return toArray<T>(value).map(mapper);
}

export function safeJoin(value: unknown, separator = ", "): string {
  return toArray<unknown>(value).join(separator);
}

export function asNumberArray(value: unknown): number[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((v) => v != null && v !== "")
    .map((v) => Number(v))
    .filter((n) => Number.isFinite(n));
}

export function asString(value: unknown, fallback = ""): string {
  if (value == null) {
    return fallback;
  }
  return String(value);
}

export function asBool(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") {
    return value;
  }
  if (value === 1 || value === "1" || value === "true") {
    return true;
  }
  if (value === 0 || value === "0" || value === "false") {
    return false;
  }
  return fallback;
}
