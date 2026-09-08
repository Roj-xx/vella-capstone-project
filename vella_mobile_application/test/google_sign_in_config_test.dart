import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

void main() {
  final file = File('android/app/google-services.json');
  final exists = file.existsSync();

  group('Google Sign-In config', () {
    test('google-services.json exists in the Android app', () {
      expect(
        exists,
        isTrue,
        reason:
            'Download google-services.json from the Firebase console '
            '(Project settings -> Your apps -> Android app).',
      );
    });

    if (exists) {
      final dynamic json = jsonDecode(file.readAsStringSync());
      final clients = (json['client'] as List<dynamic>? ?? const []);

      List<Map<String, dynamic>> webOAuthClients() {
        return (clients
                .expand(
                  (client) =>
                      (client as Map<String, dynamic>)['oauth_client']
                          as List<dynamic>? ??
                      const [],
                )
                .where(
                  (o) => (o as Map<String, dynamic>)['client_type'] == 3,
                )
                .toList())
            .cast<Map<String, dynamic>>();
      }

      test('has a web OAuth client (client_type 3) for Google Sign-In', () {
        expect(
          webOAuthClients(),
          isNotEmpty,
          reason:
              'google-services.json must include an oauth_client entry with '
              'client_type 3 (the web client id). Without it, google_sign_in '
              'on Android fails immediately with MISSING_SERVER_CLIENT_ID '
              'because the default_web_client_id resource is never generated. '
              'Enable "Google" as a sign-in provider in Firebase -> '
              'Authentication -> Sign-in method, then re-download '
              'google-services.json.',
        );
      });

      test('web client id is a valid apps.googleusercontent.com id', () {
        final ids = webOAuthClients()
            .map((o) => o['client_id'] as String? ?? '')
            .toList();

        expect(ids, isNotEmpty);
        for (final id in ids) {
          expect(
            id,
            matches(RegExp(r'^[0-9]+-.+\.apps\.googleusercontent\.com$')),
            reason: 'Web client id "$id" does not look like an OAuth client id.',
          );
        }
      });
    }
  });
}