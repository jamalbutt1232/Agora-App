/** Idempotency keys stored in `ballot.details` during demo seed — not user-facing copy. */
const INTERNAL_DETAILS_PREFIX = "demo_seed_slug:";

/** Returns `details` for UI, or `null` when empty or an internal seed slug. */
export function ballotDetailsForDisplay(
  details: string | null | undefined,
): string | null {
  const trimmed = details?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith(INTERNAL_DETAILS_PREFIX)) return null;
  return trimmed;
}
