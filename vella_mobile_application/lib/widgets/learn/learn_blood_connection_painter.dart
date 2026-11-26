import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';

class LearnBloodConnectionPainter extends CustomPainter {
  LearnBloodConnectionPainter({
    required this.progress,
    required this.compatible,
  });
  final double progress;
  final Set<String> compatible;
  static const leftTypes = ['O+', 'A+', 'B+', 'AB+'];
  static const rightTypes = ['O-', 'A-', 'B-', 'AB-'];

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width * .5, size.height * .27);
    final sides = <(String, bool)>[
      for (var i = 0; i < 4; i++) (leftTypes[i], true),
      for (var i = 0; i < 4; i++) (rightTypes[i], false),
    ];
    for (var i = 0; i < sides.length; i++) {
      final (type, left) = sides[i];
      final row = i % 4;
      final end = Offset(
        left ? 31 : size.width - 31,
        size.height * (.38 + row * .17),
      );
      final start = Offset(center.dx + (left ? -5 : 5), center.dy);
      final verticalDistance = end.dy - start.dy;
      final c1 = Offset(
        start.dx + (left ? -8 : 8),
        start.dy + verticalDistance * .72,
      );
      final c2 = Offset(end.dx + (left ? 46 : -46), end.dy + 20);
      final path = Path()
        ..moveTo(start.dx, start.dy)
        ..cubicTo(c1.dx, c1.dy, c2.dx, c2.dy, end.dx, end.dy);
      final metric = path.computeMetrics().first;
      // The lines reveal with a slight stagger whenever the selected type changes.
      final local = ((progress - i * .045) / .70).clamp(0.0, 1.0);
      final paint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeWidth = compatible.contains(type) ? 2.5 : 2.0
        ..color =
            (compatible.contains(type)
                    ? AppColors.accent_color
                    : const Color(0xFFC5C5C5))
                .withValues(alpha: .92);
      if (local > 0) {
        canvas.drawPath(
          metric.extractPath(
            0,
            metric.length * Curves.easeOutCubic.transform(local),
          ),
          paint,
        );
      }
    }
  }

  @override
  bool shouldRepaint(covariant LearnBloodConnectionPainter old) =>
      old.progress != progress || old.compatible != compatible;
}
