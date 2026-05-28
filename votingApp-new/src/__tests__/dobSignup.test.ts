import { describe, expect, it } from "vitest";
import {
  ageFromIsoDob,
  daysInMonth,
  dobIsoFromClaimedAge,
  toIsoDob,
  validateClaimedAge,
  validateDobSignup,
} from "../utils/dobSignup";

describe("dobSignup", () => {
  it("daysInMonth", () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2023, 2)).toBe(28);
    expect(daysInMonth(2024, 1)).toBe(31);
  });

  it("toIsoDob pads month and day", () => {
    expect(toIsoDob(2000, 1, 5)).toBe("2000-01-05");
  });

  it("validateClaimedAge enforces 18+", () => {
    expect(validateClaimedAge("")).toBe("required");
    expect(validateClaimedAge("17")).toBe("min");
    expect(validateClaimedAge("18")).toBeNull();
    expect(validateClaimedAge("abc")).toBe("invalid");
  });

  it("validateDobSignup rejects under 18", () => {
    const young = new Date();
    young.setFullYear(young.getFullYear() - 10);
    const iso = toIsoDob(
      young.getFullYear(),
      young.getMonth() + 1,
      young.getDate(),
    );
    expect(validateDobSignup(iso)).toMatch(/18/);
  });

  it("dobIsoFromClaimedAge and ageFromIsoDob are consistent", () => {
    const iso = dobIsoFromClaimedAge(30);
    const age = ageFromIsoDob(iso);
    expect(age).toBeGreaterThanOrEqual(29);
    expect(age).toBeLessThanOrEqual(31);
  });
});
