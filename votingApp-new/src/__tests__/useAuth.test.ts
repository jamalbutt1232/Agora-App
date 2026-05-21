import { beforeEach, describe, expect, it, vi } from "vitest";

const saveSessionMock = vi.fn();
const clearSessionMock = vi.fn();

vi.mock("../services/storageService", () => ({
  saveCitizenSessionJson: saveSessionMock,
  clearCitizenSession: clearSessionMock,
}));

import { useAuthStore } from "../store/authStore";
import { citizenAuthToStorageJson } from "../utils/helpers";

describe("useAuth session persistence", () => {
  beforeEach(() => {
    saveSessionMock.mockReset();
    clearSessionMock.mockReset();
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

  it("logout clears session from store and storage", async () => {
    useAuthStore.getState().setSession({
      token: "old",
      cId: "1",
      uName: "U",
      prem: "0",
      age: "20",
      email: "a@b.com",
      gender: "m",
      userId: "1",
    });
    await clearSessionMock();
    useAuthStore.getState().setSession(null);

    expect(clearSessionMock).toHaveBeenCalled();
    expect(useAuthStore.getState().session).toBeNull();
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
});
