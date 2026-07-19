/** Infer m/f for public-figure silhouette backgrounds when API omits gender. */

export type FigureGender = "m" | "f" | "u";

const MALE_FIRST_NAMES = new Set([
  "andrea",
  "luca",
  "nicola",
  "mattia",
  "elia",
  "tobia",
  "giosue",
  "giosuè",
  "joshua",
  "noah",
  "leo",
  "gabriele",
  "daniele",
  "samuele",
  "michele",
  "raffaele",
  "pasquale",
  "carmine",
  "iván",
  "ivan",
]);

const FEMALE_FIRST_NAMES = new Set([
  "maria",
  "anna",
  "giulia",
  "sara",
  "francesca",
  "chiara",
  "elena",
  "laura",
  "valentina",
  "alessandra",
  "silvia",
  "paola",
  "roberta",
  "elisa",
  "martina",
  "federica",
  "simona",
  "cristina",
  "monica",
  "stefania",
  "lucia",
  "rosa",
  "angela",
  "caterina",
  "giovanna",
  "antonella",
  "daniela",
  "barbara",
  "claudia",
  "serena",
]);

function normalizeGenderHint(raw: unknown): FigureGender | null {
  const g = String(raw ?? "")
    .trim()
    .toLowerCase();
  if (!g) return null;
  if (g === "f" || g === "female" || g === "donna" || g === "w") return "f";
  if (g === "m" || g === "male" || g === "uomo" || g === "h") return "m";
  if (g === "u" || g === "other" || g === "x" || g === "n/a") return "u";
  return null;
}

function genderFromRole(designation: string | null | undefined): FigureGender | null {
  const r = String(designation ?? "")
    .trim()
    .toLowerCase();
  if (!r) return null;
  if (
    /\b(sindaca|deputata|senatrice|assessora|consigliera|ministra|presidente\s+della|eurodeputata)\b/.test(
      r,
    )
  ) {
    return "f";
  }
  if (
    /\b(sindaco|deputato|senatore|assessore|consigliere|ministro|presidente|eurodeputato|europarlamentare)\b/.test(
      r,
    )
  ) {
    return "m";
  }
  return null;
}

function genderFromItalianFirstName(fullName: string | null | undefined): FigureGender | null {
  const first = String(fullName ?? "")
    .trim()
    .split(/\s+/)[0]
    ?.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (!first || first.length < 2) return null;
  if (FEMALE_FIRST_NAMES.has(first)) return "f";
  if (MALE_FIRST_NAMES.has(first)) return "m";
  if (first.endsWith("a")) return "f";
  if (first.endsWith("o") || first.endsWith("i") || first.endsWith("e")) return "m";
  return null;
}

/**
 * Resolve figure gender for avatar tones: explicit API value → role → Italian name.
 */
export function resolveFigureGender(input: {
  gender?: unknown;
  name?: string | null;
  designation?: string | null;
}): FigureGender {
  return (
    normalizeGenderHint(input.gender) ??
    genderFromRole(input.designation) ??
    genderFromItalianFirstName(input.name) ??
    "u"
  );
}
