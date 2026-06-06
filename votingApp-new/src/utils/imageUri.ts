import { appConfig } from "../constants/appConfig";

const DEFAULT_S3_PUBLIC_BASE =
  "https://voterapp-pictures.s3.us-east-2.amazonaws.com";

const PROFILE_OBJECT_KEY_RE =
  /(profiles\/[a-f0-9-]+\.(?:jpg|jpeg|png|webp))/i;

const PUBLIC_FIGURE_OBJECT_KEY_RE =
  /(PF-\d+\.(?:jpg|jpeg|png|webp))/i;

const MEDIA_OBJECT_KEY_RE =
  /((?:profiles|politicians)\/[a-z0-9-]+\.(?:jpg|jpeg|png|webp))/i;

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

function isBlankPictureValue(value: string | null | undefined): boolean {
  const s = (value ?? "").trim();
  return !s || s === "null" || s === "undefined";
}

/** True when `uri` is suitable for React Native `Image` `source={{ uri }}`. */
export function isRemoteImageUri(uri: string | null | undefined): boolean {
  const s = (uri ?? "").trim();
  if (isBlankPictureValue(s)) return false;
  if (s.startsWith("data:image/")) return true;
  return /^https?:\/\//i.test(s);
}

/** True for remote, data-URI, or local picker URIs (`file://`, `content://`). */
export function isDisplayableImageUri(uri: string | null | undefined): boolean {
  const s = (uri ?? "").trim();
  if (isBlankPictureValue(s)) return false;
  if (s.startsWith("data:image/")) return true;
  if (/^https?:\/\//i.test(s)) return true;
  return s.startsWith("file://") || s.startsWith("content://");
}

/** Extract displayable R2 object key from public-figure picture values. */
export function publicFigureObjectKeyFromPictureUrl(
  picture: string | null | undefined,
): string | null {
  const s = (picture ?? "").trim();
  if (isBlankPictureValue(s)) return null;
  if (/^PF-\d+\.\w+$/i.test(s)) return s;
  const pfMatch = s.match(PUBLIC_FIGURE_OBJECT_KEY_RE);
  if (pfMatch) return pfMatch[1]!;
  const mediaMatch = s.match(MEDIA_OBJECT_KEY_RE);
  return mediaMatch ? mediaMatch[1]! : null;
}

/**
 * Resolve `publicFigure.picture` for display (API proxy, full URL, S3/R2 key, or empty).
 * Prefer `/media/object/…` when the API base is configured so private buckets still load.
 */
export function publicFigurePictureUri(
  picture: string | null | undefined,
): string | null {
  const s = (picture ?? "").trim();
  if (isBlankPictureValue(s)) return null;
  if (s.startsWith("data:image/")) return s;

  const apiBase = appConfig.apiBaseUrl.replace(/\/$/, "");
  const objectKey = publicFigureObjectKeyFromPictureUrl(s);

  if (objectKey && apiBase) {
    return `${apiBase}/media/object/${objectKey}`;
  }

  if (apiBase && s.startsWith(`${apiBase}/media/object/`)) {
    return s;
  }

  for (const base of configuredPublicBases()) {
    if (s.startsWith(`${base}/`)) {
      const key = s.slice(base.length + 1);
      const resolvedKey = publicFigureObjectKeyFromPictureUrl(key) ?? key;
      if (resolvedKey && apiBase) {
        return `${apiBase}/media/object/${resolvedKey}`;
      }
      return s;
    }
  }

  if (/^https?:\/\//i.test(s)) {
    const embeddedKey = publicFigureObjectKeyFromPictureUrl(s);
    if (embeddedKey && apiBase) {
      return `${apiBase}/media/object/${embeddedKey}`;
    }
    return s;
  }

  for (const base of configuredPublicBases()) {
    if (/^PF-\d+\.\w+$/i.test(s)) return `${base}/${s}`;
  }

  return null;
}

/** Initials for avatar fallback — first+last initial, or first letter for single names. */
export function initialsFromDisplayName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return (parts[0]![0] ?? "?").toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

/** Extract `profiles/<uuid>.<ext>` from any stored picture URL. */
export function profileObjectKeyFromPictureUrl(
  picture: string | null | undefined,
): string | null {
  const s = (picture ?? "").trim();
  if (!s) return null;
  const match = s.match(PROFILE_OBJECT_KEY_RE);
  return match ? match[1] : null;
}

/** Resolve citizen profile `picture` for display (API proxy or legacy R2/S3 URL). */
export function citizenProfilePictureUri(
  picture: string | null | undefined,
): string | null {
  const s = (picture ?? "").trim();
  if (isBlankPictureValue(s)) return null;
  if (s.startsWith("data:image/")) return s;

  const apiBase = appConfig.apiBaseUrl.replace(/\/$/, "");
  const objectKey = profileObjectKeyFromPictureUrl(s);
  if (objectKey && apiBase) {
    return `${apiBase}/media/object/${objectKey}`;
  }

  if (apiBase && s.startsWith(`${apiBase}/media/object/`)) {
    return s;
  }

  for (const base of configuredPublicBases()) {
    if (s.startsWith(`${base}/`)) {
      const key = s.slice(base.length + 1);
      if (key && apiBase) {
        return `${apiBase}/media/object/${key}`;
      }
      return s;
    }
  }

  if (/^https?:\/\//i.test(s)) return s;
  return null;
}

export function normalizeBase64Payload(raw: string | null | undefined): string | null {
  const s = (raw ?? "").trim();
  if (!s) return null;
  const comma = s.indexOf(",");
  if (s.startsWith("data:") && comma >= 0) return s.slice(comma + 1);
  return s;
}
