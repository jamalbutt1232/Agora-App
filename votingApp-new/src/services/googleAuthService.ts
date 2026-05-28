import { Platform } from "react-native";

import { appConfig } from "../constants/appConfig";
import { citizenGoogleAuth, type GoogleAuthResult } from "./authService";

let configured = false;

type GoogleSignInModule = typeof import("@react-native-google-signin/google-signin");

function loadGoogleSignInModule(): GoogleSignInModule {
  try {
    // Native module is unavailable in Expo Go or an old dev-client binary.
    // Require lazily so the app can still boot and show a clear button error.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require("@react-native-google-signin/google-signin");
  } catch (err) {
    throw new Error("google_native_module_missing");
  }
}

export function configureGoogleSignIn(): void {
  const webClientId = appConfig.googleWebClientId;
  if (!webClientId) {
    return;
  }
  const { GoogleSignin } = loadGoogleSignInModule();
  GoogleSignin.configure({
    webClientId,
    offlineAccess: false,
  });
  configured = true;
}

/**
 * Native Google sign-in → idToken → backend `/auth/google`.
 * Does not persist the Google idToken.
 */
export async function signInWithGoogle(): Promise<GoogleAuthResult> {
  const webClientId = appConfig.googleWebClientId;
  if (!webClientId) {
    throw new Error("google_not_configured");
  }
  if (!configured) {
    configureGoogleSignIn();
  }

  const { GoogleSignin, isSuccessResponse } = loadGoogleSignInModule();
  if (Platform.OS === "android") {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  }

  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) {
    throw new Error("google_sign_in_cancelled");
  }

  const idToken = response.data.idToken;
  if (!idToken) {
    throw new Error("google_no_id_token");
  }

  return citizenGoogleAuth(idToken);
}

export function mapGoogleSignInError(err: unknown): string {
  if (err instanceof Error) {
    if (err.message === "google_not_configured") {
      return "Google Sign-In is not configured. Set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env";
    }
    if (err.message === "google_sign_in_cancelled") {
      return "Sign-in cancelled";
    }
    if (err.message === "google_no_id_token") {
      return "Google did not return an ID token";
    }
    if (err.message === "google_native_module_missing") {
      return "Google Sign-In native module is missing. Rebuild the Expo dev client with `npm run android` or `npm run ios`; this will not work in Expo Go.";
    }
  }
  if (typeof err === "object" && err !== null && "code" in err) {
    const code = String((err as { code?: unknown }).code);
    if (code.includes("SIGN_IN_CANCELLED")) {
      return "Sign-in cancelled";
    }
    if (code.includes("IN_PROGRESS")) {
      return "Sign-in already in progress";
    }
    if (code.includes("PLAY_SERVICES_NOT_AVAILABLE")) {
      return "Google Play Services not available";
    }
    if (code === "DEVELOPER_ERROR" || code.includes("DEVELOPER_ERROR")) {
      return (
        "Google Sign-In is not configured for this Android build. In Google Cloud Console, " +
        "create an OAuth Android client with package com.anonymous.votingApprn and your debug " +
        "SHA-1 (run: npm run android:google-sha1). Use the Web client ID in .env, not the Android client ID."
      );
    }
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("DEVELOPER_ERROR")) {
    return (
      "Google Sign-In is not configured for this Android build. In Google Cloud Console, " +
      "create an OAuth Android client with package com.anonymous.votingApprn and your debug " +
      "SHA-1 (run: npm run android:google-sha1). Use the Web client ID in .env, not the Android client ID."
    );
  }
  return msg;
}
