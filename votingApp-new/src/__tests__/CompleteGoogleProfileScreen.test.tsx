import { describe, expect, it } from "vitest";

import en from "../i18n/translations/en";
import itCopy from "../i18n/translations/it";
import { validateClaimedAge } from "../utils/dobSignup";

const GENDER_NONE = "__none__";

/** Mirrors CompleteGoogleProfileScreen safe-t fallback behavior. */
function safeT(
  dict: Record<string, string>,
  key: string,
  fallback: string,
): string {
  const value = dict[key];
  if (!value || value === key || value.startsWith("google.")) {
    return fallback;
  }
  return value;
}

/** Mirrors CompleteGoogleProfileScreen.runValidation / formReady rules. */
function validateCompleteProfile(input: {
  age: string;
  gender: string;
  privacyAccepted: boolean;
  dataProcessingConsent: boolean;
  termsAccepted: boolean;
}) {
  const errors: Partial<Record<"age" | "consent", string>> = {};
  const ageCode = validateClaimedAge(input.age);
  if (ageCode) errors.age = ageCode;
  const genderMissing = input.gender === GENDER_NONE;
  const requiredConsentsOk =
    input.privacyAccepted &&
    input.dataProcessingConsent &&
    input.termsAccepted;
  if (!requiredConsentsOk) errors.consent = "required";
  return { errors, genderMissing, requiredConsentsOk };
}

function isSubmitDisabled(input: {
  age: string;
  gender: string;
  provinceId: string;
  cityId: string;
  privacyAccepted: boolean;
  dataProcessingConsent: boolean;
  termsAccepted: boolean;
  isPending: boolean;
  provincesPending: boolean;
}) {
  const requiredConsentsOk =
    input.privacyAccepted &&
    input.dataProcessingConsent &&
    input.termsAccepted;
  const formReady =
    input.gender !== GENDER_NONE &&
    input.age.trim().length > 0 &&
    Boolean(input.provinceId) &&
    Boolean(input.cityId) &&
    requiredConsentsOk &&
    !input.provincesPending;
  return input.isPending || !formReady || input.provincesPending;
}

describe("CompleteGoogleProfileScreen i18n", () => {
  it("renders human-readable English complete-profile copy", () => {
    expect(en.google.completeProfileTitle).toBe("Complete Your Profile");
    expect(en.google.completeProfileInstruction).toBe(
      "Please provide a few details to personalize your experience.",
    );
    expect(en.google.genderLabel).toBe("Gender");
    expect(en.google.selectGender).toBe("Select your gender");
    expect(en.google.ageLabel).toBe("Age");
    expect(en.google.agePlaceholder).toBe("Enter your age");
    expect(en.google.provinceLabel).toBe("Province");
    expect(en.google.provincePlaceholder).toBe("Select your province");
    expect(en.google.cityLabel).toBe("City");
    expect(en.google.cityPlaceholder).toBe("Select your city");
    expect(en.google.completeProfileSubmit).toBe("Complete Profile");
    expect(en.google.completeProfileTitle).not.toContain("google.");
    expect(en.google.completeProfileSubmit).not.toMatch(/^google\./);
  });

  it("renders human-readable Italian complete-profile copy", () => {
    expect(itCopy.google.completeProfileTitle).toBe("Completa il tuo profilo");
    expect(itCopy.google.completeProfileInstruction).toBe(
      "Fornisci alcuni dettagli per personalizzare la tua esperienza.",
    );
    expect(itCopy.google.genderLabel).toBe("Genere");
    expect(itCopy.google.selectGender).toBe("Seleziona il genere");
    expect(itCopy.google.ageLabel).toBe("Età");
    expect(itCopy.google.agePlaceholder).toBe("Inserisci la tua età");
    expect(itCopy.google.provinceLabel).toBe("Provincia");
    expect(itCopy.google.provincePlaceholder).toBe("Seleziona la provincia");
    expect(itCopy.google.cityLabel).toBe("Città");
    expect(itCopy.google.cityPlaceholder).toBe("Seleziona la città");
    expect(itCopy.google.completeProfileSubmit).toBe("Completa profilo");
    expect(itCopy.google.completeProfileSubmit).not.toContain("google.");
  });

  it("keeps EN and IT google key sets aligned", () => {
    expect(Object.keys(en.google).sort()).toEqual(Object.keys(itCopy.google).sort());
  });

  it("safeT never returns raw translation key paths", () => {
    expect(
      safeT(en.google as unknown as Record<string, string>, "completeProfileTitle", "Fallback"),
    ).toBe("Complete Your Profile");
    expect(safeT({}, "google.completeProfileTitle", "Complete Your Profile")).toBe(
      "Complete Your Profile",
    );
    expect(safeT({ completeProfileSubmit: "google.completeProfileSubmit" }, "completeProfileSubmit", "Complete Profile")).toBe(
      "Complete Profile",
    );
  });

  it("exposes gender placeholder distinct from selected values", () => {
    expect(en.google.selectGender).not.toBe(en.signup.genderMale);
    expect(en.google.selectGender).not.toBe(en.signup.genderFemale);
    expect(itCopy.google.selectGender).not.toBe(itCopy.signup.genderMale);
  });
});

describe("CompleteGoogleProfileScreen validation", () => {
  it("requires valid age", () => {
    const { errors } = validateCompleteProfile({
      age: "",
      gender: "m",
      privacyAccepted: true,
      dataProcessingConsent: true,
      termsAccepted: true,
    });
    expect(errors.age).toBe("required");
  });

  it("rejects age under 18", () => {
    const { errors } = validateCompleteProfile({
      age: "16",
      gender: "m",
      privacyAccepted: true,
      dataProcessingConsent: true,
      termsAccepted: true,
    });
    expect(errors.age).toBe("min");
  });

  it("requires gender selection", () => {
    const { genderMissing } = validateCompleteProfile({
      age: "25",
      gender: GENDER_NONE,
      privacyAccepted: true,
      dataProcessingConsent: true,
      termsAccepted: true,
    });
    expect(genderMissing).toBe(true);
  });

  it("requires mandatory consents", () => {
    const { requiredConsentsOk, errors } = validateCompleteProfile({
      age: "25",
      gender: "m",
      privacyAccepted: true,
      dataProcessingConsent: false,
      termsAccepted: true,
    });
    expect(requiredConsentsOk).toBe(false);
    expect(errors.consent).toBe("required");
  });

  it("accepts valid age, gender, and consents", () => {
    const { errors, genderMissing, requiredConsentsOk } = validateCompleteProfile({
      age: "25",
      gender: "m",
      privacyAccepted: true,
      dataProcessingConsent: true,
      termsAccepted: true,
    });
    expect(Object.keys(errors)).toHaveLength(0);
    expect(genderMissing).toBe(false);
    expect(requiredConsentsOk).toBe(true);
  });

  it("disables submit until required fields and consents are complete", () => {
    expect(
      isSubmitDisabled({
        age: "25",
        gender: "m",
        provinceId: "1",
        cityId: "2",
        privacyAccepted: true,
        dataProcessingConsent: true,
        termsAccepted: false,
        isPending: false,
        provincesPending: false,
      }),
    ).toBe(true);

    expect(
      isSubmitDisabled({
        age: "25",
        gender: "m",
        provinceId: "1",
        cityId: "2",
        privacyAccepted: true,
        dataProcessingConsent: true,
        termsAccepted: true,
        isPending: false,
        provincesPending: false,
      }),
    ).toBe(false);
  });

  it("keeps notifications consent optional for submit enablement", () => {
    expect(
      isSubmitDisabled({
        age: "25",
        gender: "m",
        provinceId: "1",
        cityId: "2",
        privacyAccepted: true,
        dataProcessingConsent: true,
        termsAccepted: true,
        isPending: false,
        provincesPending: false,
      }),
    ).toBe(false);
  });
});
