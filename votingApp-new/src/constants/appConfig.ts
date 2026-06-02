import Constants from "expo-constants";
import { Platform } from "react-native";

type Extra = { apiBaseUrl?: string };

function readExtra(): Extra {
  return (Constants.expoConfig?.extra as Extra | undefined) ?? {};
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, "");
}

/**
 * Where the API base URL comes from (first match wins):
 *
 * 1. **`EXPO_PUBLIC_API_BASE_URL` in `.env`** — this is what you should edit day to day. Expo
 *    inlines `EXPO_PUBLIC_*` variables at **bundle time** into `process.env`; they are not read
 *    from the `.env` file at runtime by this module.
 * 2. **`expo.extra.apiBaseUrl` in `app.json`** — optional override (e.g. CI).
 * 3. **Fallback string below** — only used if (1) and (2) are missing (e.g. new clone before
 *    copying `.env`). It is not a second “real” URL competing with `.env`; `.env` always wins
 *    when set. For store / EAS Release builds, set `EXPO_PUBLIC_API_BASE_URL` in EAS env/secrets.
 */
const FALLBACK_WHEN_ENV_MISSING = "http://127.0.0.1:5000";

/**
 * On the **Android emulator only** (`Constants.isDevice === false`):
 *
 * - `127.0.0.1` / `localhost` → `10.0.2.2` (classic host loopback alias).
 * - **Private LAN IPv4** (e.g. `192.168.x.x`, `172.16–31.x.x`) → `10.0.2.2` as well, because many
 *   emulators **cannot route** to the host’s real Wi‑Fi IP even though it is “the same PC”; traffic
 *   to `10.0.2.2` reaches the host’s listening ports (bind `0.0.0.0`).
 *
 * On a **physical Android phone**, never rewrite — keep your real LAN IP in `.env`.
 *
 * If the API runs on **another** machine on LAN, set `EXPO_PUBLIC_API_DISABLE_ANDROID_EMULATOR_LAN_REWRITE=1`
 * in `.env` to skip this (advanced).
 */
function resolveLocalhostForAndroidEmulator(baseUrl: string): string {
  if (Platform.OS !== "android" || Constants.isDevice !== false) {
    return baseUrl;
  }
  const disableLanRewrite =
    process.env.EXPO_PUBLIC_API_DISABLE_ANDROID_EMULATOR_LAN_REWRITE === "1";
  try {
    const u = new URL(baseUrl);
    if (u.hostname === "127.0.0.1" || u.hostname === "localhost") {
      u.hostname = "10.0.2.2";
      return stripTrailingSlash(u.toString());
    }
    if (
      !disableLanRewrite &&
      shouldRewriteAndroidEmulatorPrivateLanToHostLoopback(u.hostname)
    ) {
      u.hostname = "10.0.2.2";
      return stripTrailingSlash(u.toString());
    }
  } catch {
    /* keep original */
  }
  return baseUrl;
}

/** True for common RFC1918 hostnames that usually mean “this dev machine” from an emulator. */
function shouldRewriteAndroidEmulatorPrivateLanToHostLoopback(hostname: string): boolean {
  if (hostname === "10.0.2.2") return false;
  const parts = hostname.split(".").map((p) => parseInt(p, 10));
  if (
    parts.length !== 4 ||
    parts.some((n) => !Number.isFinite(n) || n < 0 || n > 255)
  ) {
    return false;
  }
  const [a, b] = parts;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

/** Real phones (Android & iOS): 127.0.0.1 is the device, not your dev machine. */
function warnIfPhysicalDeviceUsesLoopback(baseUrl: string) {
  if (!__DEV__ || Constants.isDevice !== true) return;
  try {
    const u = new URL(baseUrl);
    if (u.hostname === "127.0.0.1" || u.hostname === "localhost") {
      console.warn(
        "[appConfig] Physical device: EXPO_PUBLIC_API_BASE_URL must be your computer's LAN IP " +
          "(same value for Android and iOS), e.g. http://192.168.1.10:5000 — not 127.0.0.1. " +
          "Run the API bound to 0.0.0.0 (or your LAN interface).",
      );
    }
  } catch {
    /* ignore */
  }
}

/**
 * Expo web in the browser on the dev machine: LAN IPs (e.g. 192.168.x.x) often time out
 * when the API only accepts loopback. Same .env value is kept for physical phones.
 */
function resolveLocalhostForWebDev(baseUrl: string): string {
  if (Platform.OS !== "web") {
    return baseUrl;
  }
  try {
    const u = new URL(baseUrl);
    if (u.hostname === "127.0.0.1" || u.hostname === "localhost") {
      return baseUrl;
    }
    if (shouldRewriteAndroidEmulatorPrivateLanToHostLoopback(u.hostname)) {
      u.hostname = "127.0.0.1";
      return stripTrailingSlash(u.toString());
    }
  } catch {
    /* keep original */
  }
  return baseUrl;
}

const rawBaseUrl =
  process.env.EXPO_PUBLIC_API_BASE_URL ??
  readExtra().apiBaseUrl ??
  FALLBACK_WHEN_ENV_MISSING;

const resolvedApiBaseUrl = resolveLocalhostForWebDev(
  resolveLocalhostForAndroidEmulator(stripTrailingSlash(String(rawBaseUrl))),
);

warnIfPhysicalDeviceUsesLoopback(resolvedApiBaseUrl);

/**
 * Resolved API base URL (no trailing slash). Prefer setting **`EXPO_PUBLIC_API_BASE_URL` in `.env`**.
 *
 * **Physical Android & iPhone:** use your PC’s LAN IP in `.env` (e.g. `http://192.168.100.141:5000`).
 * **Android emulator:** that LAN IP is rewritten to `http://10.0.2.2:5000` so the host is reachable.
 * iOS Simulator: `127.0.0.1` often works on the Mac.
 */
/** Google OAuth Web client ID (same as backend GOOGLE_WEB_CLIENT_ID). Set in `.env`. */
const googleWebClientId =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ?? "";

export const appConfig = {
  apiBaseUrl: resolvedApiBaseUrl,
  googleWebClientId,
  r2PublicUrl: process.env.EXPO_PUBLIC_R2_PUBLIC_URL?.trim().replace(/\/$/, "") ?? "",
} as const;
