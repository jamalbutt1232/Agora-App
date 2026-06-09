import { describe, expect, it } from "vitest";

import { LOGIN_FAILED_MESSAGE } from "@/lib/constants/auth-messages";
import {
  BACKEND_UNREACHABLE_MESSAGE,
  mapNetworkFailureMessage,
  mapStatusToUserMessage,
} from "@/lib/api/errors";

describe("web api errors", () => {
  it("maps backend-down to the required message", () => {
    expect(mapNetworkFailureMessage()).toBe(
      "Backend server is not responding.",
    );
    expect(BACKEND_UNREACHABLE_MESSAGE).toBe(
      "Backend server is not responding.",
    );
  });

  it("maps login 401 to generic invalid credentials", () => {
    expect(
      mapStatusToUserMessage(401, "invalid credentials", { loginRequest: true }),
    ).toBe(LOGIN_FAILED_MESSAGE);
  });

  it("maps HTTP status codes to user-friendly messages", () => {
    expect(mapStatusToUserMessage(404)).toBe(
      "The requested resource was not found.",
    );
    expect(mapStatusToUserMessage(500)).toBe(
      "Something went wrong. Please try again later.",
    );
    expect(mapStatusToUserMessage(429)).toBe(
      "Too many requests. Please wait and try again.",
    );
  });
});
