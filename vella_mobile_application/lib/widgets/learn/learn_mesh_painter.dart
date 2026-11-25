import 'package:flutter/material.dart';

class LearnMeshPainter extends CustomPainter {
  LearnMeshPainter(
    this.motion,
    this.colors,
    this.variant, {
    this.shade = const Color(0x16000000),
  }) : super(repaint: motion);

  final Animation<double> motion;
  final List<Color> colors;
  final int variant;
  final Color shade;

  @override
  void paint(Canvas canvas, Size size) {
    final bounds = Offset.zero & size;
    final phase = Curves.easeInOut.transform(motion.value);
    final t = variant.isEven ? phase : 1 - phase;
    canvas.drawRect(bounds, Paint()..color = colors.first);
    canvas.drawRect(
      bounds,
      Paint()
        ..shader = RadialGradient(
          center: Alignment(-1.05 + 2.1 * t, .92 - 1.35 * t),
          radius: 1.04,
          colors: [colors[1], colors[1].withValues(alpha: 0)],
        ).createShader(bounds),
    );
    canvas.drawRect(
      bounds,
      Paint()
        ..shader = RadialGradient(
          center: Alignment(.95 - 1.55 * t, -.64 + 1.54 * t),
          radius: .94,
          colors: [colors[2], colors[2].withValues(alpha: 0)],
        ).createShader(bounds),
    );
    canvas.drawRect(bounds, Paint()..color = shade);
  }

  @override
  bool shouldRepaint(covariant LearnMeshPainter oldDelegate) =>
      oldDelegate.motion != motion ||
      oldDelegate.colors != colors ||
      oldDelegate.variant != variant ||
      oldDelegate.shade != shade;
}
