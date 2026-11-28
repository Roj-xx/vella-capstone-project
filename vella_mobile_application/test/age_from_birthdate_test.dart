import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/core/age_from_birthdate.dart';

void main() {
  final today = DateTime(2026, 6, 15);

  test('parses YYYY-MM-DD and MM/DD/YYYY', () {
    expect(ageFromBirthdate('2000-06-15', today), 26);
    expect(ageFromBirthdate('06/15/2000', today), 26);
    expect(ageFromBirthdate('  2000-01-01 ', today), 26);
  });

  test('birthday not yet reached this year', () {
    expect(ageFromBirthdate('2000-06-16', today), 25);
    expect(ageFromBirthdate('12/31/2000', today), 25);
  });

  test('garbage, empty and impossible dates return null', () {
    expect(ageFromBirthdate('', today), isNull);
    expect(ageFromBirthdate('not a date', today), isNull);
    expect(ageFromBirthdate('2000-13-40', today), isNull);
    expect(ageFromBirthdate('13/40/2000', today), isNull);
  });
}
