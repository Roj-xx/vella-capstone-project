import 'package:flutter/material.dart';

/// Ang "Rewards Coming Soon" card sa pinakababa ng Profile Screen.
/// Static ito — lumalabas sa LAHAT ng estado ng donor profile (hindi
/// naka-depende sa `DonorStatus`), kaya hiwalay itong widget sa mga
/// status-driven na piraso.
///
/// 📏 SIZING PASS & RESPONSIVE SCALING:
///   - Gumagamit na ng LayoutBuilder at scale factor batay sa 375 reference width
///     na naka-clamp sa (0.78, 1.0) para maiwasan ang sobrang paglaki sa Android devices.
///   - Pinaliit ang font sizes, padding, at icon dimensions para umangkop sa mobile viewports.
class ProfileRewardsSection extends StatelessWidget {
  const ProfileRewardsSection({super.key});

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final double width = constraints.maxWidth.isFinite
            ? constraints.maxWidth
            : MediaQuery.of(context).size.width;

        // Scale factor na nakabase sa standard mobile reference width (375)
        final double scale = (width / 375.0).clamp(0.78, 1.0);
        double s(double v) => v * scale;

        return Container(
          width: double.infinity,
          padding: EdgeInsets.all(s(16)),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(s(18)),
            border: Border.all(color: const Color(0xFFF5E9E9), width: 1),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.03),
                blurRadius: 12,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Column(
            children: [
              // Header Row
              Row(
                children: [
                  Container(
                    width: s(32),
                    height: s(32),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFF6E0),
                      borderRadius: BorderRadius.circular(s(10)),
                    ),
                    child: Icon(
                      Icons.emoji_events_outlined,
                      color: const Color(0xFFF79009),
                      size: s(16),
                    ),
                  ),
                  SizedBox(width: s(10)),
                  Text(
                    'Rewards',
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: s(13.5),
                      fontWeight: FontWeight.w700,
                      color: const Color(0xFF101828),
                    ),
                  ),
                  const Spacer(),
                  Container(
                    padding: EdgeInsets.symmetric(
                      horizontal: s(8),
                      vertical: s(4),
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFF3D6),
                      borderRadius: BorderRadius.circular(100),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: s(5),
                          height: s(5),
                          decoration: const BoxDecoration(
                            color: Color(0xFFF79009),
                            shape: BoxShape.circle,
                          ),
                        ),
                        SizedBox(width: s(4)),
                        Text(
                          'Coming Soon',
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: s(9.5),
                            fontWeight: FontWeight.w700,
                            color: const Color(0xFFB54708),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              SizedBox(height: s(18)),
              // Central Trophy Graphic
              SizedBox(
                width: s(68),
                height: s(68),
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    Container(
                      width: s(68),
                      height: s(68),
                      decoration: const BoxDecoration(
                        color: Color(0xFFFFF6E0),
                        shape: BoxShape.circle,
                      ),
                    ),
                    Icon(
                      Icons.emoji_events,
                      size: s(30),
                      color: const Color(0xFFF79009),
                    ),
                    Positioned(
                      top: s(6),
                      right: s(8),
                      child: Icon(
                        Icons.auto_awesome_rounded,
                        size: s(13),
                        color: const Color(0xFFFDB022),
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(height: s(12)),
              Text(
                'Rewards Coming Soon',
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: s(14),
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF101828),
                ),
              ),
              SizedBox(height: s(6)),
              Text(
                'This feature is on its way! In the meantime, continue your donation journey and explore the features currently available in VELLA.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: s(11),
                  height: 1.45,
                  color: const Color(0xFF667085),
                ),
              ),
              SizedBox(height: s(14)),
              const Divider(color: Color(0xFFEAECF0), height: 1),
              SizedBox(height: s(10)),
              // Bottom Indicator
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Container(
                    width: s(5),
                    height: s(5),
                    decoration: const BoxDecoration(
                      color: Color(0xFFD0879B),
                      shape: BoxShape.circle,
                    ),
                  ),
                  SizedBox(width: s(5)),
                  Text(
                    'Available in a future update.',
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: s(9.5),
                      color: const Color(0xFF98A2B3),
                    ),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }
}