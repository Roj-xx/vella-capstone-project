import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/screens/confirm_birthdate_screen.dart';
import 'package:vella_mobileapp/services/user_session.dart';
import 'package:vella_mobileapp/widgets/donation/donation_drive_card.dart';
import 'package:vella_mobileapp/widgets/eligibility_sheet.dart';

final _drive = DonationDriveInfo(
  id: 'd1',
  title: '',
  location: '',
  municipality: '',
  date: '',
  time: '',
  currentDonors: 0,
  maxDonors: 0,
  imageUrl: '',
  state: DriveState.open,
);

// A placeholder that makes the donor look 70 (outside 18-65).
VellaUser _user({bool? verified}) => VellaUser(
  name: 'A B',
  imageUrl: '',
  bloodType: 'O+',
  birthdate: '${DateTime.now().year - 70}-01-01',
  dateOfBirthVerified: verified ?? true,
);

Future<void> _pump(WidgetTester t, String? birthdate) async {
  await t.pumpWidget(
    MaterialApp(
      home: Scaffold(
        body: EligibilitySheet(
          drive: _drive,
          birthdate: birthdate,
          onBack: () {},
          onSuccess: () {},
        ),
      ),
    ),
  );
  await t.pump(const Duration(seconds: 1));
}

void main() {
  test('absent flag parses as verified; only explicit false is unverified', () {
    expect(VellaUser.parseDateOfBirthVerified(null), isTrue);
    expect(VellaUser.parseDateOfBirthVerified(true), isTrue);
    expect(VellaUser.parseDateOfBirthVerified(false), isFalse);
    expect(_user().dateOfBirthVerified, isTrue);
  });

  test('eligibilityBirthdate is null only when unverified', () {
    expect(_user().eligibilityBirthdate, _user().birthdate);
    expect(_user(verified: false).eligibilityBirthdate, isNull);
  });

  test('copyWith keeps and updates the flag', () {
    final u = _user(verified: false);
    expect(u.copyWith(name: 'X').dateOfBirthVerified, isFalse);
    expect(u.copyWith(dateOfBirthVerified: true).dateOfBirthVerified, isTrue);
  });

  testWidgets('verified over-age donor is blocked by the age gate', (t) async {
    await _pump(t, _user().eligibilityBirthdate);
    expect(find.text('Ineligible to Donate'), findsOneWidget);
  });

  testWidgets('unverified donor skips the age gate', (t) async {
    await _pump(t, _user(verified: false).eligibilityBirthdate);
    expect(find.text('Ineligible to Donate'), findsNothing);
    expect(find.text('Are you between 18 and 65 years old?'), findsOneWidget);
  });

  test('confirm birthdate validates the 18-65 range', () {
    final today = DateTime(2026, 6, 15);
    expect(ConfirmBirthdateScreen.validate('06/15/1990', today), isNull);
    expect(ConfirmBirthdateScreen.validate('06/15/2010', today), isNotNull);
    expect(ConfirmBirthdateScreen.validate('06/15/1950', today), isNotNull);
    expect(ConfirmBirthdateScreen.validate('', today), isNotNull);
  });
}
