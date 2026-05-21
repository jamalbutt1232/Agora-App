import { describe, expect, it, vi } from "vitest";

/**
 * signInWithGoogle uses lazy `require()` for the native module (Expo Go safety).
 * Vitest cannot intercept that require; idToken → backend flow is covered in
 * authService.test.ts (citizenGoogleAuth). Screen flow is covered in LoginScreen.test.tsx.
 */
import { mapGoogleSignInError } from "../services/googleAuthService";

describe("googleAuthService", () => {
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
      "not configured",
    );
  });

  it("mapGoogleSignInError handles DEVELOPER_ERROR code", () => {
    expect(
      mapGoogleSignInError({ code: "DEVELOPER_ERROR", message: "err" }),
    ).toContain("Google Cloud Console");
  });

  it("mapGoogleSignInError handles no id token", () => {
    expect(mapGoogleSignInError(new Error("google_no_id_token"))).toContain(
      "ID token",
    );
  });
});
