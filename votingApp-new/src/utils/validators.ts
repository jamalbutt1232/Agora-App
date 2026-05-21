export function isNonEmptyEmail(value: string): boolean {
  const v = value.trim();
  return v.length > 0 && v.includes("@");
}

export function minLength(value: string, min: number): boolean {
  return value.length >= min;
}
