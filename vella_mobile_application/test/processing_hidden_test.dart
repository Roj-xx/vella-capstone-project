import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/services/live_refresh.dart';

void main() {
  group('withoutProcessing', () {
    test('drops processing, keeps every other status', () {
      final items = <dynamic>[
        {'id': 'a', 'status': 'upcoming'},
        {'id': 'b', 'status': 'processing'},
        {'id': 'c', 'status': 'Processing'},
        {'id': 'd', 'status': 'completed'},
        {'id': 'e', 'status': 'cancelled'},
        {'id': 'f'},
      ];
      final out = withoutProcessing(items);
      expect(out.map((e) => e['id']), ['a', 'd', 'e', 'f']);
    });
  });

  group('LiveRefresh', () {
    testWidgets('bump increments tick', (tester) async {
      final before = LiveRefresh.tick.value;
      LiveRefresh.bump();
      expect(LiveRefresh.tick.value, before + 1);
    });

    testWidgets('timer is idempotent, periodic, and cancellable', (tester) async {
      final start = LiveRefresh.tick.value;
      LiveRefresh.startTimer();
      LiveRefresh.startTimer(); // must not double the rate
      await tester.pump(const Duration(seconds: 60));
      expect(LiveRefresh.tick.value, start + 1);
      await tester.pump(const Duration(seconds: 60));
      expect(LiveRefresh.tick.value, start + 2);

      LiveRefresh.stopTimer();
      await tester.pump(const Duration(seconds: 120));
      expect(LiveRefresh.tick.value, start + 2);
    });
  });
}
