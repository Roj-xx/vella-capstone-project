import 'package:flutter/material.dart';

/// Ang 6 posibleng estado ng donor profile — kung ano man ang i-set ng
/// admin sa backend, dito lang dapat naka-map. Frontend lang ang trabaho
/// dito: i-render nang tama ang tamang estado, hindi magpasya kung ano
/// ang dapat na estado ng isang user.
enum DonorStatus {
  rejected,
  incompleteProfile,
  pendingVerification,
  verifiedIneligible,
  verifiedEligible,
  verifiedFirstTime,
}

/// Lahat ng static na content (text, icon, kulay) na naka-depende sa
/// `DonorStatus`. Dynamic na values (blood type, donation count, dates)
/// ay hiwalay na pinapasa ng caller — dito lang ang mga bagay na palaging
/// pareho para sa isang partikular na status.
class DonorStatusContent {
  final String headerBadgeLabel;
  final IconData headerBadgeIcon;
  final Color headerBadgeBg;
  final Color headerBadgeFg;

  final String eligibilityPillLabel;
  final Color eligibilityPillBg;
  final Color eligibilityPillFg;

  final IconData avatarDotIcon;
  final Color avatarDotColor;

  final IconData bannerIcon;
  final Color bannerIconBg;
  final Color bannerIconColor;
  final Color bannerBorderColor;
  final Color bannerTitleColor;
  final String bannerTitle;
  final String bannerMessage;
  final String bannerButtonLabel;
  final IconData bannerButtonIcon;

  final String historyEmptyMessage;
  final String historyLinkLabel;

  const DonorStatusContent({
    required this.headerBadgeLabel,
    required this.headerBadgeIcon,
    required this.headerBadgeBg,
    required this.headerBadgeFg,
    required this.eligibilityPillLabel,
    required this.eligibilityPillBg,
    required this.eligibilityPillFg,
    required this.avatarDotIcon,
    required this.avatarDotColor,
    required this.bannerIcon,
    required this.bannerIconBg,
    required this.bannerIconColor,
    required this.bannerBorderColor,
    required this.bannerTitleColor,
    required this.bannerTitle,
    required this.bannerMessage,
    required this.bannerButtonLabel,
    required this.bannerButtonIcon,
    required this.historyEmptyMessage,
    required this.historyLinkLabel,
  });
}

/// `true` para sa 3 estadong "verified" (may donor card na, kaya iba ang
/// header badge nila — blood type + donor type + eligibility pills sa
/// halip na isang warning/status pill).
bool isVerifiedStatus(DonorStatus status) {
  return status == DonorStatus.verifiedIneligible ||
      status == DonorStatus.verifiedEligible ||
      status == DonorStatus.verifiedFirstTime;
}

/// `true` kung eligible na ngayon ang donor (verifiedEligible o
/// verifiedFirstTime) — ginagamit para sa "Eligible Now" badge sa
/// donation history.
bool isCurrentlyEligible(DonorStatus status) {
  return status == DonorStatus.verifiedEligible ||
      status == DonorStatus.verifiedFirstTime;
}

/// `true` para sa mga donor na maaaring sumali sa donation drive — lahat
/// ng donor status (verified, incomplete, rejected, pending) maliban sa
/// suspended. Blood requests ay verified-only.
bool canJoinDonationDrive(DonorStatus status) {
  return isVerifiedStatus(status) ||
      status == DonorStatus.incompleteProfile ||
      status == DonorStatus.rejected ||
      status == DonorStatus.pendingVerification;
}

/// Kino-convert ang `lastDonationDate` (format na `MM/DD/YYYY` o
/// `YYYY-MM-DD`) papunta sa `DateTime`. `null` kapag walang invalid/empty.
DateTime? parseDonationDate(String? raw) {
  final value = (raw ?? '').trim();
  if (value.isEmpty) return null;

  final mdy = RegExp(r'^(\d{1,2})/(\d{1,2})/(\d{4})$').firstMatch(value);
  if (mdy != null) {
    final month = int.tryParse(mdy.group(1)!);
    final day = int.tryParse(mdy.group(2)!);
    final year = int.tryParse(mdy.group(3)!);
    if (month != null && day != null && year != null) {
      return DateTime(year, month, day);
    }
    return null;
  }

  return DateTime.tryParse(value);
}

/// Ipinapakita ang petsa bilang `Mon DD, YYYY` (hal. `Feb 15, 2026`) — ang
/// parehong format na ginagamit sa donation history at profile preview.
///
/// Dito nakatira ang canonical implementation para hindi na mag-drift ang
/// dalawang screen (unclear kung aling petsa ang ipinapakita).
String formatDonationMonthDay(DateTime date) {
  const abbreviated = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return '${abbreviated[date.month - 1]} ${date.day}, ${date.year}';
}

/// Ang petsa kung kailan muling magiging eligible ang isang verified
/// donor — 3 buwan pagkatapos ng huling donasyon. `null` kapag wala pang
/// record ng donasyon (i.e., first-time donor pa lang).
///
/// Kinukwenta lang sa frontend mula sa `lastDonationDate` dahil wala nang
/// hiwalay na "next eligible date" field sa database.
DateTime? nextEligibleDateFrom(String? lastDonationDate) {
  final last = parseDonationDate(lastDonationDate);
  if (last == null) return null;
  return DateTime(last.year, last.month + 3, last.day);
}

/// `true` kung nakalipas na ang 3-buwan recovery period simula ng huling
/// donasyon (i.e., qualified na ulit mag-donate).
bool isCurrentlyEligibleFrom(String? lastDonationDate) {
  final next = nextEligibleDateFrom(lastDonationDate);
  if (next == null) return false;

  final now = DateTime.now();
  final today = DateTime(now.year, now.month, now.day);
  return !today.isBefore(next);
}

/// `true` kung pwede mag-donate ang donor (blood type `donorBloodType`)
/// sa recipient na may `recipientBloodType`.
///
/// TANDAAN: batay sa napiling product rule, ang pag-join sa blood request
/// ay EXACT MATCH lang — ang donor ay makakapag-join lang kung KAPAREHO
/// ang blood type nila ng hinihingi ng request (B+ donor -> B+ request
/// lang). Hindi na sinusundan ang standard RBC compatibility table na
/// nagpapahintulot sa B+ na mag-donate sa AB+.
bool canDonateBloodType({
  required String? donorBloodType,
  required String recipientBloodType,
}) {
  final donor = (donorBloodType ?? '').toUpperCase().trim();
  final recipient = recipientBloodType.toUpperCase().trim();
  return donor.isNotEmpty && donor == recipient;
}

/// Ang mga babasahing opsyon sa blood type dropdown — kasama ang
/// 'Unknown' na nagsasalin sa `not_available` sa API.
const List<String> bloodTypeDisplayOptions = [
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
  'Unknown',
];

/// Ipinapakita ang blood type mula sa API value para sa UI. Ang
/// `not_available` (at empty/null) ay ipinapakita bilang 'Unknown'.
String displayBloodType(String? bloodType) {
  final value = (bloodType ?? '').trim();
  if (value.isEmpty || value == 'not_available') return 'Unknown';
  return value;
}

/// Isinasalin ang UI display value pabalik sa API value. Ang 'Unknown'
/// (or 'unknown') ay nagiging `not_available` — tinatanggap ng backend.
/// Ang empty/null (wala talagang napiling blood type, e.g. ni-skip ang
/// donor profile step) ay nananatiling empty para hindi ito maisama sa
/// payload at manatiling INCOMPLETE ang account.
String normalizeBloodTypeToApi(String? displayValue) {
  final value = (displayValue ?? '').trim();
  if (value.isEmpty) return '';
  if (value == 'Unknown' || value == 'unknown') {
    return 'not_available';
  }
  return value;
}

const Map<DonorStatus, DonorStatusContent> donorStatusContentMap = {
  DonorStatus.rejected: DonorStatusContent(
    headerBadgeLabel: 'Needs Correction',
    headerBadgeIcon: Icons.cancel_outlined,
    headerBadgeBg: Color(0xFFFFE0E0),
    headerBadgeFg: Color(0xFFB42318),
    eligibilityPillLabel: '',
    eligibilityPillBg: Colors.transparent,
    eligibilityPillFg: Colors.transparent,
    avatarDotIcon: Icons.close_rounded,
    avatarDotColor: Color(0xFFD92D20),
    bannerIcon: Icons.error_outline_rounded,
    bannerIconBg: Color(0xFFFFE0E0),
    bannerIconColor: Color(0xFFD92D20),
    bannerBorderColor: Color(0xFFFFB4B4),
    bannerTitleColor: Color(0xFF101828),
    bannerTitle: 'Application Needs Correction',
    bannerMessage:
        "Your application needs to be updated. Review the administrator's remarks and resubmit your application.",
    bannerButtonLabel: 'Edit and Resubmit',
    bannerButtonIcon: Icons.edit_outlined,
    historyEmptyMessage:
        'Update your donor application to complete verification and access your donation history.',
    historyLinkLabel: '',
  ),
  DonorStatus.incompleteProfile: DonorStatusContent(
    headerBadgeLabel: 'Incomplete Profile',
    headerBadgeIcon: Icons.warning_amber_rounded,
    headerBadgeBg: Color(0xFFFFEBD1),
    headerBadgeFg: Color(0xFFB54708),
    eligibilityPillLabel: '',
    eligibilityPillBg: Colors.transparent,
    eligibilityPillFg: Colors.transparent,
    avatarDotIcon: Icons.warning_amber_rounded,
    avatarDotColor: Color(0xFFF79009),
    bannerIcon: Icons.badge_outlined,
    bannerIconBg: Color(0xFFFFEBD1),
    bannerIconColor: Color(0xFFF79009),
    bannerBorderColor: Color(0xFFFED8A8),
    bannerTitleColor: Color(0xFF101828),
    bannerTitle: 'Complete Your Donor Profile',
    bannerMessage:
        'Complete your donor profile to submit your application for verification and become eligible to participate in blood donation drives.',
    bannerButtonLabel: 'Continue Profile Setup',
    bannerButtonIcon: Icons.arrow_forward_rounded,
    historyEmptyMessage:
        'Complete your donor profile to access your donation history after verification.',
    historyLinkLabel: '',
  ),
  DonorStatus.pendingVerification: DonorStatusContent(
    headerBadgeLabel: 'Pending Verification',
    headerBadgeIcon: Icons.access_time_rounded,
    headerBadgeBg: Color(0xFFFFF3D6),
    headerBadgeFg: Color(0xFFB54708),
    eligibilityPillLabel: '',
    eligibilityPillBg: Colors.transparent,
    eligibilityPillFg: Colors.transparent,
    avatarDotIcon: Icons.access_time_rounded,
    avatarDotColor: Color(0xFFF79009),
    bannerIcon: Icons.assignment_outlined,
    bannerIconBg: Color(0xFFFFF3D6),
    bannerIconColor: Color(0xFFF79009),
    bannerBorderColor: Color(0xFFFED8A8),
    bannerTitleColor: Color(0xFF101828),
    bannerTitle: 'Your Application is Under Review',
    bannerMessage:
        "Your donor application is currently being reviewed by the admin. We'll notify you once the verification process is complete.",
    bannerButtonLabel: 'View Application',
    bannerButtonIcon: Icons.visibility_outlined,
    historyEmptyMessage:
        'Your donation history will be available once your application is approved and your donation records have been verified.',
    historyLinkLabel: '',
  ),
  DonorStatus.verifiedIneligible: DonorStatusContent(
    headerBadgeLabel: 'Eligible',
    headerBadgeIcon: Icons.check_circle_outline,
    headerBadgeBg: Color(0xFFD1FADF),
    headerBadgeFg: Color(0xFF027A48),
    eligibilityPillLabel: 'Not Yet Eligible',
    eligibilityPillBg: Color(0xFFFFF3D6),
    eligibilityPillFg: Color(0xFFB54708),
    avatarDotIcon: Icons.check_rounded,
    avatarDotColor: Color(0xFF12B76A),
    bannerIcon: Icons.restore_rounded,
    bannerIconBg: Color(0xFFFFEBD1),
    bannerIconColor: Color(0xFFF79009),
    bannerBorderColor: Color(0xFFFED8A8),
    bannerTitleColor: Color(0xFF101828),
    bannerTitle: 'Not Yet Eligible to Donate',
    bannerMessage:
        "You're currently in the required recovery period. You'll be eligible to donate again once the recommended interval has passed.",
    bannerButtonLabel: 'View Eligibility Details',
    bannerButtonIcon: Icons.history_rounded,
    historyEmptyMessage: '',
    historyLinkLabel: 'View Complete History',
  ),
  DonorStatus.verifiedEligible: DonorStatusContent(
    headerBadgeLabel: 'Eligible',
    headerBadgeIcon: Icons.check_circle_outline,
    headerBadgeBg: Color(0xFFD1FADF),
    headerBadgeFg: Color(0xFF027A48),
    eligibilityPillLabel: 'Eligible',
    eligibilityPillBg: Color(0xFFD1FADF),
    eligibilityPillFg: Color(0xFF027A48),
    avatarDotIcon: Icons.check_rounded,
    avatarDotColor: Color(0xFF12B76A),
    bannerIcon: Icons.check_circle_outline,
    bannerIconBg: Color(0xFFD1FADF),
    bannerIconColor: Color(0xFF12B76A),
    bannerBorderColor: Color(0xFFA6F4C5),
    bannerTitleColor: Color(0xFF101828),
    bannerTitle: 'You are Eligible to Donate',
    bannerMessage:
        'You are eligible to donate blood. Browse available donation drives and register for your next lifesaving donation.',
    bannerButtonLabel: 'Find Donation Drives',
    bannerButtonIcon: Icons.search_rounded,
    historyEmptyMessage: '',
    historyLinkLabel: 'View Complete History',
  ),
  DonorStatus.verifiedFirstTime: DonorStatusContent(
    headerBadgeLabel: 'Eligible',
    headerBadgeIcon: Icons.check_circle_outline,
    headerBadgeBg: Color(0xFFD1FADF),
    headerBadgeFg: Color(0xFF027A48),
    eligibilityPillLabel: 'Eligible',
    eligibilityPillBg: Color(0xFFD1FADF),
    eligibilityPillFg: Color(0xFF027A48),
    avatarDotIcon: Icons.check_rounded,
    avatarDotColor: Color(0xFF12B76A),
    bannerIcon: Icons.calendar_today_rounded,
    bannerIconBg: Color(0xFFD1FADF),
    bannerIconColor: Color(0xFF12B76A),
    bannerBorderColor: Color(0xFFA6F4C5),
    bannerTitleColor: Color(0xFF101828),
    bannerTitle: 'Start Your Donation Journey',
    bannerMessage:
        "You haven't made your first blood donation yet. Join an upcoming donation drive and begin making a lifesaving impact.",
    bannerButtonLabel: 'Find Donation Drives',
    bannerButtonIcon: Icons.search_rounded,
    historyEmptyMessage:
        'Your verified donation history will appear here after your first successful blood donation.',
    historyLinkLabel: 'Donate Now',
  ),
};