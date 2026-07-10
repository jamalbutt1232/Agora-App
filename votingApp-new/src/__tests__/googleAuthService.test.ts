import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../constants/appConfig", () => ({
  appConfig: {
    apiBaseUrl: "https://api.example.com",
    googleWebClientId: "620068965990-testclient.apps.googleusercontent.com",
    r2PublicUrl: "",
  },
}));

const mockConfigure = vi.fn();
const mockHasPlayServices = vi.fn().mockResolvedValue(true);
const mockSignIn = vi.fn();
const mockSignOut = vi.fn().mockResolvedValue(undefined);
const mockHasPreviousSignIn = vi.fn(() => false);
const mockSignInSilently = vi.fn();

const mockGoogleModule = {
  GoogleSignin: {
    configure: (...args: unknown[]) => mockConfigure(...args),
    hasPlayServices: (...args: unknown[]) => mockHasPlayServices(...args),
    signIn: (...args: unknown[]) => mockSignIn(...args),
    signOut: (...args: unknown[]) => mockSignOut(...args),
    hasPreviousSignIn: (...args: unknown[]) => mockHasPreviousSignIn(...args),
    signInSilently: (...args: unknown[]) => mockSignInSilently(...args),
  },
  isSuccessResponse: (r: { data?: { idToken?: string } }) => Boolean(r?.data?.idToken),
};

vi.mock("../services/authService", () => ({
  citizenGoogleAuth: vi.fn().mockResolvedValue({
    session: {
      token: "jwt",
      cId: "1",
      uName: "Test",
      prem: "0",
      age: "25",
      email: "user@example.com",
      gender: "m",
      userId: "1",
    },
    needsProfile: false,
  }),
}));

import { appConfig } from "../constants/appConfig";
import { citizenGoogleAuth } from "../services/authService";
import {
  developerErrorUserMessage,
  mapGoogleSignInError,
  ANDROID_PACKAGE_NAME,
  __resetGoogleSignInForTests,
  __setGoogleSignInModuleForTests,
  signInWithGoogle,
  signOutFromGoogle,
} from "../services/googleAuthService";
import {
  getGoogleSignInDiagnostics,
  maskOAuthClientId,
  parseGoogleNativeError,
} from "../utils/googleSignInDiagnostics";

describe("googleAuthService", () => {
  beforeEach(() => {
    __resetGoogleSignInForTests();
    __setGoogleSignInModuleForTests(mockGoogleModule as never);
    mockConfigure.mockClear();
    mockSignIn.mockReset();
    mockSignOut.mockReset();
    mockSignOut.mockResolvedValue(undefined);
    mockHasPreviousSignIn.mockReset();
    mockHasPreviousSignIn.mockReturnValue(false);
    mockSignInSilently.mockReset();
    mockHasPlayServices.mockClear();
    vi.mocked(citizenGoogleAuth).mockClear();
  });

  it("mapGoogleSignInError handles cancel safely", () => {
    expect(mapGoogleSignInError(new Error("google_sign_in_cancelled"))).toBe(
      "Sign-in cancelled",
    );
  });

  it("mapGoogleSignInError handles missing native module", () => {
    expect(mapGoogleSignInError(new Error("google_native_module_missing"))).toContain(
      "native module",
    );
  });

  it("mapGoogleSignInError handles not configured", () => {
    expect(mapGoogleSignInError(new Error("google_not_configured"))).toContain(
      "EAS build env",
    );
  });

  it("mapGoogleSignInError handles DEVELOPER_ERROR code 10", () => {
    expect(mapGoogleSignInError({ code: "10", message: "DEVELOPER_ERROR" })).toContain(
      "Play App Signing",
    );
  });

  it("mapGoogleSignInError handles DEVELOPER_ERROR string code", () => {
    expect(
      mapGoogleSignInError({ code: "DEVELOPER_ERROR", message: "err" }),
    ).toContain(ANDROID_PACKAGE_NAME);
  });

  it("mapGoogleSignInError handles Play Services unavailable", () => {
    expect(
      mapGoogleSignInError({ code: "PLAY_SERVICES_NOT_AVAILABLE", message: "x" }),
    ).toContain("Play Services");
  });

  it("mapGoogleSignInError handles no id token", () => {
    expect(mapGoogleSignInError(new Error("google_no_id_token"))).toContain(
      "ID token",
    );
  });

  it("developerErrorUserMessage references Play App Signing", () => {
    expect(developerErrorUserMessage()).toContain("Play App Signing");
    expect(developerErrorUserMessage()).toContain(ANDROID_PACKAGE_NAME);
  });

  it("maskOAuthClientId masks middle of client id", () => {
    expect(maskOAuthClientId("620068965990-abc.apps.googleusercontent.com")).toBe(
      "62006896****.com",
    );
  });

  it("parseGoogleNativeError detects numeric code 10", () => {
    const parsed = parseGoogleNativeError({ code: "10", message: "x" });
    expect(parsed.isDeveloperError).toBe(true);
  });

  it("getGoogleSignInDiagnostics includes masked web client id", () => {
    const d = getGoogleSignInDiagnostics();
    expect(d.webClientIdMasked).toBe(maskOAuthClientId(appConfig.googleWebClientId));
  });

  it("signOutFromGoogle calls GoogleSignin.signOut", async () => {
    const ok = await signOutFromGoogle();
    expect(mockSignOut).toHaveBeenCalled();
    expect(ok).toBe(true);
  });

  it("signOutFromGoogle returns false without throwing when signOut fails", async () => {
    mockSignOut.mockRejectedValueOnce(new Error("native fail"));
    const ok = await signOutFromGoogle();
    expect(ok).toBe(false);
  });

  it("explicit signInWithGoogle does not call signInSilently", async () => {
    mockSignIn.mockResolvedValueOnce({ data: { idToken: "id-token-b" } });
    await signInWithGoogle();
    expect(mockSignInSilently).not.toHaveBeenCalled();
    expect(mockSignIn).toHaveBeenCalled();
    expect(citizenGoogleAuth).toHaveBeenCalledWith("id-token-b");
  });

  it("clears previous Google session before interactive signIn when hasPreviousSignIn", async () => {
    mockHasPreviousSignIn.mockReturnValue(true);
    mockSignIn.mockResolvedValueOnce({ data: { idToken: "id-token-new" } });
    await signInWithGoogle();
    expect(mockSignOut).toHaveBeenCalled();
    expect(mockSignIn).toHaveBeenCalled();
    expect(citizenGoogleAuth).toHaveBeenCalledWith("id-token-new");
  });

  it("second Google login sends a new ID token to the backend", async () => {
    mockSignIn
      .mockResolvedValueOnce({ data: { idToken: "token-account-a" } })
      .mockResolvedValueOnce({ data: { idToken: "token-account-b" } });

    await signInWithGoogle();
    await signInWithGoogle();

    expect(citizenGoogleAuth).toHaveBeenNthCalledWith(1, "token-account-a");
    expect(citizenGoogleAuth).toHaveBeenNthCalledWith(2, "token-account-b");
  });
});
