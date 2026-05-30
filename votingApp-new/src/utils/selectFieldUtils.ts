/** Normalize picker / select values to stable strings for state + API. */
export function normalizeSelectValue(value: unknown): string {
  if (value == null) return "";
  return String(value).trim();
}

export type SelectOption = {
  label: string;
  value: string;
};

/** Map stored value → display label (string-safe equality). */
export function labelForSelectValue(
  options: readonly SelectOption[],
  value: unknown,
): string | undefined {
  const needle = normalizeSelectValue(value);
  if (!needle) return undefined;
  return options.find((o) => normalizeSelectValue(o.value) === needle)?.label;
}

export function sameSelectValue(a: unknown, b: unknown): boolean {
  return normalizeSelectValue(a) === normalizeSelectValue(b);
}
