import 'local_json_store.dart';

/// Lessons a donor has finished reading, kept per donor on this device so the
/// "Read" status survives leaving Learn and restarting the app. Passed quizzes
/// are also restored from the server by the Learn screen.
class LearnProgressStore {
  static final _store = LocalJsonStore('learn_progress.json');
  static final Map<String, Set<String>> _memory = {};

  /// The donor's completed lesson ids (shared live set, safe to add to).
  static Future<Set<String>> load(String owner) async {
    final existing = _memory[owner];
    if (existing != null) return existing;
    final saved = await _store.read(owner);
    return _memory[owner] = {
      if (saved is List) ...saved.map((id) => '$id'),
    };
  }

  static Future<void> save(String owner, Set<String> ids) =>
      _store.write(owner, ids.toList());
}
