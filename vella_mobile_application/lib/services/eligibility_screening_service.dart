import 'package:flutter/foundation.dart';

import 'api_client.dart';

/// Saved eligibility screening for one event. [answers] is indexed over the
/// FULL question list (index 0 = Q1, recorded as true when auto-skipped for
/// age); [result] is null while in progress.
class ScreeningState {
  final List<bool> answers;
  final String? result; // 'eligible' | 'ineligible' | null
  final String? failedReason;

  const ScreeningState({
    this.answers = const [],
    this.result,
    this.failedReason,
  });

  factory ScreeningState.fromJson(Map<String, dynamic> j) => ScreeningState(
    answers: (j['answers'] as List? ?? const []).whereType<bool>().toList(),
    result: j['result'] as String?,
    failedReason: j['failedReason'] as String?,
  );
}

/// kind is `drive` or `request`.
class EligibilityScreeningService {
  final ApiClient _api;
  EligibilityScreeningService([ApiClient? api]) : _api = api ?? ApiClient();

  String _path(String kind, String id) => '/eligibility-screenings/$kind/$id';

  Future<ScreeningState> get(String kind, String eventId) async {
    try {
      final res = await _api.get(_path(kind, eventId));
      final data = (res is Map && res['data'] is Map)
          ? Map<String, dynamic>.from(res['data'] as Map)
          : const <String, dynamic>{};
      return ScreeningState.fromJson(data);
    } catch (e) {
      debugPrint('Eligibility screening load failed: $e');
      return const ScreeningState();
    }
  }

  Future<void> save(String kind, String eventId, ScreeningState s) async {
    try {
      await _api.put(_path(kind, eventId), {
        'answers': s.answers,
        'result': s.result,
        'failedReason': s.result == 'ineligible' ? s.failedReason : null,
      });
    } catch (e) {
      debugPrint('Eligibility screening save failed: $e');
    }
  }

  Future<void> reset(String kind, String eventId) async {
    try {
      await _api.delete(_path(kind, eventId));
    } catch (e) {
      debugPrint('Eligibility screening reset failed: $e');
    }
  }
}
