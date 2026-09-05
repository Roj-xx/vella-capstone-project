import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../../core/utils/responsive.dart';

/// Simpleng "success" dialog na ipinapakita pagkatapos matagumpay na
/// makapag-join ang donor sa isang donation drive (tingnan
/// `_onJoinSuccess` sa `donation_screen.dart`). Dati, tinatawag na ang
/// function na ito (`showDonationSuccessDialog`) pero wala pang aktwal
/// na file/definition dito — ito na ngayon iyon.
Future<void> showDonationSuccessDialog({required BuildContext context}) {
  return showDialog<void>(
    context: context,
    barrierDismissible: false,
    builder: (dialogContext) {
      return Dialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(28),
        ),
        child: Padding(
          padding: EdgeInsets.fromLTRB(
            context.rs(28),
            context.rs(30),
            context.rs(28),
            context.rs(26),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              // Simpleng success icon — walang dependency sa isang
              // specific asset (gaya ng happy_blood.png) para hindi
              // masisira ang dialog kung sakaling wala/mali ang path
              // ng asset.
              Container(
                width: context.rs(84),
                height: context.rs(84),
                decoration: const BoxDecoration(
                  color: Color(0xFFEFFCF3),
                  shape: BoxShape.circle,
                ),
                child: Icon(
                  Icons.favorite_rounded,
                  size: context.rs(44),
                  color: const Color(0xFF16C15D),
                ),
              ),
              SizedBox(height: context.rs(18)),
              Text(
                'Successfully Joined!',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: context.rf(19),
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF101828),
                ),
              ),
              SizedBox(height: context.rs(10)),
              Text(
                'Your registration has been recorded. Thank you for signing up to donate — see you at the drive!',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: context.rf(13),
                  height: 1.5,
                  fontWeight: FontWeight.w400,
                  color: const Color(0xFF667085),
                ),
              ),
              SizedBox(height: context.rs(24)),
              SizedBox(
                width: double.infinity,
                height: context.rs(52),
                child: Container(
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(14),
                    gradient: AppColors.accentLinearGradient,
                  ),
                  child: ElevatedButton(
                    onPressed: () => Navigator.pop(dialogContext),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.transparent,
                      shadowColor: Colors.transparent,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    child: Text(
                      'Done',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: context.rf(16),
                        fontWeight: FontWeight.w700,
                        color: Colors.white,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      );
    },
  );
}