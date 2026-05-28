import { describe, expect, it } from "vitest";
import { validateClaimedAge } from "../utils/dobSignup";

const GENDER_NONE = "__none__";

/** Mirrors CompleteGoogleProfileScreen.runValidation rules. */
function validateCompleteProfile(input: { age: string; gender: string }) {
  const errors: Partial<Record<"age", string>> = {};
  const ageCode = validateClaimedAge(input.age);
  if (ageCode) errors.age = ageCode;
  const genderMissing = input.gender === GENDER_NONE;
  return { errors, genderMissing };
}

describe("CompleteGoogleProfileScreen validation", () => {
  it("requires valid age", () => {
    const { errors } = validateCompleteProfile({ age: "", gender: "m" });
    expect(errors.age).toBe("required");
  });

  it("rejects age under 18", () => {
    const { errors } = validateCompleteProfile({ age: "16", gender: "m" });
    expect(errors.age).toBe("min");
  });

  it("requires gender selection", () => {
    const { genderMissing } = validateCompleteProfile({
      age: "25",
      gender: GENDER_NONE,
    });
    expect(genderMissing).toBe(true);
  });

  it("accepts valid age and gender", () => {
    const { errors, genderMissing } = validateCompleteProfile({
      age: "25",
      gender: "m",
    });
    expect(Object.keys(errors)).toHaveLength(0);
    expect(genderMissing).toBe(false);
  });
});
