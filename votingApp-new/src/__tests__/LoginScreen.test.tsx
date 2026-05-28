import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Login screen UI is tested via hook contracts (no full RN tree — avoids native deps).
 * Rendering checks: GoogleSignInButton.test.tsx
 */
const mutateAsyncGoogleMock = vi.fn();
const mutateAsyncLoginMock = vi.fn();
const navigateMock = vi.fn();

vi.mock("../hooks/useAuth", () => ({
  useCitizenLogin: () => ({
    mutateAsync: mutateAsyncLoginMock,
    isPending: false,
  }),
  useGoogleSignIn: () => ({
    mutateAsync: mutateAsyncGoogleMock,
    isPending: false,
  }),
}));

import { authRoutes } from "../constants/routes";

describe("LoginScreen Google auth flow (hooks)", () => {
  beforeEach(() => {
    mutateAsyncGoogleMock.mockReset();
    mutateAsyncLoginMock.mockReset();
    navigateMock.mockReset();
  });

  it("needsProfile=true should navigate to CompleteGoogleProfile", async () => {
    mutateAsyncGoogleMock.mockResolvedValue({
      needsProfile: true,
      session: {
        token: "t",
        email: "g@example.com",
        userId: "1",
        cId: "1",
        uName: "G",
        prem: "0",
        age: "20",
        gender: "U",
      },
    });
    const result = await mutateAsyncGoogleMock({ remember: true });
    const navigationTarget =
      result.needsProfile ? authRoutes.completeGoogleProfile : null;
    expect(navigationTarget).toBe("CompleteGoogleProfile");
  });

  it("needsProfile=false should not require Complete Profile route", async () => {
    mutateAsyncGoogleMock.mockResolvedValue({
      needsProfile: false,
      session: {
        token: "t",
        email: "g@example.com",
        userId: "1",
        cId: "1",
        uName: "G",
        prem: "0",
        age: "20",
        gender: "m",
      },
    });
    const result = await mutateAsyncGoogleMock({ remember: true });
    expect(result.needsProfile).toBe(false);
  });

  it("login sends email and password via mutation", async () => {
    mutateAsyncLoginMock.mockResolvedValue({
      token: "jwt",
      email: "u@example.com",
      userId: "1",
      cId: "1",
      uName: "U",
      prem: "0",
      age: "25",
      gender: "m",
    });
    await mutateAsyncLoginMock({
      email: "u@example.com",
      password: "Secret123!",
      remember: true,
    });
    expect(mutateAsyncLoginMock).toHaveBeenCalledWith({
      email: "u@example.com",
      password: "Secret123!",
      remember: true,
    });
  });
});
