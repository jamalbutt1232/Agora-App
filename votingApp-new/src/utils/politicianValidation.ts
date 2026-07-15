import type {
  PoliticianSignupPayload,
  PoliticianTerritoryType,
} from "../types/politician";

const TERRITORY_TYPES: PoliticianTerritoryType[] = [
  "municipality",
  "province",
  "region",
  "national",
];

export type PoliticianFormErrors = Partial<
  Record<
    | "fullName"
    | "email"
    | "password"
    | "role"
    | "organization"
    | "territoryType"
    | "territoryLabel"
    | "officialSourceUrl",
    string
  >
>;

function isEmail(value: string): boolean {
  const em = value.trim().toLowerCase();
  if (!em || em.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em);
}

export function validatePoliticianSignup(
  input: PoliticianSignupPayload,
): PoliticianFormErrors {
  const errors: PoliticianFormErrors = {};
  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    errors.fullName = "required";
  }
  // Any valid email format — personal providers (Gmail, Outlook, etc.) are allowed.
  if (!isEmail(input.email)) {
    errors.email = "invalid";
  }
  if (!input.password || input.password.length < 8) {
    errors.password = "min";
  }
  if (!input.role.trim() || input.role.trim().length < 2) {
    errors.role = "required";
  }
  if (!input.organization.trim() || input.organization.trim().length < 2) {
    errors.organization = "required";
  }
  if (!TERRITORY_TYPES.includes(input.territoryType)) {
    errors.territoryType = "invalid";
  }
  if (!input.territoryLabel.trim() || input.territoryLabel.trim().length < 2) {
    errors.territoryLabel = "required";
  }
  const url = (input.officialSourceUrl ?? "").trim();
  if (url && !/^https?:\/\//i.test(url)) {
    errors.officialSourceUrl = "invalid";
  }
  return errors;
}

export function politicianFormHasErrors(errors: PoliticianFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
