import { describe, expect, it } from "vitest";

import {
  labelForSelectValue,
  normalizeSelectValue,
  sameSelectValue,
} from "../utils/selectFieldUtils";

describe("selectFieldUtils", () => {
  it("normalizeSelectValue coerces to trimmed string", () => {
    expect(normalizeSelectValue(42)).toBe("42");
    expect(normalizeSelectValue(" 7 ")).toBe("7");
    expect(normalizeSelectValue(null)).toBe("");
  });

  it("labelForSelectValue maps id to label", () => {
    const options = [
      { label: "Male", value: "m" },
      { label: "Female", value: "f" },
    ];
    expect(labelForSelectValue(options, "f")).toBe("Female");
    expect(labelForSelectValue(options, 42)).toBeUndefined();
  });

  it("sameSelectValue compares string-safe", () => {
    expect(sameSelectValue("12", 12)).toBe(true);
    expect(sameSelectValue("12", "13")).toBe(false);
  });
});
