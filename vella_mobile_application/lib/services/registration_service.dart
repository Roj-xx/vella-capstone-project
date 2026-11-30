import 'dart:convert';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;

import 'api_client.dart';

class RegistrationService {
  static String normalizeGender(String? gender) {
    final value = (gender ?? '').trim();
    if (value.isEmpty) return '';

    final normalized = value.toLowerCase();
    if (normalized == 'prefer not to say' || normalized == 'other') {
      return 'prefer_not_to_say';
    }

    return normalized;
  }

  static String normalizeDonorType(String? donorType) {
    final value = (donorType ?? '').trim().toLowerCase();
    if (value.isEmpty) return '';

    if (value == 'first-time' || value == 'first time') {
      return 'first_time';
    }

    if (value == 'occasional') {
      return 'occasional';
    }

    if (value == 'regular') {
      return 'regular';
    }

    return value;
  }

  /// Kino-convert ang backend `donorType` papunta sa DISPLAY form na
  /// ginagamit ng app ('First Time', 'Occasional', 'Regular') — para
  /// laging tugma sa dropdown ng Edit Profile at sa header badge.
  static String donorTypeForDisplay(String? donorType) {
    switch (normalizeDonorType(donorType)) {
      case 'first_time':
        return 'First Time';
      case 'occasional':
        return 'Occasional';
      case 'regular':
        return 'Regular';
      default:
        return (donorType ?? '').trim();
    }
  }

  static String normalizeMobileNumber(String? mobileNumber) {
    final digits = (mobileNumber ?? '').replaceAll(RegExp(r'\D'), '');

    if (digits.isEmpty) return '';

    if (digits.startsWith('63') && digits.length == 12) {
      return '0${digits.substring(2)}';
    }

    if (digits.startsWith('0') && digits.length == 11) {
      return digits;
    }

    if (digits.length == 10 && digits.startsWith('9')) {
      return '0$digits';
    }

    return digits;
  }

  static String formatDateForApi(DateTime? date) {
    if (date == null) return '';

    final year = date.year.toString();
    final month = date.month.toString().padLeft(2, '0');
    final day = date.day.toString().padLeft(2, '0');

    return '$year-$month-$day';
  }

  static String toApiDate(String? date) {
    final trimmed = (date ?? '').trim();
    if (trimmed.isEmpty) return '';

    final ymd = RegExp(r'^(\d{4})-(\d{2})-(\d{2})$').firstMatch(trimmed);
    if (ymd != null) return trimmed;

    final mdy = RegExp(r'^(\d{1,2})/(\d{1,2})/(\d{4})$').firstMatch(trimmed);
    if (mdy != null) {
      final month = mdy.group(1)!.padLeft(2, '0');
      final day = mdy.group(2)!.padLeft(2, '0');
      final year = mdy.group(3)!;
      return '$year-$month-$day';
    }

    final parsed = DateTime.tryParse(trimmed);
    if (parsed != null) {
      return formatDateForApi(parsed);
    }

    return trimmed;
  }

  static String buildFullName({
    required String firstName,
    required String lastName,
    String middleName = '',
    String nameSuffix = '',
  }) {
    return [firstName, middleName, lastName, nameSuffix]
        .map((p) => p.trim())
        .where((p) => p.isNotEmpty)
        .join(' ');
  }

  static Map<String, dynamic> buildProfilePayload({
    required String firstName,
    required String lastName,
    String middleName = '',
    String nameSuffix = '',
    required String dateOfBirth,
    required String gender,
    required String mobileNumber,
    required String region,
    required String province,
    required String municipality,
    required String barangay,
  }) {
    return {
      'firstName': firstName.trim(),
      'lastName': lastName.trim(),
      'middleName': middleName.trim(),
      'nameSuffix': nameSuffix.trim(),
      'fullName': buildFullName(
        firstName: firstName,
        lastName: lastName,
        middleName: middleName,
        nameSuffix: nameSuffix,
      ),
      'dateOfBirth': dateOfBirth,
      'gender': normalizeGender(gender),
      'mobileNumber': normalizeMobileNumber(mobileNumber),
      'region': region.trim(),
      'province': province.trim(),
      'municipality': municipality.trim(),
      'barangay': barangay.trim(),
    };
  }

  static Map<String, dynamic> buildDonorPayload({
    String? bloodType,
    String? donorType,
    String? lastDonationDate,
  }) {
    final payload = <String, dynamic>{};

    if (bloodType != null && bloodType.trim().isNotEmpty) {
      payload['bloodType'] = bloodType.trim();
    }

    final normalizedDonorType = normalizeDonorType(donorType);
    if (normalizedDonorType.isNotEmpty) {
      payload['donorType'] = normalizedDonorType;
    }

    final normalizedLastDonationDate = toApiDate(lastDonationDate);
    if (normalizedLastDonationDate.isNotEmpty) {
      payload['lastDonationDate'] = normalizedLastDonationDate;
    }

    return payload;
  }

  static Future<UserCredential> createFirebaseUser({
    required String email,
    required String password,
  }) async {
    return FirebaseAuth.instance.createUserWithEmailAndPassword(
      email: email.trim(),
      password: password,
    );
  }

  static Future<Map<String, dynamic>> createUserProfile(
    Map<String, dynamic> payload,
  ) async {
    final response = await ApiClient().post('/users/profile', payload);
    return Map<String, dynamic>.from(response['data'] ?? response);
  }

  static Future<Map<String, dynamic>> submitDonorProfile(
    Map<String, dynamic> payload,
  ) async {
    final response = await ApiClient().post('/donors', payload);
    return Map<String, dynamic>.from(response['data'] ?? response);
  }

  /// Sinesenyasan ang backend na TAPOS na ang registration nang walang donor
  /// info (Skip for Now). Ang backend lang ang magpapasya kung may "incomplete
  /// application" notification na ipapadala — guardado sa donorStatus kaya
  /// isang beses lang ito mag-fi-fire. Best-effort: hindi ito makakaabala sa
  /// paglipat papuntang dashboard kung mabigo ang tawag.
  static Future<void> finishApplicationSkipped() async {
    try {
      await ApiClient().post('/users/finish-application', {'donorSkipped': true});
    } catch (_) {
      // Intentionally ignored — the notification is best-effort.
    }
  }

  static Future<Map<String, dynamic>> getDonorProfile() async {
    final response = await ApiClient().get('/donors/profile');
    return Map<String, dynamic>.from(response['data'] ?? response);
  }

  static Future<Map<String, dynamic>> submitDonorProfileResilient(
    Map<String, dynamic> payload,
  ) async {
    try {
      return await submitDonorProfile(payload);
    } catch (error) {
      if (isProfileExistsError(error)) {
        return await getDonorProfile();
      }
      rethrow;
    }
  }

  static Future<Map<String, dynamic>> updateUserProfile(
    Map<String, dynamic> payload,
  ) async {
    final response = await ApiClient().put('/users/profile', payload);
    return Map<String, dynamic>.from(response['data'] ?? response);
  }

  /// Kinukuha ang kasalukuyang `donorStatus` ng naka-log-in na user (kung
  /// may profile na). Ginagamit para ma-iwasang ma-overwrite ang isang
  /// umiiral nang verified account ng data mula sa registration flow.
  static Future<String?> getUserDonorStatus() async {
    final response = await ApiClient().get('/users/profile');
    final data = Map<String, dynamic>.from(response['data'] ?? response);
    return data['donorStatus'] as String?;
  }

  static Future<Map<String, dynamic>> updateDonorProfile(
    Map<String, dynamic> payload,
  ) async {
    final response = await ApiClient().put('/donors/profile', payload);
    return Map<String, dynamic>.from(response['data'] ?? response);
  }

  static bool isProfileExistsError(Object error) {
    return error.toString().toLowerCase().contains('already exists');
  }

  static bool isNotFoundError(Object error) {
    return error.toString().toLowerCase().contains('not found');
  }

  static Future<Map<String, dynamic>> createOrUpdateUserProfile(
    Map<String, dynamic> payload,
  ) async {
    try {
      return await createUserProfile(payload);
    } catch (error) {
      if (isProfileExistsError(error)) {
        return await updateUserProfile(payload);
      }
      rethrow;
    }
  }

  static Future<Map<String, dynamic>> submitOrUpdateDonorProfile(
    Map<String, dynamic> payload,
  ) async {
    try {
      return await updateDonorProfile(payload);
    } catch (error) {
      if (isNotFoundError(error)) {
        return await submitDonorProfile(payload);
      }
      rethrow;
    }
  }

  // --- ACCOUNT LINKING (manual -> linked) ---------------------------------
  // Ang mga endpoint sa ibaba ay idinisenyong PUBLIC (walang Firebase token)
  // dahil tinatawag ang mga ito bago pa ma-authenticate ang registrant. Kaya
  // direktang gumagamit tayo ng http sa halip na ApiClient (na nangangailangan
  // ng naka-log-in na user).

  static const String _publicBaseUrl = ApiClient.host;

  /// Referral code typed on the sign-up form, sent once with the new profile.
  static String? pendingReferralCode;

  static final _referralFormat = RegExp(r'^VL-[0-9A-F]{6}$');

  static bool isReferralCodeFormat(String code) =>
      _referralFormat.hasMatch(code.trim().toUpperCase());

  /// True when the referral code belongs to an existing donor.
  static Future<bool> checkReferralCode(String code) async {
    final uri = Uri.parse(
      '$_publicBaseUrl/api/v1/auth/referral-code?code=${Uri.encodeQueryComponent(code.trim().toUpperCase())}',
    );
    final response = await http.get(uri).timeout(ApiClient.requestTimeout);
    final data = jsonDecode(response.body) as Map<String, dynamic>;
    return (data['data']?['valid'] as bool?) ?? false;
  }

  /// Sinusuri kung may umiiral nang account na may parehong email. Tinatawag
  /// ito sa unang hakbang pa lang ng registration para maagang ma-block ang
  /// paggamit ng email na ginamit na (one email per account).
  static Future<bool> checkEmailExists(String email) async {
    final uri = Uri.parse(
      '$_publicBaseUrl/api/v1/auth/email-exists?email=${Uri.encodeQueryComponent(email)}',
    );

    final response = await http.get(uri);
    final data = jsonDecode(response.body) as Map<String, dynamic>;

    return (data['data']?['exists'] as bool?) ?? false;
  }

  /// Kinukumpirma kung ang firstName/lastName/middleName + mobile + DOB ay
  /// tumutugma sa isang umiiral nang MANUAL account. Ibinabalik ang
  /// `{ matched, candidate }`.
  static Future<Map<String, dynamic>> checkDonorLink({
    required String firstName,
    required String lastName,
    String middleName = '',
    String nameSuffix = '',
    required String mobileNumber,
    required String dateOfBirth,
  }) async {
    final response = await http.post(
      Uri.parse('$_publicBaseUrl/api/v1/account-link/check'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'firstName': firstName,
        'lastName': lastName,
        'middleName': middleName,
        'nameSuffix': nameSuffix,
        'mobileNumber': mobileNumber,
        'dateOfBirth': dateOfBirth,
      }),
    );

    if (response.statusCode < 200 || response.statusCode >= 300) {
      final data = jsonDecode(response.body) as Map<String, dynamic>;
      throw Exception(data['message'] ?? 'Unable to check donor record.');
    }

    final data = jsonDecode(response.body) as Map<String, dynamic>;
    return Map<String, dynamic>.from(data['data'] ?? {});
  }

  /// Texts a verification code to the mobile number saved on the matched
  /// staff-made record. Returns `{ sentTo, resendAfterSeconds }`; `sentTo` is
  /// the masked number.
  static Future<Map<String, dynamic>> sendLinkOtp({
    required String firstName,
    required String lastName,
    String middleName = '',
    String nameSuffix = '',
    required String mobileNumber,
    required String dateOfBirth,
  }) async {
    final response = await http.post(
      Uri.parse('$_publicBaseUrl/api/v1/account-link/send-otp'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'firstName': firstName,
        'lastName': lastName,
        'middleName': middleName,
        'nameSuffix': nameSuffix,
        'mobileNumber': mobileNumber,
        'dateOfBirth': dateOfBirth,
      }),
    );

    final data = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw Exception(data['message'] ?? 'Unable to send the code.');
    }
    return Map<String, dynamic>.from(data['data'] ?? {});
  }

  /// Ikinokonekta ang email + password ng registrant sa natuklasang MANUAL
  /// account (ginagawang Firebase Auth user na may uid = ML-... at ina-update
  /// ang registrationType sa 'linked'). [otp] is the texted verification code.
  static Future<Map<String, dynamic>> linkDonorAccount({
    required String email,
    required String password,
    required String firstName,
    required String lastName,
    String middleName = '',
    String nameSuffix = '',
    required String mobileNumber,
    required String dateOfBirth,
    required String otp,
  }) async {
    final response = await http.post(
      Uri.parse('$_publicBaseUrl/api/v1/account-link/link'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'email': email,
        'password': password,
        'firstName': firstName,
        'lastName': lastName,
        'middleName': middleName,
        'nameSuffix': nameSuffix,
        'mobileNumber': mobileNumber,
        'dateOfBirth': dateOfBirth,
        'otp': otp,
      }),
    );

    if (response.statusCode < 200 || response.statusCode >= 300) {
      final data = jsonDecode(response.body) as Map<String, dynamic>;
      throw Exception(data['message'] ?? 'Unable to link account.');
    }

    final data = jsonDecode(response.body) as Map<String, dynamic>;
    return Map<String, dynamic>.from(data['data'] ?? {});
  }

  /// Ini-uugnay ang Google-signed-in registrant sa isang tumugmang MANUAL
  /// record (sign-up flow). Nagbabalik ng `{ uid, customToken }` para i-link
  /// ng client ang Google provider sa ML-... uid.
  static Future<Map<String, dynamic>> linkGoogleAccount({
    required String firebaseToken,
    required String firstName,
    required String lastName,
    String middleName = '',
    String nameSuffix = '',
    required String mobileNumber,
    required String dateOfBirth,
    required String otp,
  }) async {
    final response = await http.post(
      Uri.parse('$_publicBaseUrl/api/v1/account-link/google-link'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'firebaseToken': firebaseToken,
        'firstName': firstName,
        'lastName': lastName,
        'middleName': middleName,
        'nameSuffix': nameSuffix,
        'mobileNumber': mobileNumber,
        'dateOfBirth': dateOfBirth,
        'otp': otp,
      }),
    );

    if (response.statusCode < 200 || response.statusCode >= 300) {
      final data = jsonDecode(response.body) as Map<String, dynamic>;
      throw Exception(data['message'] ?? 'Unable to link your donor record.');
    }

    final data = jsonDecode(response.body) as Map<String, dynamic>;
    return Map<String, dynamic>.from(data['data'] ?? {});
  }

  /// Seamless: ini-uugnay ang Google login sa umiiral nang email+password
  /// account na may parehong email (login flow). Nagbabalik ng
  /// `{ uid, customToken }`.
  static Future<Map<String, dynamic>> linkGoogleLogin({
    required String googleIdToken,
    required String email,
  }) async {
    final response = await http.post(
      Uri.parse('$_publicBaseUrl/api/v1/account-link/google-link-login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'googleIdToken': googleIdToken,
        'email': email,
      }),
    );

    if (response.statusCode < 200 || response.statusCode >= 300) {
      final data = jsonDecode(response.body) as Map<String, dynamic>;
      throw Exception(data['message'] ?? 'Unable to link your account to Google.');
    }

    final data = jsonDecode(response.body) as Map<String, dynamic>;
    return Map<String, dynamic>.from(data['data'] ?? {});
  }
}
