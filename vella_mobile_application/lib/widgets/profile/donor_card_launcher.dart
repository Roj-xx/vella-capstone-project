import 'package:flutter/material.dart';

import '../../core/modals/app_modal.dart';
import '../../services/user_session.dart';
import '../view_application/view_application.dart';
import 'donor_status.dart';
import 'verified_donor_card.dart';

/// Nagpapakita ng TAMANG Donor Card modal/dialog depende sa
/// kasalukuyang `DonorStatus` ng user:
///   - `incompleteProfile`   -> Incomplete Modal (setup profile)
///   - `pendingVerification` -> Pending Modal
///   - `rejected`            -> Action Required Modal (edit/resubmit)
///   - `verifiedFirstTime`   -> "Donor card coming soon" message (the card
///     is issued after the first donation)
///   - other verified states -> Flip-open 3D Verified Card
///     (`FlipOpenVerifiedDonorCard`) — ito na yung may blur backdrop +
///     3D flip-in animation, hindi na dumadaan sa `AppModal` para dito,
///     dahil ang `FlipOpenVerifiedDonorCard` mismo ay may sarili nang
///     backdrop + "Close Card" button (tingnan `verified_donor_card.dart`).
///
/// Dating naka-loob lang ito bilang PRIVATE method (`_onViewDonorCard`)
/// sa loob ng `ProfileScreen`, kaya kapag pinindot ang "Donor Card"
/// quick action sa Dashboard Home, hindi ito direktang ma-trigger —
/// pumupunta na lang sa Profile tab (index 4). Ngayon, SHARED/REUSABLE
/// na FUNCTION ito — parehong tinatawag ng `ProfileScreen`'s
/// "View Donor Card" button AT ng Dashboard Home's "Donor Card" quick
/// action, kaya EKSAKTONG magkatugma ang lumalabas na modal sa dalawang
/// lugar, at hindi na kailangang lumipat pa muna ng tab.
void showDonorCardForStatus(
  BuildContext context, {
  required DonorStatus status,
  required VellaUser user,
  required String displayDonorType,
  required VoidCallback onEditProfile,
  // Hiwalay na callback para sa "rejected" status ("Edit and Resubmit"),
  // dahil dumadaan ito sa Review step / `isCorrection: true` sa
  // `EditProfileScreen` — ibang flow kaysa sa plain na "Continue Profile
  // Setup" ng `incompleteProfile`. Kung wala itong ibinigay, babalik sa
  // `onEditProfile` (para hindi masira ang mga lumang caller).
  VoidCallback? onResubmit,
  // 🔗 "View Application" button sa Pending modal — dating `onDashboard`
  // (nagbabalik lang sa Dashboard), ngayon dumidiretso na papunta sa
  // `ViewApplicationScreen` (kaparehong screen ng "View Application"
  // action sa Profile Screen's Status Banner). Kung walang ibinigay na
  // custom na callback, gagamitin ang default na direktang
  // `Navigator.push` gamit ang `user` na ipinasa sa function na ito.
  VoidCallback? onViewApplication,
}) {
  switch (status) {
    case DonorStatus.incompleteProfile:
      AppModal.showIncompleteModal(context, onSetup: onEditProfile);
      break;

    case DonorStatus.pendingVerification:
      AppModal.showPendingModal(
        context,
        onViewApplication: onViewApplication ??
            () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => ViewApplicationScreen(user: user),
                ),
              );
            },
      );
      break;

    case DonorStatus.rejected:
      AppModal.showActionRequiredModal(
        context,
        onEdit: onResubmit ?? onEditProfile,
      );
      break;

    case DonorStatus.verifiedFirstTime:
      // Verified but no donation (blood collected) on record yet: the
      // donor card is issued after the first donation.
      AppModal.showMessage<void>(
        context: context,
        title: 'Donor card coming soon',
        message:
            'Your donor card will be issued after your first donation. '
            'Join a donation drive to give blood and receive your card.',
      );
      break;

    case DonorStatus.verifiedEligible:
    case DonorStatus.verifiedIneligible:
      // 🩸 Hindi na dumadaan sa `AppModal` dito — direktang tinatawag
      // ang `FlipOpenVerifiedDonorCard` sa pamamagitan ng
      // `showGeneralDialog`. `transitionDuration: Duration.zero` dahil
      // ang flip/blur/fade animation mismo ay hawak na ng
      // `AnimationController` sa loob ng `FlipOpenVerifiedDonorCard` —
      // kung bibigyan pa natin ng transition duration ang dialog mismo,
      // magda-doble/mag-cconflict ang animation.
      showGeneralDialog(
        context: context,
        barrierDismissible: true,
        barrierLabel: 'Donor Card',
        barrierColor: Colors.transparent,
        transitionDuration: Duration.zero,
        pageBuilder: (context, animation, secondaryAnimation) {
          return FlipOpenVerifiedDonorCard(
            user: user,
            displayDonorType: displayDonorType,
          );
        },
      );
      break;
  }
}