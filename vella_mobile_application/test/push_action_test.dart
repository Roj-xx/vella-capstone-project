import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/navigation/push_action.dart';

void main() {
  group('resolvePushDestination', () {
    test('announcement with a url opens the website', () {
      expect(
        resolvePushDestination(type: 'announcement', url: 'https://x.app'),
        PushDestination.website,
      );
    });

    test('announcement without a url keeps the notification list', () {
      expect(
        resolvePushDestination(type: 'announcement'),
        PushDestination.notifications,
      );
      expect(
        resolvePushDestination(type: 'announcement', url: '  '),
        PushDestination.notifications,
      );
    });

    test('non-announcement types keep the notification list even with a url',
        () {
      expect(
        resolvePushDestination(
          type: 'application_approved',
          url: 'https://x.app',
        ),
        PushDestination.notifications,
      );
    });

    test('missing data defaults to the notification list', () {
      expect(resolvePushDestination(), PushDestination.notifications);
      expect(
        resolvePushDestination(type: ''),
        PushDestination.notifications,
      );
    });
  });
}