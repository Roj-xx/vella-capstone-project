import 'package:firebase_auth/firebase_auth.dart';

import '../widgets/profile/donor_status.dart';
import 'api_client.dart';
import 'registration_service.dart';
import 'user_session.dart';

/// Hinahawakan ang session lifecycle sa buong app:
///   - pag-alam kung may aktibong login pa (auth restore)
///   - pag-load ng totoong user/donor data + `DonorStatus` mula sa API
///   - totoong pag-logout (Firebase `signOut` + pag-clear ng session)
///
/// Bago ito, walang auth-restore kaya kahit log-in na, ibabalik pa rin sa
/// onboarding; at ang logout button ay hindi talaga nagsi-sign out — iyon
/// ang dahilan kung bakit ang isang aktibong account ay nage-edit pa rin
/// ng profile nito sa registration flow kahit "naka-logout" na raw.
class AuthService {
  /// `true` kung may aktibong Firebase session (persisted sa web/device).
  static Future<bool> isSignedIn() async {
    if (FirebaseAuth.instance.currentUser != null) return true;

    try {
      // Hintayin ang async restore ng persisted session (lalo sa web).
      final user = await FirebaseAuth
          .instance
          .authStateChanges()
          .first
          .timeout(const Duration(seconds: 3));
      return user != null;
    } catch (_) {
      return false;
    }
  }

  /// Kino-convert ang backend `donorStatus` string papunta sa app's
  /// `DonorStatus` enum. Ito ang nagdidikta kung anong notification ang
  /// ipapakita sa dashboard:
  ///   - `verified`  -> wala nang "under review"/"incomplete" notif
  ///   - `pending`   -> "Application Under Review" notif
  ///   - `incomplete`-> "Complete Your Profile" notif
  ///   - `rejected`  -> correction notif
  static DonorStatus donorStatusFromApi(
    String? value, {
    String? lastDonationDate,
  }) {
    switch ((value ?? '').trim().toLowerCase()) {
      case 'pending':
        return DonorStatus.pendingVerification;
      case 'rejected':
        return DonorStatus.rejected;
      case 'verified':
        // Walang donation record pa -> first-time donor.
        if (nextEligibleDateFrom(lastDonationDate) == null) {
          return DonorStatus.verifiedFirstTime;
        }
        // Nakalipas na ba ang 3-buwan recovery simula huling donasyon?
        return isCurrentlyEligibleFrom(lastDonationDate)
            ? DonorStatus.verifiedEligible
            : DonorStatus.verifiedIneligible;
      case 'incomplete':
      default:
        return DonorStatus.incompleteProfile;
    }
  }

  /// Kinukuha ang profile ng naka-log-in na user galing sa API at
  /// inilalagay sa `UserSession` (kabilang ang tamang `donorStatus`).
  ///
  /// Bumubuo ng [VellaUser] na may:
  ///   - `bloodType`/`donorType`/`lastDonationDate` galing sa donor doc
  ///   - `isVerified` kung verified ang donor
  static Future<void> restoreSession() async {
    final response = await ApiClient().get('/users/profile');
    final data = Map<String, dynamic>.from(response['data'] ?? response);
    final profile = Map<String, dynamic>.from(
      data['profile'] as Map? ?? const <String, dynamic>{},
    );

    Map<String, dynamic> donor = const <String, dynamic>{};
    try {
      final donorResponse = await ApiClient().get('/donors/profile');
      donor = Map<String, dynamic>.from(
        donorResponse['data'] ?? donorResponse,
      );
    } catch (_) {
      // Wala pang donor doc (hal. incomplete) — normal lang, huwag i-error.
    }

    // Bilang ng lahat ng donation records ng donor (verified man o
    // deferred), galing sa stats endpoint — para sa profile summary.
    int totalDonations = 0;
    try {
      final statsResponse = await ApiClient().get('/users/me/stats');
      final stats = Map<String, dynamic>.from(
        statsResponse['data'] ?? statsResponse,
      );
      totalDonations = (stats['totalDonations'] as num?)?.toInt() ?? 0;
    } catch (_) {
      // Optional lang — huwag i-abort ang session restore kung fail.
    }

    final status = donorStatusFromApi(
      data['donorStatus'] as String?,
      lastDonationDate: donor['lastDonationDate'] as String?,
    );

    final addressParts = <String>[
      if ((profile['barangay'] as String? ?? '').trim().isNotEmpty)
        profile['barangay'] as String,
      if ((profile['municipality'] as String? ?? '').trim().isNotEmpty)
        profile['municipality'] as String,
      if ((profile['province'] as String? ?? '').trim().isNotEmpty)
        profile['province'] as String,
    ];

    final displayLastDonationDate =
        _formatDisplayDate(donor['lastDonationDate'] as String?);

    final submittedAt = _submittedDateDisplay(donor['submittedAt']);

    UserSession().currentUser = VellaUser(
      firstName: profile['firstName'] as String? ?? '',
      lastName: profile['lastName'] as String? ?? '',
      middleName: profile['middleName'] as String? ?? '',
      nameSuffix: profile['nameSuffix'] as String? ?? '',
      name: RegistrationService.buildFullName(
        firstName: profile['firstName'] as String? ?? '',
        lastName: profile['lastName'] as String? ?? '',
        middleName: profile['middleName'] as String? ?? '',
        nameSuffix: profile['nameSuffix'] as String? ?? '',
      ),
      imageUrl: profile['profileImage'] as String? ?? '',
      bloodType: donor['bloodType'] as String? ?? '',
      gender: profile['gender'] as String? ?? '',
      birthdate: profile['dateOfBirth'] as String? ?? '',
      dateOfBirthVerified:
          VellaUser.parseDateOfBirthVerified(profile['dateOfBirthVerified']),
      mobileNumber: profile['mobileNumber'] as String? ?? '',
      address: addressParts.join(', '),
      donorType: RegistrationService.donorTypeForDisplay(
        donor['donorType'] as String? ?? '',
      ),
      lastDonationDate: donor['lastDonationDate'] as String? ?? '',
      lastDonated: displayLastDonationDate,
      applicationSubmittedDate: submittedAt,
      donationCount: totalDonations,
      donorId: donor['donorId'] as String? ?? '',
      region: profile['region'] as String? ?? '',
      province: profile['province'] as String? ?? '',
      municipality: profile['municipality'] as String? ?? '',
      barangay: profile['barangay'] as String? ?? '',
      role: data['role'] as String? ?? 'mobile_user',
      isVerified: isVerifiedStatus(status),
    );

    UserSession().donorStatus = status;
  }

  /// Kino-convert ang API `lastDonationDate` (e.g. `YYYY-MM-DD`) papunta
  /// sa display na "Mon DD, YYYY". 'Never' kung wala pang record.
  static String _formatDisplayDate(String? lastDonationDate) {
    final parsed = parseDonationDate(lastDonationDate);
    if (parsed == null) return 'Never';
    const abbreviated = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return '${abbreviated[parsed.month - 1]}. ${parsed.day}, ${parsed.year}';
  }

  /// Kino-convert ang Firestore `submittedAt` timestamp (dumarating sa API
  /// bilang `{ "_seconds": ..., "_nanoseconds": ... }`, o `null` kapag
  /// hindi pa naisumite) papunta sa "Mon DD, YYYY". Empty kung wala.
  static String _submittedDateDisplay(Object? submittedAt) {
    if (submittedAt is Map) {
      final seconds = submittedAt['_seconds'];
      if (seconds is num) {
        final date =
            DateTime.fromMillisecondsSinceEpoch((seconds * 1000).round());
        const abbreviated = [
          'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
          'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
        ];
        return '${abbreviated[date.month - 1]}. ${date.day}, ${date.year}';
      }
    }
    return '';
  }

  /// Totoong logout: inaalis ang Firebase session at nire-reset ang local
  /// `UserSession` para hindi na ma-reach ang dashboard nang di-intended.
  static Future<void> signOut() async {
    await FirebaseAuth.instance.signOut();
    UserSession().clear();
  }
}