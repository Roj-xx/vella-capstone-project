import 'dart:convert';
import 'package:flutter/services.dart' show rootBundle;

class PhAddressService {
  static Map<String, dynamic>? _cachedData;

  static Future<Map<String, dynamic>> loadAddresses() async {
    if (_cachedData != null) return _cachedData!;

    final jsonString =
        await rootBundle.loadString('assets/data/ph_addresses.json');

    final decoded = json.decode(jsonString);

    if (decoded is! Map<String, dynamic>) {
      throw Exception('Invalid address JSON format.');
    }

    _cachedData = Map<String, dynamic>.from(decoded);
    return _cachedData!;
  }

  static List<String> getRegions(Map<String, dynamic> data) {
    return data.keys.map((e) => e.toString()).toList()..sort();
  }

  static List<String> getProvinces(
    Map<String, dynamic> data,
    String? region,
  ) {
    if (region == null) return [];

    final regionData = data[region];
    if (regionData is Map<String, dynamic>) {
      return regionData.keys.map((e) => e.toString()).toList()..sort();
    }

    return [];
  }

  static List<String> getMunicipalities(
    Map<String, dynamic> data,
    String? region,
    String? province,
  ) {
    if (region == null || province == null) return [];

    final regionData = data[region];
    if (regionData is! Map<String, dynamic>) return [];

    final provinceData = regionData[province];
    if (provinceData is Map<String, dynamic>) {
      return provinceData.keys.map((e) => e.toString()).toList()..sort();
    }

    return [];
  }

  static List<String> getBarangays(
    Map<String, dynamic> data,
    String? region,
    String? province,
    String? municipality,
  ) {
    if (region == null || province == null || municipality == null) return [];

    final regionData = data[region];
    if (regionData is! Map<String, dynamic>) return [];

    final provinceData = regionData[province];
    if (provinceData is! Map<String, dynamic>) return [];

    final municipalityData = provinceData[municipality];

    if (municipalityData is List) {
      return municipalityData.map((e) => e.toString()).toList()..sort();
    }

    return [];
  }
}