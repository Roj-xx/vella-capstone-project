import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';

/// A tiny per-device JSON file ({donor key: value}) for progress that should
/// survive restarts but doesn't need the server (e.g. lessons read, level-up
/// pop-ups already seen). Falls back to memory where files aren't available.
class LocalJsonStore {
  LocalJsonStore(this.fileName);

  final String fileName;
  Map<String, dynamic>? _cache;

  Future<File?> _file() async {
    try {
      final dir = await getApplicationSupportDirectory();
      return File('${dir.path}/$fileName');
    } catch (_) {
      return null;
    }
  }

  Future<Map<String, dynamic>> _all() async {
    final cached = _cache;
    if (cached != null) return cached;
    var data = <String, dynamic>{};
    try {
      final file = await _file();
      if (file != null && await file.exists()) {
        data = Map<String, dynamic>.from(jsonDecode(await file.readAsString()));
      }
    } catch (error) {
      debugPrint('Failed to read $fileName: $error');
    }
    return _cache = data;
  }

  Future<Object?> read(String key) async => (await _all())[key];

  Future<void> write(String key, Object? value) async {
    final data = await _all();
    data[key] = value;
    try {
      final file = await _file();
      await file?.writeAsString(jsonEncode(data));
    } catch (error) {
      debugPrint('Failed to save $fileName: $error');
    }
  }
}
