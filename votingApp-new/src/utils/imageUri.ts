/** True when `uri` is suitable for React Native `Image` `source={{ uri }}`. */
export function isRemoteImageUri(uri: string | null | undefined): boolean {
  const s = (uri ?? "").trim();
  if (!s || s === "null" || s === "undefined") return false;
  return /^https?:\/\//i.test(s);
}

/** Strip `data:image/...;base64,` prefix for API payloads. */
export function normalizeBase64Payload(raw: string | null | undefined): string | null {
  const s = (raw ?? "").trim();
  if (!s) return null;
  const comma = s.indexOf(",");
  if (s.startsWith("data:") && comma >= 0) return s.slice(comma + 1);
  return s;
}
