/// Age in whole years on [today], or null when [raw] is not `YYYY-MM-DD` or
/// `MM/DD/YYYY` (the backend sends the former, the model default is the latter).
int? ageFromBirthdate(String raw, DateTime today) {
  final s = raw.trim();
  final iso = RegExp(r'^(\d{4})-(\d{1,2})-(\d{1,2})$').firstMatch(s);
  final us = RegExp(r'^(\d{1,2})/(\d{1,2})/(\d{4})$').firstMatch(s);
  final int y, m, d;
  if (iso != null) {
    y = int.parse(iso[1]!);
    m = int.parse(iso[2]!);
    d = int.parse(iso[3]!);
  } else if (us != null) {
    m = int.parse(us[1]!);
    d = int.parse(us[2]!);
    y = int.parse(us[3]!);
  } else {
    return null;
  }
  // Round-trip rejects impossible dates (DateTime would roll 2000-13-40 over).
  final dob = DateTime(y, m, d);
  if (dob.year != y || dob.month != m || dob.day != d) return null;
  var age = today.year - y;
  if (today.month < m || (today.month == m && today.day < d)) age--;
  return age;
}
