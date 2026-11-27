import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/services/user_session.dart';
import 'package:vella_mobileapp/widgets/profile/donor_card_launcher.dart';
import 'package:vella_mobileapp/widgets/profile/donor_status.dart';

void main() {
  const user = VellaUser(name: 'Ana Cruz', imageUrl: '', bloodType: 'O+');

  Future<void> open(WidgetTester tester, DonorStatus status) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) => TextButton(
            onPressed: () => showDonorCardForStatus(
              context,
              status: status,
              user: user,
              displayDonorType: 'First-Time',
              onEditProfile: () {},
            ),
            child: const Text('Donor Card'),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Donor Card'));
    await tester.pump(const Duration(milliseconds: 500));
  }

  testWidgets('verified donor with no donation yet gets no card', (
    tester,
  ) async {
    await open(tester, DonorStatus.verifiedFirstTime);
    expect(find.text('Donor card coming soon'), findsOneWidget);
    expect(find.textContaining('after your first donation'), findsOneWidget);
  });

  testWidgets('pending donor gets the pending message, not a card', (
    tester,
  ) async {
    await open(tester, DonorStatus.pendingVerification);
    expect(find.text('Donor card coming soon'), findsNothing);
    expect(find.text('Verification in Progress'), findsOneWidget);
  });
}
