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
  // Header badge (yung pill sa tabi ng pangalan, para sa non-verified
  // states lang — may sarili nang widget ang verified states)
  final String headerBadgeLabel;
  final IconData headerBadgeIcon;
  final Color headerBadgeBg;
  final Color headerBadgeFg;

  // Ang ikatlong pill sa verified states ("Eligible" / "Not Yet
  // Eligible") — nagbabago depende kung eligible na nga ba talaga ang
  // donor, hindi lang basta "Eligible" palagi.
  final String eligibilityPillLabel;
  final Color eligibilityPillBg;
  final Color eligibilityPillFg;

  // Munting dot/icon na naka-overlay sa ibabang-kanan ng avatar
  final IconData avatarDotIcon;
  final Color avatarDotColor;

  // Ang malaking status banner (icon + title + message + button)
  final IconData bannerIcon;
  final Color bannerIconBg;
  final Color bannerIconColor;
  final Color bannerBorderColor;
  final Color bannerTitleColor;
  final String bannerTitle;
  final String bannerMessage;
  final String bannerButtonLabel;
  final IconData bannerButtonIcon;

  // Donation history section (para sa mga estadong walang stats pa)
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
    historyLinkLabel: 'Edit and Resubmit',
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
    historyLinkLabel: 'Continue Profile Setup',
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
    historyLinkLabel: 'View Application',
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
    bannerButtonIcon: Icons.fact_check_outlined,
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