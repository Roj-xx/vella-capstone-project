// lib/widgets/history/donation_history_launcher.dart
//
// SHARED na desisyon-maker kung alin sa DALAWANG magkaibang "Donation
// History" screen ang dapat ipakita:
//   - `NoDonationHistoryScreen` (empty state — "Your history will
//     appear here", Join a Donation Drive / View Active Requests)
//   - `DonationHistoryScreen`   (buong year-timeline na may stats card,
//     search, at sort — para sa mga donor na may aktwal nang record)
//
// Parehong panuntunan ito ng `DonationHistoryCard._showsStats` sa
// Profile Screen (`widgets/profile/donation_history_card.dart`), para
// laging magkatugma ang tatlong lugar na ito (Dashboard Home, Profile
// Screen, at ang card mismo) — hindi na kailangang i-duplicate ang
// switch-case logic sa bawat screen.
//
// GAMIT: sa halip na direktang `Navigator.push` papunta sa alinman sa
// dalawang screen, tawagin na lang ang `openDonationHistory()` dito.

import 'package:flutter/material.dart';

import '../profile/donor_status.dart';
import 'donation_history_screen.dart';
import 'no_donation_history_screen.dart';

/// `true` kung WALANG pa aktwal na donation record ang estadong ito —
/// dapat ipakita ang `NoDonationHistoryScreen` sa halip na ang buong
/// timeline.
///
/// 🔗 Ipinapakita ang empty state para sa mga status na hindi pa
/// talagang nakaka-donate: Incomplete Profile (hindi pa kumpleto ang
/// application), Pending Verification (naka-hintay pa sa review), at
/// Rejected (kailangang i-resubmit muna). Lahat ng ibang status
/// (First-Time, Verified Eligible, Verified Ineligible) ay may
/// puwedeng existing na record na, kaya ipapakita sa kanila ang buong
/// `DonationHistoryScreen`.
bool isDonationHistoryEmpty(DonorStatus status) {
  return status == DonorStatus.incompleteProfile ||
      status == DonorStatus.pendingVerification ||
      status == DonorStatus.rejected;
}

/// Nagbubukas ng tamang "Donation History" screen base sa `status`.
///
/// `onJoinDrive` / `onViewRequests` — mga callback na ipinapasa lang
/// papunta sa `NoDonationHistoryScreen` (walang epekto kapag pumunta sa
/// buong timeline screen, dahil wala itong mga button na iyon). Dapat
/// i-pop muna ng caller ang screen bago mag-switch ng tab.
void openDonationHistory(
  BuildContext context, {
  required DonorStatus status,
  VoidCallback? onJoinDrive,
  VoidCallback? onViewRequests,
}) {
  if (isDonationHistoryEmpty(status)) {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => NoDonationHistoryScreen(
          onJoinDrive: onJoinDrive,
          onViewRequests: onViewRequests,
        ),
      ),
    );
    return;
  }

  Navigator.push(
    context,
    MaterialPageRoute(builder: (_) => const DonationHistoryScreen()),
  );
}