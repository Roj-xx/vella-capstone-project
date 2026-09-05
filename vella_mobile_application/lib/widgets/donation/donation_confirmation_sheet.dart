import 'dart:ui';

import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../../core/utils/responsive.dart';
import 'donation_drive_card.dart' show DonationDriveInfo;
import 'donation_hero_image.dart';
import 'donation_widgets.dart' show DonationInfoRow;

/// Bottom sheet na nagpapakita ng buod ng drive (date, time, venue, slots)
/// bago tuluyang mag-proceed sa eligibility screening.
///
/// May malaking larawan sa taas nito na Hero-wrapped gamit ang parehong
/// tag ng image sa `DonationDriveCard` ('donation-drive-image-{id}') —
/// kaya ang IMAGE lang mismo ang "lumalaki"/lumilipad papunta rito pag
/// pinindot ang "Join" sa card.
///
/// 🔵 Ginawa nang gamit ang `showGeneralDialog` + `BackdropFilter` (sa
/// halip na plain `showModalBottomSheet`) — kaparehong pattern ng blur
/// na ginamit sa `EligibilitySheet` at sa "Cancel Registration?" modal —
/// para may malinaw na blurred backdrop sa likod ng sheet kapag lumabas
/// ito, at slide-up pa rin ang transition kagaya ng dating bottom sheet.
///
/// 🔵 Ginawa ring buong responsive (`context.rs` / `context.rf` / may
/// `ConstrainedBox` gamit ang `context.hp`) para sumusukat nang tama sa
/// lahat ng laki ng device (lalo na sa mas maliliit na Android phones)
/// sa halip na fixed/hardcoded na px values — at pinaliit ang mga
/// font size/spacing na dating masyadong malaki.
Future<void> showDonationConfirmationSheet({
  required BuildContext context,
  required DonationDriveInfo drive,
  required VoidCallback onContinue,
}) {
  return showGeneralDialog<void>(
    context: context,
    barrierDismissible: true,
    barrierLabel: 'Join This Donation Drive',
    // Halos transparent na barrier — ang `BackdropFilter` sa ibaba na
    // ang bahalang mag-blur/mag-dim sa likod ng sheet.
    barrierColor: Colors.black.withValues(alpha: 0.001),
    transitionDuration: const Duration(milliseconds: 320),
    pageBuilder: (dialogContext, animation, secondaryAnimation) {
      return BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 5, sigmaY: 5),
        child: Align(
          alignment: Alignment.bottomCenter,
          child: Material(
            color: Colors.transparent,
            child: SafeArea(
              top: false,
              child: ConstrainedBox(
                constraints: BoxConstraints(maxHeight: context.hp(90)),
                child: SingleChildScrollView(
                  padding: EdgeInsets.only(
                    bottom: MediaQuery.of(dialogContext).padding.bottom +
                        context.rs(20),
                  ),
                  child: DecoratedBox(
                    decoration: const BoxDecoration(
                      color: Colors.white,
                      borderRadius:
                          BorderRadius.vertical(top: Radius.circular(28)),
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        // Malaking larawan ng drive — ito yung "lumalaking"
                        // bahagi ng Hero flight mula sa card.
                        DonationHeroImage(
                          heroTag: 'donation-drive-image-${drive.id}',
                          imageUrl: drive.imageUrl,
                          height: context.rs(150),
                          borderRadius: kDonationSheetImageRadius,
                        ),
                        Padding(
                          padding: EdgeInsets.fromLTRB(
                            context.rs(20),
                            context.rs(16),
                            context.rs(20),
                            0,
                          ),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Center(
                                child: Container(
                                  width: context.rs(40),
                                  height: context.rs(4),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFE4E7EC),
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                ),
                              ),
                              SizedBox(height: context.rs(16)),
                              Text(
                                'Join This Donation Drive',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: context.rf(17),
                                  fontWeight: FontWeight.w700,
                                  color: const Color(0xFF101828),
                                ),
                              ),
                              SizedBox(height: context.rs(4)),
                              Text(
                                'You are about to join ${drive.title}.',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: context.rf(12.5),
                                  fontWeight: FontWeight.w400,
                                  color: const Color(0xFF667085),
                                ),
                              ),
                              SizedBox(height: context.rs(16)),
                              Container(
                                padding: EdgeInsets.all(context.rs(14)),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFF9FAFB),
                                  borderRadius: BorderRadius.circular(14),
                                  border:
                                      Border.all(color: const Color(0xFFEAECF0)),
                                ),
                                child: Column(
                                  children: [
                                    DonationInfoRow(
                                        label: 'Date', value: drive.date),
                                    Divider(
                                        color: const Color(0xFFEAECF0),
                                        height: context.rs(18)),
                                    DonationInfoRow(
                                        label: 'Time', value: drive.time),
                                    Divider(
                                        color: const Color(0xFFEAECF0),
                                        height: context.rs(18)),
                                    DonationInfoRow(
                                      label: 'Venue',
                                      value: drive.location,
                                    ),
                                    Divider(
                                        color: const Color(0xFFEAECF0),
                                        height: context.rs(18)),
                                    DonationInfoRow(
                                      label: 'Slots',
                                      value:
                                          '${drive.currentDonors} / ${drive.maxDonors}',
                                    ),
                                    Divider(
                                        color: const Color(0xFFEAECF0),
                                        height: context.rs(18)),
                                    const DonationInfoRow(
                                      label: 'Status',
                                      value: 'Screening Required',
                                      textColor: Color(0xFFF79009),
                                    ),
                                  ],
                                ),
                              ),
                              SizedBox(height: context.rs(12)),
                              Container(
                                padding: EdgeInsets.symmetric(
                                  horizontal: context.rs(14),
                                  vertical: context.rs(10),
                                ),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFFFF1F1),
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(
                                      color: const Color(0xFFFDA29B)),
                                ),
                                child: Row(
                                  children: [
                                    Icon(
                                      Icons.error_outline_rounded,
                                      color: const Color(0xFFB42318),
                                      size: context.rs(18),
                                    ),
                                    SizedBox(width: context.rs(8)),
                                    Expanded(
                                      child: Text(
                                        'Complete the eligibility screening before joining.',
                                        style: TextStyle(
                                          fontFamily: 'GoogleSans',
                                          fontSize: context.rf(11),
                                          fontWeight: FontWeight.w700,
                                          color: const Color(0xFFB42318),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              SizedBox(height: context.rs(20)),

                              // Standard 44 na height, kaparehong sukat ng
                              // mga ibang primary button sa app (tingnan
                              // `eligibility_sheet.dart`,
                              // `donation_notice_sheet.dart`,
                              // `blood_request_card.dart`).
                              Container(
                                height: context.rs(44),
                                decoration: BoxDecoration(
                                  borderRadius:
                                      BorderRadius.circular(context.rs(14)),
                                  gradient: AppColors.accentLinearGradient,
                                ),
                                child: ElevatedButton(
                                  onPressed: () {
                                    Navigator.pop(dialogContext);
                                    onContinue();
                                  },
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: Colors.transparent,
                                    shadowColor: Colors.transparent,
                                    elevation: 0,
                                    padding: EdgeInsets.zero,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(
                                          context.rs(14)),
                                    ),
                                  ),
                                  child: FittedBox(
                                    fit: BoxFit.scaleDown,
                                    child: Text(
                                      'Continue',
                                      style: TextStyle(
                                        fontFamily: 'GoogleSans',
                                        fontSize: context.rf(14),
                                        fontWeight: FontWeight.w700,
                                        color: Colors.white,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                              SizedBox(height: context.rs(10)),

                              SizedBox(
                                height: context.rs(44),
                                child: TextButton(
                                  onPressed: () =>
                                      Navigator.pop(dialogContext),
                                  style: TextButton.styleFrom(
                                    backgroundColor: const Color(0xFFF2F4F7),
                                    padding: EdgeInsets.zero,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(
                                          context.rs(14)),
                                    ),
                                  ),
                                  child: FittedBox(
                                    fit: BoxFit.scaleDown,
                                    child: Text(
                                      'Cancel',
                                      style: TextStyle(
                                        fontFamily: 'GoogleSans',
                                        fontSize: context.rf(13),
                                        fontWeight: FontWeight.w700,
                                        color: const Color(0xFF344054),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                              SizedBox(height: context.rs(16)),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    },
    transitionBuilder: (context, animation, secondaryAnimation, child) {
      final curved =
          CurvedAnimation(parent: animation, curve: Curves.easeOutCubic);
      return FadeTransition(
        opacity: CurvedAnimation(parent: animation, curve: Curves.easeOut),
        child: SlideTransition(
          position: Tween<Offset>(
            begin: const Offset(0, 1),
            end: Offset.zero,
          ).animate(curved),
          child: child,
        ),
      );
    },
  );
}