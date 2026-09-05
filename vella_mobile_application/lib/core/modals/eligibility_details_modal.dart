import 'dart:ui';
import 'package:flutter/material.dart';
import '../theme/theme.dart';

/// 🔗 SHARED modal — "Not Eligible to Donate" details.
/// Iisang source of truth ito para sa BUONG APP: Profile Screen (banner),
/// Dashboard Home (banner), Donation Screen (pag-attempt mag-Join habang
/// di pa eligible), at Request Screen (kapareho ring gate) — same design,
/// same behavior, konting configurable text lang depende sa context.
void showEligibilityDetailsModal(
  BuildContext context, {
  required DateTime nextEligibleDate,
  required int daysUntilEligible,
  required VoidCallback onReferDonor,
  String title = 'Not Yet Eligible to Donate',
  String description =
      "You're currently in the required recovery period. You'll be eligible to donate again once the recommended interval has passed.",
}) {
  String monthName(int month) {
    const names = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    return names[month - 1];
  }

  showGeneralDialog<void>(
    context: context,
    barrierDismissible: true,
    barrierLabel: 'Eligibility Details',
    barrierColor: const Color(0x59000000),
    transitionDuration: const Duration(milliseconds: 180),
    pageBuilder: (dialogContext, animation, secondaryAnimation) {
      final formattedDate =
          '${monthName(nextEligibleDate.month)} ${nextEligibleDate.day}, ${nextEligibleDate.year}';
      return BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 6, sigmaY: 6),
        child: Center(
          child: Dialog(
            insetPadding: const EdgeInsets.symmetric(horizontal: 28),
            backgroundColor: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(28),
            ),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(24, 26, 24, 24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Image.asset(
                    'assets/images/sad_blood.png',
                    height: 86,
                    errorBuilder: (_, _, _) => const Icon(
                      Icons.water_drop,
                      size: 58,
                      color: AppColors.accent_color,
                    ),
                  ),
                  const SizedBox(height: 14),
                  Text(
                    title,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: 19,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF101828),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    description,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: 12,
                      height: 1.45,
                      color: Color(0xFF667085),
                    ),
                  ),
                  const SizedBox(height: 18),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF7F7F7),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0xFFE4E7EC)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(
                              Icons.calendar_today_outlined,
                              size: 13,
                              color: Color(0xFF98A2B3),
                            ),
                            const SizedBox(width: 6),
                            const Text(
                              'NEXT ELIGIBLE DATE',
                              style: TextStyle(
                                fontFamily: 'GoogleSans',
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFF98A2B3),
                                letterSpacing: 0.4,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(
                          formattedDate,
                          style: const TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF101828),
                          ),
                        ),
                        const Divider(height: 18, color: Color(0xFFE4E7EC)),
                        Row(
                          children: [
                            const Icon(
                              Icons.info_outline,
                              size: 13,
                              color: Color(0xFF98A2B3),
                            ),
                            const SizedBox(width: 6),
                            Expanded(
                              child: Text.rich(
                                TextSpan(
                                  style: const TextStyle(
                                    fontFamily: 'GoogleSans',
                                    fontSize: 11,
                                    color: Color(0xFF667085),
                                  ),
                                  children: [
                                    const TextSpan(
                                      text: 'You can donate again in ',
                                    ),
                                    TextSpan(
                                      text: '$daysUntilEligible days',
                                      style: const TextStyle(
                                        fontFamily: 'GoogleSans',
                                        fontWeight: FontWeight.w700,
                                        color: AppColors.accent_color,
                                      ),
                                    ),
                                    const TextSpan(text: '.'),
                                  ],
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 22),
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: FilledButton.icon(
                      onPressed: () {
                        Navigator.pop(dialogContext);
                        onReferDonor();
                      },
                      icon: const Icon(Icons.share_outlined, size: 17),
                      label: const Text('Refer Donor'),
                    ),
                  ),
                  const SizedBox(height: 10),
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: TextButton(
                      onPressed: () => Navigator.pop(dialogContext),
                      style: TextButton.styleFrom(
                        backgroundColor: const Color(0xFFF0F0F0),
                        foregroundColor: const Color(0xFF98A2B3),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      child: const Text(
                        'Not Now',
                        style: TextStyle(fontWeight: FontWeight.w700),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    },
    transitionBuilder: (context, animation, secondaryAnimation, child) {
      return FadeTransition(
        opacity: CurvedAnimation(parent: animation, curve: Curves.easeOut),
        child: ScaleTransition(
          scale: Tween<double>(begin: 0.96, end: 1).animate(
            CurvedAnimation(parent: animation, curve: Curves.easeOutCubic),
          ),
          child: child,
        ),
      );
    },
  );
}