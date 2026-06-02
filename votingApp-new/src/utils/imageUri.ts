const DEFAULT_S3_PUBLIC_BASE =
  "https://voterapp-pictures.s3.us-east-2.amazonaws.com";

function configuredPublicBases(): string[] {
  const bases: string[] = [];
  const r2 = process.env.EXPO_PUBLIC_R2_PUBLIC_URL?.trim().replace(/\/$/, "");
  if (r2) bases.push(r2);
  const s3 =
    process.env.EXPO_PUBLIC_S3_PUBLIC_BASE_URL?.trim().replace(/\/$/, "") ??
    DEFAULT_S3_PUBLIC_BASE;
  if (s3) bases.push(s3);
  return bases;
}

/** True when `uri` is suitable for React Native `Image` `source={{ uri }}`. */
export function isRemoteImageUri(uri: string | null | undefined): boolean {
  const s = (uri ?? "").trim();
  if (!s || s === "null" || s === "undefined") return false;
  if (s.startsWith("data:image/")) return true;
  return /^https?:\/\//i.test(s);
}

/** Resolve `publicFigure.picture` from API (full URL, S3 key, or empty). */
export function publicFigurePictureUri(
  picture: string | null | undefined,
): string | null {
  const s = (picture ?? "").trim();
  if (!s || s === "null" || s === "undefined") return null;
  if (/^https?:\/\//i.test(s) || s.startsWith("data:image/")) return s;
  for (const base of configuredPublicBases()) {
    if (/^PF-\d+\.\w+$/i.test(s)) return `${base}/${s}`;
  }
  return null;
}

/** Strip `data:image/...;base64,` prefix for API payloads. */
export function normalizeBase64Payload(raw: string | null | undefined): string | null {
  const s = (raw ?? "").trim();
  if (!s) return null;
  const comma = s.indexOf(",");
  if (s.startsWith("data:") && comma >= 0) return s.slice(comma + 1);
  return s;
}
