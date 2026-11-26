import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'rewards_artwork.dart';
import 'rewards_tokens.dart';

class SegmentedSealRing extends StatelessWidget {
  const SegmentedSealRing({
    super.key,
    required this.verified,
    required this.required,
  });

  final int verified;
  final int required;

  @override
  Widget build(BuildContext context) => Semantics(
    label: '$verified of $required verified donations',
    child: ExcludeSemantics(
      child: SizedBox.square(
        dimension: 94,
        child: Stack(
          alignment: Alignment.center,
          children: [
            Positioned.fill(
              child: CustomPaint(
                painter: SegmentedRingPainter(
                  verified: verified,
                  required: required,
                ),
              ),
            ),
            Transform.translate(
              offset: const Offset(0, -2),
              child: const SizedBox(
                width: 57,
                height: 57 * 82 / 72,
                child: CustomPaint(painter: GalloonerSealPainter()),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

class SegmentedRingPainter extends CustomPainter {
  const SegmentedRingPainter({
    required this.verified,
    required this.required,
    this.stroke = 6,
    this.fillColor = RewardsTokens.gold,
    this.trackColor = RewardsTokens.galloonerRingTrack,
    this.nextColor,
  });

  final int verified;
  final int required;
  final double stroke;
  final Color fillColor;
  final Color trackColor;
  final Color? nextColor;

  @override
  void paint(Canvas canvas, Size size) {
    if (required <= 0) return;

    final radius = (size.shortestSide - stroke) / 2;
    if (radius <= 0) return;

    final count = verified.clamp(0, required);
    final slot = 2 * math.pi / required;
    final gap = required == 8 ? math.pi / 20 : slot * .2;
    final start = -math.pi / 2 + gap / 2;
    final bounds = Rect.fromCircle(
      center: size.center(Offset.zero),
      radius: radius,
    );
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round;
    for (var index = 0; index < required; index++) {
      paint.color = index < count
          ? fillColor
          : index == count
          ? nextColor ?? fillColor.withValues(alpha: .4)
          : trackColor;
      canvas.drawArc(bounds, start + slot * index, slot - gap, false, paint);
    }
  }

  @override
  bool shouldRepaint(SegmentedRingPainter oldDelegate) =>
      verified != oldDelegate.verified ||
      required != oldDelegate.required ||
      stroke != oldDelegate.stroke ||
      fillColor != oldDelegate.fillColor ||
      trackColor != oldDelegate.trackColor ||
      nextColor != oldDelegate.nextColor;
}
