import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';

/// Mga maliliit na shared piece na ginagamit ng iba't ibang donation
/// sheets/dialogs — label-value row at success dialog.

/// Label + value row, gamit sa loob ng confirmation sheet (Date, Time,
/// Venue, Slots, Status).
class DonationInfoRow extends StatelessWidget {
  final String label;
  final String value;
  final Color textColor;

  const DonationInfoRow({
    super.key,
    required this.label,
    required this.value,
    this.textColor = const Color(0xFF101828),
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: 14,
            fontWeight: FontWeight.w500,
            color: Color(0xFF667085),
          ),
        ),
        Text(
          value,
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: 14,
            fontWeight: FontWeight.w700,
            color: textColor,
          ),
        ),
      ],
    );
  }
}

/// Success dialog na lumalabas kaagad pagkatapos matagumpay na maka-join
/// ang donor sa isang donation drive.
Future<void> showDonationSuccessDialog({required BuildContext context}) {
  return showDialog(
    context: context,
    barrierDismissible: false,
    builder: (context) {
      return AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(28),
        ),
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 24,
          vertical: 32,
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const SizedBox(height: 10),
            Center(
              child: SizedBox(
                height: 110,
                width: 110,
                child: Image.asset(
                  'assets/images/happy_blood.png',
                  fit: BoxFit.contain,
                  errorBuilder: (context, error, stackTrace) => const Icon(
                    Icons.favorite,
                    color: AppColors.accent_color,
                    size: 64,
                  ),
                ),
              ),
            ),
            const SizedBox(height: 24),
            const Text(
              'Successfully Joined',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 22,
                fontWeight: FontWeight.w700,
                color: Color(0xFF101828),
              ),
            ),
            const SizedBox(height: 12),
            const Text(
              'Thank you for joining this donation drive. Your participation can help save lives.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 14,
                height: 1.45,
                fontWeight: FontWeight.w400,
                color: Color(0xFF667085),
              ),
            ),
            const SizedBox(height: 32),
            Container(
              height: 52,
              width: double.infinity,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(16),
                gradient: AppColors.accentLinearGradient,
                boxShadow: [
                  BoxShadow(
                    color: AppColors.accent_color.withValues(alpha: 0.18),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: ElevatedButton(
                onPressed: () => Navigator.pop(context),
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.transparent,
                  shadowColor: Colors.transparent,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                ),
                child: const Text(
                  'Done',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 16,
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                  ),
                ),
              ),
            ),
          ],
        ),
      );
    },
  );
}