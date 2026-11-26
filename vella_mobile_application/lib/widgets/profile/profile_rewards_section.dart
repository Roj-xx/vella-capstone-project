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
  const ProfileRewardsSection({super.key, required this.onTap});

  final VoidCallback onTap;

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
          child: Material(
            color: Colors.transparent,
            borderRadius: BorderRadius.circular(s(18)),
            child: InkWell(
              onTap: onTap,
              borderRadius: BorderRadius.circular(s(18)),
              child: Padding(
                padding: EdgeInsets.all(s(16)),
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
                        Icon(
                          Icons.chevron_right_rounded,
                          color: const Color(0xFF98A2B3),
                          size: s(20),
                        ),
                      ],
                    ),
                    SizedBox(height: s(16)),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        Container(
                          width: s(48),
                          height: s(48),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFFF6E0),
                            borderRadius: BorderRadius.circular(s(14)),
                          ),
                          child: Icon(
                            Icons.emoji_events_rounded,
                            size: s(24),
                            color: const Color(0xFFF79009),
                          ),
                        ),
                        SizedBox(width: s(12)),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Track your donor recognition',
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: s(13),
                                  fontWeight: FontWeight.w700,
                                  color: const Color(0xFF101828),
                                ),
                              ),
                              SizedBox(height: s(4)),
                              Text(
                                'View XP, achievements, and milestones.',
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: s(11),
                                  height: 1.35,
                                  color: const Color(0xFF667085),
                                ),
                              ),
                              SizedBox(height: s(8)),
                              Text(
                                'Explore Rewards',
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: s(11),
                                  fontWeight: FontWeight.w700,
                                  color: const Color(0xFF870013),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}
