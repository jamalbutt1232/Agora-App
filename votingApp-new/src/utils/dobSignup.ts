/** Days in month (1–12), year full number (e.g. 2000). */
export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** ISO `YYYY-MM-DD` from numeric parts. */
export function toIsoDob(y: number, m: number, d: number): string {
  const mm = String(m).padStart(2, "0");
  const dd = String(d).padStart(2, "0");
  return `${y}-${mm}-${dd}`;
}

/** Completed years since DOB (matches server-side `date` logic). */
export function ageFromIsoDob(dobIso: string): number {
  const parts = dobIso.split("-").map((x) => parseInt(x, 10));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return NaN;
  }
  const [y, m, d] = parts;
  const born = new Date(y, m - 1, d);
  const today = new Date();
  let age = today.getFullYear() - born.getFullYear();
  const md = today.getMonth() - born.getMonth();
  if (md < 0 || (md === 0 && today.getDate() < born.getDate())) {
    age -= 1;
  }
  return age;
}

/** ISO date exactly `ageYears` calendar years before today (for API `dob` when only age is collected). */
export function dobIsoFromClaimedAge(ageYears: number): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - ageYears);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export type ClaimedAgeError = "required" | "invalid" | "min" | "max";

/** `null` if OK, otherwise a stable error code for `t('signup.age*')`. */
export function validateClaimedAge(ageStr: string): ClaimedAgeError | null {
  const t = ageStr.trim();
  if (!t) return "required";
  if (!/^\d+$/.test(t)) return "invalid";
  const n = parseInt(t, 10);
  if (n < 18) return "min";
  if (n > 120) return "max";
  return null;
}

/** `null` if OK, otherwise Italian validation message (spec 2.1.4: 18+). */
export function validateDobSignup(dobIso: string): string | null {
  const parts = dobIso.split("-").map((x) => parseInt(x, 10));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return "Data di nascita non valida.";
  }
  const [y, m, d] = parts;
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) {
    return "Data di nascita non valida.";
  }
  const born = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  born.setHours(0, 0, 0, 0);
  if (born.getTime() > today.getTime()) {
    return "La data di nascita non può essere nel futuro.";
  }
  const age = ageFromIsoDob(dobIso);
  if (!Number.isFinite(age) || age < 18) {
    return "Devi avere almeno 18 anni per registrarti.";
  }
  if (age > 120) {
    return "Data di nascita non valida.";
  }
  return null;
}
