import { describe, expect, it } from "vitest";

import { LOGIN_FAILED_MESSAGE } from "../constants/authMessages";
import {
  BACKEND_UNREACHABLE_MESSAGE,
  mapNetworkFailureMessage,
  mapStatusToUserMessage,
} from "../services/apiErrors";

describe("apiErrors", () => {
  it("maps backend-down to the required message", () => {
    expect(mapNetworkFailureMessage()).toBe(
      "Backend server is not responding.",
    );
    expect(BACKEND_UNREACHABLE_MESSAGE).toBe(
      "Backend server is not responding.",
    );
  });

  it("maps login 401 to generic invalid credentials", () => {
    expect(mapStatusToUserMessage(401, "invalid credentials", true)).toBe(
      LOGIN_FAILED_MESSAGE,
    );
    expect(LOGIN_FAILED_MESSAGE.toLowerCase()).not.toContain("email not found");
  });

  it("maps server errors without leaking raw exception text", () => {
    expect(
      mapStatusToUserMessage(500, "Traceback (most recent call last)"),
    ).toBe("Something went wrong. Please try again later.");
    expect(mapStatusToUserMessage(404, undefined)).toBe(
      "The requested resource was not found.",
    );
    expect(mapStatusToUserMessage(429, undefined)).toBe(
      "Too many requests. Please wait and try again.",
    );
  });
});
