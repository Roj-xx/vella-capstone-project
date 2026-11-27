import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/services/api_client.dart';
import 'package:vella_mobileapp/widgets/sidemenu/settings_screen.dart';

class _FakeApi extends ApiClient {
  final calls = <String>[];
  String? requestedAt;

  Map<String, dynamic> _settings() => {
    'data': {
      'notificationPrefs': {
        'drives': true,
        'requests': true,
        'rewards': true,
        'learn': false,
        'reminders': true,
      },
      'leaderboardOptIn': false,
      'deletionRequestedAt': requestedAt,
    },
  };

  @override
  Future<dynamic> get(String endpoint) async {
    calls.add('GET $endpoint');
    return _settings();
  }

  @override
  Future<dynamic> put(String endpoint, Map<String, dynamic> body) async {
    calls.add('PUT $endpoint $body');
    return _settings();
  }

  @override
  Future<dynamic> post(String endpoint, Map<String, dynamic> body) async {
    calls.add('POST $endpoint');
    requestedAt = '2026-11-27T10:00:00Z';
    return _settings();
  }
}

void main() {
  Future<_FakeApi> pump(WidgetTester tester) async {
    tester.view.physicalSize = const Size(390, 1400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final api = _FakeApi();
    await tester.pumpWidget(MaterialApp(home: SettingsScreen(apiClient: api)));
    await tester.pumpAndSettle();
    return api;
  }

  testWidgets('loads saved preferences and saves a toggle', (tester) async {
    final api = await pump(tester);
    expect(find.text('Donation drives'), findsOneWidget);
    final learn = tester.widget<Switch>(
      find.descendant(
        of: find.ancestor(
          of: find.text('Learn updates'),
          matching: find.byType(MergeSemantics),
        ),
        matching: find.byType(Switch),
      ),
    );
    expect(learn.value, isFalse);

    await tester.tap(find.text('Donation drives'));
    await tester.pumpAndSettle();
    expect(api.calls.last, contains('/users/me/settings/notifications'));
    expect(api.calls.last, contains('drives: false'));
  });

  testWidgets('account deletion asks first, then shows the pending request', (
    tester,
  ) async {
    final api = await pump(tester);
    await tester.tap(find.text('Request account deletion'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Keep my account'));
    await tester.pumpAndSettle();
    expect(api.calls.where((call) => call.startsWith('POST')), isEmpty);

    await tester.tap(find.text('Request account deletion'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Request deletion'));
    await tester.pumpAndSettle();
    expect(api.calls.last, 'POST /users/me/deletion-request');
    expect(find.text('Cancel deletion request'), findsOneWidget);
  });
}
