import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/screens/login_screen.dart';

void main() {
  testWidgets('LoginScreen prefills the email from initialEmail', (t) async {
    await t.pumpWidget(
      const MaterialApp(home: LoginScreen(initialEmail: 'new@donor.com')),
    );
    await t.pump(const Duration(seconds: 3));
    expect(find.text('new@donor.com'), findsOneWidget);
  });
}
