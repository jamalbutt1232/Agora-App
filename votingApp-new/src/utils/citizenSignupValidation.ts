import { validateClaimedAge } from "./dobSignup";

/** Prefer-not-to-say option value (backend stores `U` when gender omitted). */
export const CITIZEN_GENDER_SKIP = "__none__";

/** Unselected gender — Register stays disabled until user picks an option. */
export const CITIZEN_GENDER_UNSET = "";

/**
 * Citizen email format — any personal or institutional provider.
 * Allows multi-label domains (e.g. mail.co.uk). No free-email blocklist.
 */
export const CITIZEN_EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

/** Flutter-compatible password strength: 8+ with upper, lower, digit. */
export const CITIZEN_PASSWORD_STRONG_REGEX =
  /^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9]).{8,}$/;

export function normalizeCitizenEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidCitizenEmailFormat(email: string): boolean {
  const em = normalizeCitizenEmail(email);
  if (!em || em.length > 254) return false;
  return CITIZEN_EMAIL_REGEX.test(em);
}

export type CitizenSignupFormValues = {
  name: string;
  email: string;
  age: string;
  password: string;
  provinceId: string;
  cityId: string;
  gender: string;
  privacyAccepted: boolean;
  dataProcessingConsent: boolean;
  termsAccepted: boolean;
};

export type CitizenSignupFieldKey =
  | "name"
  | "email"
  | "age"
  | "password"
  | "province"
  | "city"
  | "gender"
  | "consent";

export type CitizenSignupFieldErrors = Partial<
  Record<CitizenSignupFieldKey, string | undefined>
>;

/** Stable error codes for i18n (`signup.*`). */
export type CitizenSignupErrorCode =
  | "fieldNameRequired"
  | "fieldEmailRequired"
  | "fieldEmailInvalid"
  | "ageRequired"
  | "ageInvalid"
  | "ageMin"
  | "ageMax"
  | "fieldPasswordRequired"
  | "fieldPasswordShort"
  | "fieldPasswordWeak"
  | "fieldProvinceRequired"
  | "fieldCityRequired"
  | "fieldGenderRequired"
  | "consentRequired";

export function getCitizenSignupErrorCodes(
  values: CitizenSignupFormValues,
): Partial<Record<CitizenSignupFieldKey, CitizenSignupErrorCode>> {
  const next: Partial<Record<CitizenSignupFieldKey, CitizenSignupErrorCode>> =
    {};

  if (!values.name.trim()) {
    next.name = "fieldNameRequired";
  }

  const em = normalizeCitizenEmail(values.email);
  if (!em) {
    next.email = "fieldEmailRequired";
  } else if (!isValidCitizenEmailFormat(em)) {
    next.email = "fieldEmailInvalid";
  }

  const ageCode = validateClaimedAge(values.age);
  if (ageCode === "required") next.age = "ageRequired";
  else if (ageCode === "invalid") next.age = "ageInvalid";
  else if (ageCode === "min") next.age = "ageMin";
  else if (ageCode === "max") next.age = "ageMax";

  const pw = values.password;
  if (!pw) next.password = "fieldPasswordRequired";
  else if (pw.length < 8) next.password = "fieldPasswordShort";
  else if (!CITIZEN_PASSWORD_STRONG_REGEX.test(pw)) {
    next.password = "fieldPasswordWeak";
  }

  if (!values.provinceId.trim()) next.province = "fieldProvinceRequired";
  if (!values.cityId.trim()) next.city = "fieldCityRequired";

  if (!values.gender.trim()) {
    next.gender = "fieldGenderRequired";
  }

  if (
    !values.privacyAccepted ||
    !values.dataProcessingConsent ||
    !values.termsAccepted
  ) {
    next.consent = "consentRequired";
  }

  return next;
}

/** True when every required field + mandatory consents are valid (notifications optional). */
export function isCitizenSignupFormComplete(
  values: CitizenSignupFormValues,
): boolean {
  return Object.keys(getCitizenSignupErrorCodes(values)).length === 0;
}
