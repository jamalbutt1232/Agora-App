bool hasPersonImageUrl(String? image) {
  final t = (image ?? '').trim();
  if (t.isEmpty || t == 'null') return false;
  return t.startsWith('http://') || t.startsWith('https://');
}
