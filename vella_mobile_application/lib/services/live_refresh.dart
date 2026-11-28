import 'dart:async';

import 'package:flutter/widgets.dart';

/// Signal para sa live refresh ng drive/request lists. Ang mga screen ay
/// nakikinig sa [tick]; tinataas ito ng push (`events_changed`), ng 60s timer,
/// at ng pag-resume ng app.
class LiveRefresh with WidgetsBindingObserver {
  LiveRefresh._();

  static final LiveRefresh _observer = LiveRefresh._();
  static final ValueNotifier<int> tick = ValueNotifier<int>(0);

  static const Duration interval = Duration(seconds: 60);

  static Timer? _timer;
  static bool _started = false;

  static void bump() => tick.value++;

  /// Idempotent. Humihinto kapag naka-background ang app, at nagba-bump agad
  /// pag-resume.
  static void startTimer() {
    if (_started) return;
    _started = true;
    WidgetsBinding.instance.addObserver(_observer);
    _startPeriodic();
  }

  static void stopTimer() {
    _started = false;
    _timer?.cancel();
    _timer = null;
    WidgetsBinding.instance.removeObserver(_observer);
  }

  static void _startPeriodic() {
    _timer?.cancel();
    _timer = Timer.periodic(interval, (_) => bump());
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (!_started) return;
    if (state == AppLifecycleState.resumed) {
      _startPeriodic();
      bump();
    } else if (state == AppLifecycleState.paused) {
      _timer?.cancel();
      _timer = null;
    }
  }
}

/// Itinatapon ang mga item na `status == processing` (tapos na ang oras ng
/// event pero hindi pa final) — hindi dapat lumabas sa Active o Past.
List<Map<String, dynamic>> withoutProcessing(List<dynamic> items) => items
    .whereType<Map<String, dynamic>>()
    .where((j) => j['status']?.toString().trim().toLowerCase() != 'processing')
    .toList();
