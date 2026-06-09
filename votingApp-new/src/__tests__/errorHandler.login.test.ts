import { describe, expect, it } from "vitest";

import { LOGIN_FAILED_MESSAGE } from "../constants/authMessages";

describe("login auth messages", () => {
  it("uses a generic safe login failure message", () => {
    expect(LOGIN_FAILED_MESSAGE).toBe(
      "Unable to sign in with the provided credentials.",
    );
    expect(LOGIN_FAILED_MESSAGE.toLowerCase()).not.toContain("email not found");
    expect(LOGIN_FAILED_MESSAGE.toLowerCase()).not.toContain("incorrect password");
  });
});
