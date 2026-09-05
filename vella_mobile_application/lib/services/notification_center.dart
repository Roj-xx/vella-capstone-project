import 'dart:async';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';

import 'notification_service.dart';

/// In-memory cache ng notification ng kasalukuyang user.
///
/// Ito ang sinusundan ng bell badge (unread count) at ng screen.
/// Puro additive — hindi nito ginagalaw ang ibang feature.
class NotificationCenter extends ChangeNotifier {
  NotificationCenter._();

  static final NotificationCenter instance = NotificationCenter._();

  static const Duration _pollInterval = Duration(seconds: 30);

  List<AppNotification> _items = const [];
  int _unreadCount = 0;
  Timer? _timer;
  bool _started = false;

  List<AppNotification> get items => _items;
  int get unreadCount => _unreadCount;

  /// Nagsisimula ng polling (30s) — ligtas kahit wala pang naka-log-in.
  void start() {
    if (_started) return;
    _started = true;
    _timer = Timer.periodic(_pollInterval, (_) => refresh());
    refresh();
  }

  void stop() {
    _timer?.cancel();
    _timer = null;
    _started = false;
  }

  bool get _hasSignedInUser =>
      FirebaseAuth.instance.currentUser != null;

  Future<void> refresh() async {
    if (!_hasSignedInUser) {
      _items = const [];
      _unreadCount = 0;
      notifyListeners();
      return;
    }

    try {
      final result = await NotificationService.getNotifications();
      _items = result.items;
      _unreadCount = result.unreadCount;
      notifyListeners();
    } catch (_) {
      // Network error — keep the current cached state.
    }
  }

  Future<void> markRead(String id) async {
    if (!_hasSignedInUser) return;
    final current = _items;
    _items = current.map((n) => n.id == id ? _asRead(n) : n).toList();
    _unreadCount = _items.where((n) => !n.isRead).length;
    notifyListeners();

    try {
      await NotificationService.markRead(id);
    } catch (_) {
      await refresh();
    }
  }

  Future<void> markAllRead() async {
    if (!_hasSignedInUser) return;
    _items = _items.map(_asRead).toList();
    _unreadCount = 0;
    notifyListeners();

    try {
      await NotificationService.markAllRead();
    } catch (_) {
      await refresh();
    }
  }

  Future<void> delete(String id) async {
    if (!_hasSignedInUser) return;
    _items = _items.where((n) => n.id != id).toList();
    _unreadCount = _items.where((n) => !n.isRead).length;
    notifyListeners();

    try {
      await NotificationService.delete(id);
    } catch (_) {
      await refresh();
    }
  }

  /// Rein-invoke pag tap ng notification sa push (deep link) o pag
  /// bumalik ang app mula sa background.
  Future<void> onAppForegrounded() => refresh();

  static AppNotification _asRead(AppNotification n) {
    if (n.isRead) return n;
    return AppNotification(
      id: n.id,
      type: n.type,
      title: n.title,
      message: n.message,
      createdAt: n.createdAt,
      isRead: true,
    );
  }
}