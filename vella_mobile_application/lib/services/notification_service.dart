import '../services/api_client.dart';

/// Isang notification mula sa backend (`users/{uid}/notifications`).
class AppNotification {
  final String id;
  final String type;
  final String title;
  final String message;
  final DateTime? createdAt;
  final bool isRead;
  final Map<String, dynamic>? refs;

  const AppNotification({
    required this.id,
    required this.type,
    required this.title,
    required this.message,
    required this.createdAt,
    required this.isRead,
    this.refs,
  });

  String? get url {
    final value = refs?['url'];
    if (value is String && value.trim().isNotEmpty) {
      return value.trim();
    }
    return null;
  }

  factory AppNotification.fromJson(Map<String, dynamic> json) {
    return AppNotification(
      id: json['id'] as String? ?? '',
      type: json['type'] as String? ?? '',
      title: json['title'] as String? ?? '',
      message: json['message'] as String? ?? '',
      createdAt: _parseDate(json['createdAt']),
      isRead: json['isRead'] == true,
      refs: json['refs'] is Map
          ? Map<String, dynamic>.from(json['refs'] as Map)
          : null,
    );
  }

  static DateTime? _parseDate(dynamic value) {
    if (value is String && value.isNotEmpty) {
      return DateTime.tryParse(value);
    }
    return null;
  }
}

class NotificationResult {
  final List<AppNotification> items;
  final int unreadCount;

  const NotificationResult({
    required this.items,
    required this.unreadCount,
  });
}

/// Add-on service — kausap ng notification endpoints ng backend.
/// Hindi nito ginagalaw ang ibang feature.
class NotificationService {
  NotificationService._();

  static Future<NotificationResult> getNotifications({
    int limit = 50,
    String? before,
  }) async {
    final query = StringBuffer('/notifications?limit=$limit');
    if (before != null && before.isNotEmpty) {
      query.write('&before=${Uri.encodeQueryComponent(before)}');
    }

    final response = await ApiClient().get(query.toString());
    final data = (response is Map && response['data'] is Map)
        ? Map<String, dynamic>.from(response['data'] as Map)
        : const <String, dynamic>{};

    final items = (data['items'] as List? ?? const <Object>[])
        .map((e) => AppNotification.fromJson(
            Map<String, dynamic>.from(e as Map)))
        .toList();

    final unreadCount = (data['unreadCount'] as num?)?.toInt() ?? 0;

    return NotificationResult(items: items, unreadCount: unreadCount);
  }

  static Future<void> markRead(String id) async {
    await ApiClient().patch('/notifications/$id/read', {});
  }

  static Future<void> markAllRead() async {
    await ApiClient().post('/notifications/read-all', {});
  }

  static Future<void> delete(String id) async {
    await ApiClient().delete('/notifications/$id');
  }

  static Future<void> registerToken(String token) async {
    await ApiClient().put('/notifications/token', {
      'token': token,
    });
  }

  static Future<void> removeToken(String token) async {
    await ApiClient().put('/notifications/token', {
      'token': token,
      'remove': true,
    });
  }
}