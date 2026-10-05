import '../services/api_client.dart';

/// Feedback mula sa backend — nakaimbak bilang isang doc bawat user.
class AppFeedback {
  final int rating;
  final String comment;
  final DateTime? submittedAt;

  const AppFeedback({
    required this.rating,
    required this.comment,
    this.submittedAt,
  });

  factory AppFeedback.fromJson(Map<String, dynamic> json) {
    return AppFeedback(
      rating: (json['rating'] as num?)?.toInt() ?? 0,
      comment: json['comment'] as String? ?? '',
      submittedAt: _parseDate(json['updatedAt'] ?? json['createdAt']),
    );
  }

  static DateTime? _parseDate(dynamic value) {
    if (value is String && value.isNotEmpty) {
      return DateTime.tryParse(value);
    }
    return null;
  }
}

/// Add-on service — kausap ng feedback endpoints ng backend.
class FeedbackService {
  FeedbackService._();

  static Future<AppFeedback?> getMyFeedback() async {
    final response = await ApiClient().get('/feedback/mine');
    final data = (response is Map && response['data'] is Map)
        ? Map<String, dynamic>.from(response['data'] as Map)
        : null;

    if (data == null) {
      return null;
    }

    return AppFeedback.fromJson(data);
  }

  static Future<AppFeedback> submit({
    required int rating,
    required String comment,
  }) async {
    final response = await ApiClient().post('/feedback', {
      'rating': rating,
      'comment': comment,
    });
    final data = (response is Map && response['data'] is Map)
        ? Map<String, dynamic>.from(response['data'] as Map)
        : const <String, dynamic>{};

    return AppFeedback.fromJson(data);
  }
}