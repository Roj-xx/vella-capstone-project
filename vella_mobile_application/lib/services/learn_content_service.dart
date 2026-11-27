import 'package:flutter/foundation.dart';

import 'api_client.dart';

/// Learn content published from the web Learn editor. The app keeps its
/// bundled lessons as the fallback when this is empty or fails to load.
class LearnContent {
  const LearnContent({this.records = const [], this.hiddenIds = const {}});

  final List<Map<String, dynamic>> records;

  /// Saved on the server but not live (draft, unpublished or deleted).
  final Set<String> hiddenIds;

  bool get isEmpty => records.isEmpty && hiddenIds.isEmpty;

  Map<String, dynamic>? byId(String id) {
    for (final record in records) {
      if (record['id'] == id) return record;
    }
    return null;
  }
}

class LearnContentService {
  LearnContentService({ApiClient? apiClient})
    : _apiClient = apiClient ?? ApiClient();

  final ApiClient _apiClient;

  static final ValueNotifier<LearnContent> current = ValueNotifier(
    const LearnContent(),
  );

  Future<void> load() async {
    final response = await _apiClient.get('/learn/content');
    final data = Map<String, dynamic>.from(response['data'] as Map);
    current.value = LearnContent(
      records: [
        for (final record in (data['records'] as List? ?? const []))
          Map<String, dynamic>.from(record as Map),
      ],
      hiddenIds: {
        for (final id in (data['hiddenIds'] as List? ?? const [])) '$id',
      },
    );
  }
}
