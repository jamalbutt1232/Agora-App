import { describe, expect, it } from "vitest";

import { GoogleSignInButton } from "../components/auth/GoogleSignInButton";

describe("GoogleSignInButton", () => {
  it("exports a React component", () => {
    expect(typeof GoogleSignInButton).toBe("function");
  });
});
