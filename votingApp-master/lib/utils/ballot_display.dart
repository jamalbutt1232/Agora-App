/// Idempotency keys in [ballot.details] from demo seeds — hide in the UI.
String displayBallotDetails(String? details) {
  final trimmed = details?.trim() ?? '';
  if (trimmed.isEmpty) return '';
  if (trimmed.startsWith('demo_seed_slug:')) return '';
  return trimmed;
}
