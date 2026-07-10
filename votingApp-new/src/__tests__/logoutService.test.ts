import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  clearCitizenSessionMock,
  clearAllCitizenSessionsMock,
  clearPoliticianRequestCacheMock,
  signOutFromGoogleMock,
  resetPushRegistrationMock,
} = vi.hoisted(() => ({
  clearCitizenSessionMock: vi.fn(async () => undefined),
  clearAllCitizenSessionsMock: vi.fn(async () => undefined),
  clearPoliticianRequestCacheMock: vi.fn(async () => undefined),
  signOutFromGoogleMock: vi.fn(async () => true),
  resetPushRegistrationMock: vi.fn(),
}));

vi.mock("../services/storageService", () => ({
  clearCitizenSession: (...args: unknown[]) => clearCitizenSessionMock(...args),
  clearAllCitizenSessions: (...args: unknown[]) => clearAllCitizenSessionsMock(...args),
}));

vi.mock("../services/politicianRequestStorage", () => ({
  clearPoliticianRequestCache: (...args: unknown[]) =>
    clearPoliticianRequestCacheMock(...args),
}));

vi.mock("../services/googleAuthService", () => ({
  signOutFromGoogle: (...args: unknown[]) => signOutFromGoogleMock(...args),
}));

vi.mock("../hooks/usePushNotifications", () => ({
  resetPushRegistration: (...args: unknown[]) => resetPushRegistrationMock(...args),
}));

import { logoutCitizen } from "../services/logoutService";
import { useAuthStore } from "../store/authStore";

describe("logoutCitizen", () => {
  beforeEach(() => {
    clearCitizenSessionMock.mockReset();
    clearAllCitizenSessionsMock.mockReset();
    clearPoliticianRequestCacheMock.mockReset();
    signOutFromGoogleMock.mockReset();
    resetPushRegistrationMock.mockReset();
    signOutFromGoogleMock.mockResolvedValue(true);
    useAuthStore.setState({
      session: {
        token: "jwt-a",
        cId: "1",
        uName: "Alice",
        prem: "0",
        age: "30",
        email: "a@gmail.com",
        gender: "f",
        userId: "99",
      },
      needsProfileComplete: true,
      hydrated: true,
    });
  });

  it("clears local session and calls GoogleSignin.signOut via signOutFromGoogle", async () => {
    await logoutCitizen();

    expect(clearCitizenSessionMock).toHaveBeenCalled();
    expect(useAuthStore.getState().session).toBeNull();
    expect(useAuthStore.getState().needsProfileComplete).toBe(false);
    expect(signOutFromGoogleMock).toHaveBeenCalled();
    expect(resetPushRegistrationMock).toHaveBeenCalled();
    expect(clearPoliticianRequestCacheMock).toHaveBeenCalledWith("99");
  });

  it("still clears local session when Google signOut fails", async () => {
    signOutFromGoogleMock.mockResolvedValue(false);

    await logoutCitizen();

    expect(clearCitizenSessionMock).toHaveBeenCalled();
    expect(useAuthStore.getState().session).toBeNull();
    expect(useAuthStore.getState().needsProfileComplete).toBe(false);
  });

  it("clears React Query cache when queryClient is provided", async () => {
    const clear = vi.fn();
    await logoutCitizen({ queryClient: { clear } as never });
    expect(clear).toHaveBeenCalled();
  });

  it("uses clearAllCitizenSessions when clearRemembered is true", async () => {
    await logoutCitizen({ clearRemembered: true });
    expect(clearAllCitizenSessionsMock).toHaveBeenCalled();
    expect(clearCitizenSessionMock).not.toHaveBeenCalled();
  });
});
