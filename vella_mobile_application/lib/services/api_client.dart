import 'dart:convert';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';

class ApiClient {
  // Override for local testing: --dart-define=API_HOST=http://localhost:5000
  static const String host = String.fromEnvironment(
    'API_HOST',
    defaultValue: 'https://vella-capstone-project.onrender.com',
  );
  static const String baseUrl = '$host/api/v1';

  // Generous because the Render free tier can take ~50s to wake up.
  static const Duration requestTimeout = Duration(seconds: 60);

  Future<Map<String, String>> _headers() async {
    final user = FirebaseAuth.instance.currentUser;

    if (user == null) {
      throw Exception('User is not authenticated.');
    }

    final token = await user.getIdToken();

    if (token == null || token.isEmpty) {
      throw Exception('Unable to obtain Firebase ID token.');
    }

    return {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer $token',
    };
  }

  Future<dynamic> get(String endpoint) async {
    final headers = await _headers();

    final response = await http.get(
      Uri.parse('$baseUrl$endpoint'),
      headers: headers,
    ).timeout(requestTimeout);

    return _handleResponse(response);
  }

  Future<dynamic> post(String endpoint, Map<String, dynamic> body) async {
    final headers = await _headers();

    final response = await http.post(
      Uri.parse('$baseUrl$endpoint'),
      headers: headers,
      body: jsonEncode(body),
    ).timeout(requestTimeout);

    return _handleResponse(response);
  }

  Future<dynamic> put(String endpoint, Map<String, dynamic> body) async {
    final headers = await _headers();

    final response = await http.put(
      Uri.parse('$baseUrl$endpoint'),
      headers: headers,
      body: jsonEncode(body),
    ).timeout(requestTimeout);

    return _handleResponse(response);
  }

  Future<dynamic> patch(String endpoint, Map<String, dynamic> body) async {
    final headers = await _headers();

    final response = await http.patch(
      Uri.parse('$baseUrl$endpoint'),
      headers: headers,
      body: jsonEncode(body),
    ).timeout(requestTimeout);

    return _handleResponse(response);
  }

  /// Add-on para sa notification delete (swipe-to-delete).
  Future<dynamic> delete(String endpoint) async {
    final headers = await _headers();

    final response = await http.delete(
      Uri.parse('$baseUrl$endpoint'),
      headers: headers,
    ).timeout(requestTimeout);

    return _handleResponse(response);
  }

  /// Uploads a single file via `multipart/form-data` `PUT`. Ginagamit ito
  /// para sa profile image upload papunta sa Cloudinary backend.
  Future<dynamic> putMultipart(
    String endpoint, {
    required String field,
    required String filename,
    required List<int> bytes,
  }) async {
    final user = FirebaseAuth.instance.currentUser;

    if (user == null) {
      throw Exception('User is not authenticated.');
    }

    final token = await user.getIdToken();

    if (token == null || token.isEmpty) {
      throw Exception('Unable to obtain Firebase ID token.');
    }

    final request = http.MultipartRequest(
      'PUT',
      Uri.parse('$baseUrl$endpoint'),
    );

    request.headers['Authorization'] = 'Bearer $token';

    final fileName = filename.toLowerCase();
    final String contentType = fileName.endsWith('.jpg') ||
            fileName.endsWith('.jpeg')
        ? 'image/jpeg'
        : fileName.endsWith('.png')
            ? 'image/png'
            : fileName.endsWith('.webp')
                ? 'image/webp'
                : 'application/octet-stream';

    request.files.add(
      http.MultipartFile.fromBytes(
        field,
        bytes,
        filename: filename,
        contentType: MediaType('image', contentType.split('/')[1]),
      ),
    );

    final streamed = await request.send().timeout(requestTimeout);
    final response = await http.Response.fromStream(streamed);

    return _handleResponse(response);
  }

  dynamic _handleResponse(http.Response response) {
    dynamic data;
    try {
      data = jsonDecode(response.body);
    } catch (_) {
      data = null;
    }

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return data;
    }

    throw Exception(
      (data is Map &&
              data['message'] is String &&
              (data['message'] as String).isNotEmpty)
          ? data['message']
          : 'Request failed with status ${response.statusCode}',
    );
  }
}
