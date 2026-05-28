import { describe, expect, it } from "vitest";
import { isNonEmptyEmail, minLength } from "../utils/validators";

describe("validators", () => {
  it("isNonEmptyEmail accepts basic emails", () => {
    expect(isNonEmptyEmail("user@example.com")).toBe(true);
    expect(isNonEmptyEmail("  user@example.com  ")).toBe(true);
  });

  it("isNonEmptyEmail rejects invalid", () => {
    expect(isNonEmptyEmail("")).toBe(false);
    expect(isNonEmptyEmail("notanemail")).toBe(false);
    expect(isNonEmptyEmail("   ")).toBe(false);
  });

  it("minLength", () => {
    expect(minLength("abc", 3)).toBe(true);
    expect(minLength("ab", 3)).toBe(false);
  });
});
