import { describe, expect, it } from "vitest";
import {
  citizenAuthToStorageJson,
  parseCitizenSessionJson,
  parsePersistedCitizenAuth,
} from "../utils/helpers";

const sampleSession = {
  token: "jwt-here",
  cId: "10",
  uName: "Test",
  prem: "0",
  age: "25",
  email: "user@example.com",
  gender: "m",
  userId: "99",
  picture: null as string | null,
};

describe("helpers session JSON", () => {
  it("parseCitizenSessionJson round-trip", () => {
    const raw = citizenAuthToStorageJson(sampleSession, false);
    const session = parseCitizenSessionJson(raw);
    expect(session).toEqual(sampleSession);
  });

  it("parsePersistedCitizenAuth reads legacy keys", () => {
    const raw = JSON.stringify({
      token: "t",
      cityID: 5,
      userID: 7,
      uName: "U",
      needsProfileComplete: true,
    });
    const out = parsePersistedCitizenAuth(raw);
    expect(out?.session.cId).toBe("5");
    expect(out?.session.userId).toBe("7");
    expect(out?.needsProfileComplete).toBe(true);
  });

  it("parseCitizenSessionJson returns null for invalid JSON", () => {
    expect(parseCitizenSessionJson("not-json")).toBeNull();
    expect(parseCitizenSessionJson("{}")).toBeNull();
  });
});
