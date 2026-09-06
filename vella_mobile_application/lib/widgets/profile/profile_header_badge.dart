import 'package:flutter/material.dart';

import 'donor_status.dart';

/// Ang badge/pill sa tabi ng pangalan ng donor sa profile header.
/// - Para sa `rejected`, `incompleteProfile`, `pendingVerification`:
///   iisang pill lang (icon + label), kulay depende sa status.
/// - Para sa 3 verified states: tatlong pill (blood type, donor type,
///   "Eligible") — pareho ang hitsura ng tatlo, ang binabago lang ng
///   status ay ang mga bagay sa ibaba nito (banner + history).
///
/// 📏 SIZING PASS — pinaliit ang fonts/icons/padding (dating masyadong
/// malaki sa aktwal na Android devices), at nagdagdag ng responsive
/// scale (base sa screen width, reference 375, naka-clamp sa 0.85–1.0)
/// para hindi ito lumaki nang sobra sa mas malapad na phone screens.
class ProfileHeaderBadge extends StatelessWidget {
  final DonorStatus status;
  final String bloodType;
  final String donorType;

  const ProfileHeaderBadge({
    super.key,
    required this.status,
    this.bloodType = '',
    this.donorType = '',
  });

  double _scale(BuildContext context) {
    final width = MediaQuery.of(context).size.width;
    return (width / 375.0).clamp(0.85, 1.0);
  }

  @override
  Widget build(BuildContext context) {
    final content = donorStatusContentMap[status]!;
    final double scale = _scale(context);
    double s(double v) => v * scale;

    if (!isVerifiedStatus(status)) {
      return Container(
        padding: EdgeInsets.symmetric(horizontal: s(8), vertical: s(3)),
        decoration: BoxDecoration(
          color: content.headerBadgeBg,
          borderRadius: BorderRadius.circular(100),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(content.headerBadgeIcon, size: s(12), color: content.headerBadgeFg),
            SizedBox(width: s(3)),
            Text(
              content.headerBadgeLabel,
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: s(10),
                fontWeight: FontWeight.w700,
                color: content.headerBadgeFg,
              ),
            ),
          ],
        ),
      );
    }

    // Verified states: blood type + donor type + eligibility pills
    return Wrap(
      spacing: s(5),
      runSpacing: s(3),
      children: [
        _pill(
          scale: scale,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.water_drop, size: s(9), color: const Color(0xFFB42318)),
              SizedBox(width: s(2.5)),
              Text(
                displayBloodType(bloodType),
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: s(9),
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFFB42318),
                ),
              ),
            ],
          ),
          bg: Colors.white,
        ),
        _pill(
          scale: scale,
          child: Text(
            donorType,
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: s(9),
              fontWeight: FontWeight.w700,
              color: const Color(0xFF027A48),
            ),
          ),
          bg: const Color(0xFFD1FADF),
        ),
        _pill(
          scale: scale,
          child: Text(
            content.eligibilityPillLabel,
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: s(9),
              fontWeight: FontWeight.w700,
              color: content.eligibilityPillFg,
            ),
          ),
          bg: content.eligibilityPillBg,
        ),
      ],
    );
  }

  Widget _pill({required Widget child, required Color bg, required double scale}) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 7 * scale, vertical: 3 * scale),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(100),
      ),
      child: child,
    );
  }
}

/// Munting bilog na naka-overlay sa ibabang-kanan ng profile avatar,
/// nagpapakita ng maiksing visual cue ng status (x, warning, orasan, tsek).
///
/// Dating 22 ang default size — pinaliit sa 18, at ang caller pa rin ang
/// puwedeng mag-override kung kailangan (hal. sa mas maliit na avatar
/// thumbnail sa list view).
class ProfileAvatarStatusDot extends StatelessWidget {
  final DonorStatus status;
  final double size;

  const ProfileAvatarStatusDot({
    super.key,
    required this.status,
    this.size = 18, // dati 22
  });

  @override
  Widget build(BuildContext context) {
    final content = donorStatusContentMap[status]!;
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: content.avatarDotColor,
        shape: BoxShape.circle,
        border: Border.all(color: Colors.white, width: 1.5), // dati 2
      ),
      child: Icon(content.avatarDotIcon, size: size * 0.55, color: Colors.white),
    );
  }
}