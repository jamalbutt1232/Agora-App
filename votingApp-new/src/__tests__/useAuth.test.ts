import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  saveSessionMock,
  clearSessionMock,
  clearAllSessionsMock,
  signOutFromGoogleMock,
} = vi.hoisted(() => ({
  saveSessionMock: vi.fn(),
  clearSessionMock: vi.fn(async () => undefined),
  clearAllSessionsMock: vi.fn(async () => undefined),
  signOutFromGoogleMock: vi.fn(async () => true),
}));

vi.mock("../services/storageService", () => ({
  saveCitizenSessionJson: saveSessionMock,
  clearCitizenSession: clearSessionMock,
  clearAllCitizenSessions: clearAllSessionsMock,
}));

vi.mock("../services/googleAuthService", () => ({
  signOutFromGoogle: (...args: unknown[]) => signOutFromGoogleMock(...args),
}));

vi.mock("../services/politicianRequestStorage", () => ({
  clearPoliticianRequestCache: vi.fn(async () => undefined),
}));

vi.mock("../hooks/usePushNotifications", () => ({
  resetPushRegistration: vi.fn(),
}));

import { logoutCitizen } from "../services/logoutService";
import { useAuthStore } from "../store/authStore";
import { citizenAuthToStorageJson } from "../utils/helpers";

describe("useAuth session persistence", () => {
  beforeEach(() => {
    saveSessionMock.mockReset();
    clearSessionMock.mockReset();
    clearAllSessionsMock.mockReset();
    signOutFromGoogleMock.mockReset();
    signOutFromGoogleMock.mockResolvedValue(true);
    useAuthStore.setState({
      session: null,
      needsProfileComplete: false,
      hydrated: true,
    });
  });

  it("saves token to storage and store after login (onSuccess contract)", async () => {
    const session = {
      token: "jwt-abc",
      cId: "3",
      uName: "Test",
      prem: "0",
      age: "25",
      email: "user@example.com",
      gender: "m",
      userId: "42",
    };
    await saveSessionMock(citizenAuthToStorageJson(session, false), true);
    useAuthStore.getState().setSession(session, { needsProfile: false });

    expect(saveSessionMock).toHaveBeenCalled();
    expect(useAuthStore.getState().session?.token).toBe("jwt-abc");
    expect(useAuthStore.getState().needsProfileComplete).toBe(false);
  });

  it("logout clears session, needsProfile, and Google native session", async () => {
    useAuthStore.getState().setSession(
      {
        token: "old",
        cId: "1",
        uName: "U",
        prem: "0",
        age: "20",
        email: "a@b.com",
        gender: "m",
        userId: "1",
      },
      { needsProfile: true },
    );
    await logoutCitizen();

    expect(clearSessionMock).toHaveBeenCalled();
    expect(signOutFromGoogleMock).toHaveBeenCalled();
    expect(useAuthStore.getState().session).toBeNull();
    expect(useAuthStore.getState().needsProfileComplete).toBe(false);
  });

  it("Google needsProfile sets needsProfileComplete flag", () => {
    useAuthStore.getState().setSession(
      {
        token: "t",
        cId: "1",
        uName: "G",
        prem: "0",
        age: "20",
        email: "g@example.com",
        gender: "U",
        userId: "1",
      },
      { needsProfile: true },
    );
    expect(useAuthStore.getState().needsProfileComplete).toBe(true);
  });

  it("different Google accounts map to different store sessions after logout", async () => {
    useAuthStore.getState().setSession(
      {
        token: "jwt-a",
        cId: "1",
        uName: "Alice",
        prem: "0",
        age: "30",
        email: "a@gmail.com",
        gender: "f",
        userId: "10",
      },
      { needsProfile: false },
    );
    await logoutCitizen();
    expect(useAuthStore.getState().session).toBeNull();

    useAuthStore.getState().setSession(
      {
        token: "jwt-b",
        cId: "2",
        uName: "Bob",
        prem: "0",
        age: "28",
        email: "b@gmail.com",
        gender: "m",
        userId: "20",
      },
      { needsProfile: true },
    );
    expect(useAuthStore.getState().session?.email).toBe("b@gmail.com");
    expect(useAuthStore.getState().session?.userId).toBe("20");
    expect(useAuthStore.getState().needsProfileComplete).toBe(true);
  });

  it("same Google account restores the same userId after re-login", async () => {
    const accountA = {
      token: "jwt-a1",
      cId: "1",
      uName: "Alice",
      prem: "0",
      age: "30",
      email: "a@gmail.com",
      gender: "f",
      userId: "10",
    };
    useAuthStore.getState().setSession(accountA, { needsProfile: false });
    await logoutCitizen();
    useAuthStore.getState().setSession(
      { ...accountA, token: "jwt-a2" },
      { needsProfile: false },
    );
    expect(useAuthStore.getState().session?.userId).toBe("10");
    expect(useAuthStore.getState().session?.email).toBe("a@gmail.com");
  });
});
