import { Platform } from "react-native";

import { appConfig } from "../constants/appConfig";
import {
  logGoogleSignInDiagnostics,
  parseGoogleNativeError,
} from "../utils/googleSignInDiagnostics";
import { citizenGoogleAuth, type GoogleAuthResult } from "./authService";

/** Android package from app.json — must match Google Cloud Android OAuth client. */
export const ANDROID_PACKAGE_NAME = "com.agora.appVoting";

let configured = false;
let configurePromise: Promise<void> | null = null;

type GoogleSignInModule = typeof import("@react-native-google-signin/google-signin");

type GoogleSignInLoader = () => GoogleSignInModule;

const defaultGoogleSignInLoader: GoogleSignInLoader = () => {
  try {
    // Native module is unavailable in Expo Go or an old dev-client binary.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require("@react-native-google-signin/google-signin");
  } catch {
    throw new Error("google_native_module_missing");
  }
};

let googleSignInLoader: GoogleSignInLoader = defaultGoogleSignInLoader;

/** @internal Vitest only — resets configure guard between tests. */
export function __resetGoogleSignInForTests(): void {
  configured = false;
  configurePromise = null;
  googleSignInLoader = defaultGoogleSignInLoader;
}

/** @internal Vitest only — inject mock Google Sign-In module (require mocks are unreliable in node). */
export function __setGoogleSignInModuleForTests(mod: GoogleSignInModule | null): void {
  googleSignInLoader = mod
    ? () => mod
    : defaultGoogleSignInLoader;
}

function loadGoogleSignInModule(): GoogleSignInModule {
  return googleSignInLoader();
}

export async function configureGoogleSignIn(): Promise<void> {
  if (configured) return;
  if (configurePromise) {
    await configurePromise;
    return;
  }

  configurePromise = (async () => {
    const webClientId = appConfig.googleWebClientId;
    if (!webClientId) {
      throw new Error("google_not_configured");
    }
    const { GoogleSignin } = loadGoogleSignInModule();
    GoogleSignin.configure({
      webClientId,
      offlineAccess: false,
    });
    configured = true;
    if (__DEV__) {
      logGoogleSignInDiagnostics();
    }
  })();

  try {
    await configurePromise;
  } finally {
    configurePromise = null;
  }
}

/**
 * Native Google sign-in → idToken → backend `/auth/google`.
 * Does not persist the Google idToken.
 * Never uses signInSilently for this explicit login/signup action.
 */
export async function signInWithGoogle(): Promise<GoogleAuthResult> {
  const webClientId = appConfig.googleWebClientId;
  if (!webClientId) {
    throw new Error("google_not_configured");
  }

  await configureGoogleSignIn();

  const { GoogleSignin, isSuccessResponse } = loadGoogleSignInModule();
  if (Platform.OS === "android") {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  }

  // Clear any previous native Google session so the account chooser appears
  // after logout (otherwise Android reuses the last account silently).
  await clearPreviousGoogleSessionForAccountChooser(GoogleSignin);

  let response;
  try {
    response = await GoogleSignin.signIn();
  } catch (err) {
    if (__DEV__) {
      const parsed = parseGoogleNativeError(err);
      console.warn("[GoogleSignIn] native signIn failed", {
        code: parsed.code,
        message: parsed.message,
        isDeveloperError: parsed.isDeveloperError,
      });
    }
    throw err;
  }

  if (!isSuccessResponse(response)) {
    throw new Error("google_sign_in_cancelled");
  }

  const idToken = response.data.idToken;
  if (!idToken) {
    throw new Error("google_no_id_token");
  }

  return citizenGoogleAuth(idToken);
}

/**
 * Clears the native Google Sign-In session (does not revoke app access on Google's side).
 * Safe for logout: never throws; failures are logged in development only.
 */
export async function signOutFromGoogle(): Promise<boolean> {
  try {
    await configureGoogleSignIn();
    const { GoogleSignin } = loadGoogleSignInModule();
    await GoogleSignin.signOut();
    return true;
  } catch (err) {
    if (__DEV__) {
      console.warn("[GoogleSignIn] signOut failed (local session still cleared)", err);
    }
    return false;
  }
}

/**
 * Ensures the next interactive signIn() can show the account picker.
 * Uses signOut only — does not call revokeAccess().
 */
async function clearPreviousGoogleSessionForAccountChooser(
  GoogleSignin: GoogleSignInModule["GoogleSignin"],
): Promise<void> {
  try {
    const hasPrevious =
      typeof GoogleSignin.hasPreviousSignIn === "function"
        ? GoogleSignin.hasPreviousSignIn()
        : true;
    if (!hasPrevious) return;
    await GoogleSignin.signOut();
  } catch (err) {
    if (__DEV__) {
      console.warn("[GoogleSignIn] pre-signIn signOut failed", err);
    }
  }
}

export function developerErrorUserMessage(): string {
  return (
    `Google Sign-In is not configured for this Android build (DEVELOPER_ERROR). ` +
    `In Google Cloud Console, create or update Android OAuth client(s) for package ` +
    `${ANDROID_PACKAGE_NAME} with the correct SHA-1 fingerprints: ` +
    `Play App Signing certificate SHA-1 (required for Play Internal Testing / production installs), ` +
    `upload/EAS key SHA-1 (for builds you upload), and debug SHA-1 (local dev only: npm run android:google-sha1). ` +
    `Use the Web OAuth client ID in EAS env (EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID), not the Android client ID string. ` +
    `Changes in Google Cloud can take a few minutes to apply.`
  );
}

export function mapGoogleSignInError(err: unknown): string {
  if (err instanceof Error) {
    if (err.message === "google_not_configured") {
      return "Google Sign-In is not configured. Set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in EAS build env.";
    }
    if (err.message === "google_sign_in_cancelled") {
      return "Sign-in cancelled";
    }
    if (err.message === "google_no_id_token") {
      return "Google did not return an ID token. Check that the Web OAuth client ID matches your Google Cloud project.";
    }
    if (err.message === "google_native_module_missing") {
      return "Google Sign-In native module is missing. Install a dev client or store build from EAS; this does not work in Expo Go.";
    }
    if (err.message === "invalid idToken" || err.message.includes("invalid idToken")) {
      return "Google sign-in succeeded but the server rejected the token. Ensure backend GOOGLE_WEB_CLIENT_ID matches the mobile Web client ID, then restart the API.";
    }
  }

  const parsed = parseGoogleNativeError(err);
  if (parsed.isCancelled) {
    return "Sign-in cancelled";
  }
  if (parsed.isPlayServices) {
    return "Google Play Services not available. Update Google Play Services on this device.";
  }
  if (parsed.isDeveloperError) {
    return developerErrorUserMessage();
  }

  return parsed.message || "Google Sign-In failed";
}

export { getGoogleSignInDiagnostics, logGoogleSignInDiagnostics, maskOAuthClientId } from "../utils/googleSignInDiagnostics";
