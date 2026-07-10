import Constants from "expo-constants";
import { Platform } from "react-native";

import { appConfig } from "../constants/appConfig";

/** Mask OAuth client IDs for safe logs: `62006896****ukhn`. */
export function maskOAuthClientId(value: string | undefined | null): string {
  const v = (value ?? "").trim();
  if (!v) return "(missing)";
  if (v.length <= 12) return "****";
  return `${v.slice(0, 8)}****${v.slice(-4)}`;
}

export type GoogleSignInDiagnostics = {
  platform: string;
  androidPackage: string | null;
  webClientIdMasked: string;
  appOwnership: string | null;
  executionEnvironment: string | null;
  isDevice: boolean | null;
  appVersion: string | null;
  nativeAppVersion: string | null;
  buildTypeHint: string;
};

export function getGoogleSignInDiagnostics(): GoogleSignInDiagnostics {
  const androidPackage =
    Constants.expoConfig?.android?.package ??
    (Constants.manifest2 as { extra?: { expoClient?: { android?: { package?: string } } } })
      ?.extra?.expoClient?.android?.package ??
    null;

  const ownership = Constants.appOwnership ?? null;
  let buildTypeHint = "unknown";
  if (ownership === "expo") {
    buildTypeHint = "expo-go-unsupported";
  } else if (ownership === "guest") {
    buildTypeHint = "dev-client-or-standalone";
  } else if (ownership === "standalone") {
    buildTypeHint = "store-or-internal-testing-build";
  }

  return {
    platform: Platform.OS,
    androidPackage,
    webClientIdMasked: maskOAuthClientId(appConfig.googleWebClientId),
    appOwnership: ownership,
    executionEnvironment: Constants.executionEnvironment ?? null,
    isDevice: Constants.isDevice ?? null,
    appVersion: Constants.expoConfig?.version ?? null,
    nativeAppVersion: Constants.nativeAppVersion ?? null,
    buildTypeHint,
  };
}

/** Development-only: prints non-secret Google Sign-In config for QA. */
export function logGoogleSignInDiagnostics(): void {
  if (!__DEV__) return;
  const d = getGoogleSignInDiagnostics();
  console.info("[GoogleSignIn diagnostics]", JSON.stringify(d));
}

export type ParsedGoogleNativeError = {
  code: string | null;
  message: string;
  isDeveloperError: boolean;
  isPlayServices: boolean;
  isCancelled: boolean;
};

export function parseGoogleNativeError(err: unknown): ParsedGoogleNativeError {
  let code: string | null = null;
  let message = err instanceof Error ? err.message : String(err);

  if (typeof err === "object" && err !== null) {
    if ("code" in err && err.code != null) {
      code = String(err.code);
    }
    if ("message" in err && typeof (err as { message?: unknown }).message === "string") {
      message = (err as { message: string }).message;
    }
  }

  const codeUpper = (code ?? "").toUpperCase();
  const msgUpper = message.toUpperCase();
  const isDeveloperError =
    code === "10" ||
    codeUpper.includes("DEVELOPER_ERROR") ||
    msgUpper.includes("DEVELOPER_ERROR");
  const isPlayServices = codeUpper.includes("PLAY_SERVICES_NOT_AVAILABLE");
  const isCancelled =
    codeUpper.includes("SIGN_IN_CANCELLED") || message === "google_sign_in_cancelled";

  return { code, message, isDeveloperError, isPlayServices, isCancelled };
}
