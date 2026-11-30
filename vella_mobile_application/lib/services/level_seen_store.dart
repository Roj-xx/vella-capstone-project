import 'local_json_store.dart';

/// The highest level whose "You leveled up" pop-up this donor has already
/// seen on this device. A pop-up shows only when the level is higher.
class LevelSeenStore {
  static final _store = LocalJsonStore('level_seen.json');

  /// Null when nothing was recorded yet (first run for this donor).
  static Future<int?> lastSeen(String owner) async {
    final value = await _store.read(owner);
    return value is num ? value.toInt() : null;
  }

  static Future<void> markSeen(String owner, int level) =>
      _store.write(owner, level);
}
