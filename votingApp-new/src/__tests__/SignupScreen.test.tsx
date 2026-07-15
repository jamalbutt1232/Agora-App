import { describe, expect, it } from "vitest";

import {
  CITIZEN_GENDER_SKIP,
  CITIZEN_GENDER_UNSET,
  getCitizenSignupErrorCodes,
  isCitizenSignupFormComplete,
  isValidCitizenEmailFormat,
  normalizeCitizenEmail,
} from "../utils/citizenSignupValidation";

const validBase = {
  name: "Mario Rossi",
  email: "mario@gmail.com",
  age: "25",
  password: "Secret123!",
  provinceId: "1",
  cityId: "10",
  gender: "m",
  privacyAccepted: true,
  dataProcessingConsent: true,
  termsAccepted: true,
};

describe("citizenSignupValidation", () => {
  it("normalizes email with trim and lowercase", () => {
    expect(normalizeCitizenEmail("  Mario.Rossi@Gmail.COM ")).toBe(
      "mario.rossi@gmail.com",
    );
  });

  it("accepts personal email providers", () => {
    for (const email of [
      "user@gmail.com",
      "user@outlook.com",
      "user@yahoo.com",
      "user@icloud.com",
      "user@hotmail.com",
      "name@mail.co.uk",
    ]) {
      expect(isValidCitizenEmailFormat(email)).toBe(true);
    }
  });

  it("rejects invalid email formats", () => {
    expect(isValidCitizenEmailFormat("")).toBe(false);
    expect(isValidCitizenEmailFormat("not-an-email")).toBe(false);
    expect(isValidCitizenEmailFormat("@gmail.com")).toBe(false);
  });

  it("keeps Register incomplete until required fields and consents are set", () => {
    expect(isCitizenSignupFormComplete({ ...validBase, name: "" })).toBe(false);
    expect(isCitizenSignupFormComplete({ ...validBase, email: "" })).toBe(false);
    expect(isCitizenSignupFormComplete({ ...validBase, gender: CITIZEN_GENDER_UNSET })).toBe(
      false,
    );
    expect(
      isCitizenSignupFormComplete({ ...validBase, privacyAccepted: false }),
    ).toBe(false);
    expect(
      isCitizenSignupFormComplete({ ...validBase, termsAccepted: false }),
    ).toBe(false);
    expect(isCitizenSignupFormComplete(validBase)).toBe(true);
  });

  it("allows prefer-not-to-say gender once selected", () => {
    expect(
      isCitizenSignupFormComplete({
        ...validBase,
        gender: CITIZEN_GENDER_SKIP,
      }),
    ).toBe(true);
  });

  it("does not apply institutional domain restrictions to citizens", () => {
    const codes = getCitizenSignupErrorCodes({
      ...validBase,
      email: "citizen@gmail.com",
    });
    expect(codes.email).toBeUndefined();
  });
});
