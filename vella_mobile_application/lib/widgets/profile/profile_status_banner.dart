import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import 'donor_status.dart';

/// Ang malaking bordered na card sa ibaba ng profile header — nagbabago
/// ang icon, title, message, at button depende sa `DonorStatus`. Ito
/// mismo ang "part" na iba-iba depende sa desisyon ng admin, kaya dito
/// dapat naka-encapsulate ang lahat ng logic — ang parent widget/screen
/// ay `status` at `onActionTap` lang ang ibinibigay.
///
/// 📏 SIZING PASS — pinaliit ang fonts/icons/padding (dating masyadong
/// malaki sa aktwal na Android devices), at nagdagdag ng responsive
/// scale (base width 375, clamp 0.75–0.95) — parehong pattern na ginamit
/// sa `DonationHistoryCard` at `ProfileHeaderBadge`, para consistent ang
/// sizing sa buong donor status section.
class ProfileStatusBanner extends StatelessWidget {
  final DonorStatus status;
  final VoidCallback onActionTap;

  const ProfileStatusBanner({
    super.key,
    required this.status,
    required this.onActionTap,
  });

  @override
  Widget build(BuildContext context) {
    final content = donorStatusContentMap[status]!;

    return LayoutBuilder(
      builder: (context, constraints) {
        final double width = constraints.maxWidth.isFinite
            ? constraints.maxWidth
            : MediaQuery.of(context).size.width;
        final double scale = (width / 375.0).clamp(0.75, 0.95);
        double s(double v) => v * scale;

        return Container(
          width: double.infinity,
          padding: EdgeInsets.all(s(16)),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(s(16)),
            border: Border.all(color: content.bannerBorderColor, width: 1.2),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: s(44),
                    height: s(44),
                    decoration: BoxDecoration(
                      color: content.bannerIconBg,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      content.bannerIcon,
                      color: content.bannerIconColor,
                      size: s(20),
                    ),
                  ),
                  SizedBox(width: s(12)),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          content.bannerTitle,
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: s(14),
                            fontWeight: FontWeight.w700,
                            color: content.bannerTitleColor,
                          ),
                        ),
                        SizedBox(height: s(4)),
                        Text(
                          content.bannerMessage,
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: s(11),
                            height: 1.4,
                            color: const Color(0xFF667085),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              SizedBox(height: s(14)),
              SizedBox(
                width: double.infinity,
                height: s(44),
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(100),
                    gradient: AppColors.accentLinearGradient,
                  ),
                  child: ElevatedButton.icon(
                    onPressed: onActionTap,
                    icon: Icon(content.bannerButtonIcon, color: Colors.white, size: s(16)),
                    label: Text(
                      content.bannerButtonLabel,
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: s(13),
                        fontWeight: FontWeight.w700,
                        color: Colors.white,
                      ),
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.transparent,
                      shadowColor: Colors.transparent,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(100),
                      ),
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
}