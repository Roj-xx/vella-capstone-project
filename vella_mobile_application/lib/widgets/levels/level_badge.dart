import 'package:flutter/material.dart';

import 'levels_tokens.dart';

enum LevelCardState { completed, current, locked }

class LevelBadge extends StatelessWidget {
  const LevelBadge({
    super.key,
    required this.label,
    required this.state,
    required this.size,
  });

  final String label;
  final LevelCardState state;
  final double size;

  @override
  Widget build(BuildContext context) {
    final ink = switch (state) {
      LevelCardState.completed => LevelsTokens.white,
      LevelCardState.current => LevelsTokens.burgundy,
      LevelCardState.locked => const Color(0xFFA79390),
    };
    return ExcludeSemantics(
      child: SizedBox.square(
        dimension: size,
        child: CustomPaint(
          painter: _BadgePainter(state),
          child: Center(
            child: Text(
              label,
              textScaler: TextScaler.noScaling,
              style: LevelsTokens.text(
                size * .36,
                color: ink,
                weight: FontWeight.w700,
                height: 1,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _BadgePainter extends CustomPainter {
  const _BadgePainter(this.state);

  final LevelCardState state;

  @override
  void paint(Canvas canvas, Size size) {
    final (rim, light, dark, glow) = switch (state) {
      LevelCardState.completed => (
        const Color(0xFFB53F58),
        LevelsTokens.crimson,
        LevelsTokens.burgundy,
        const Color(0x697A0F28),
      ),
      LevelCardState.current => (
        const Color(0xFFFFFADE),
        const Color(0xFFFFF6CD),
        const Color(0xFFFFED9E),
        const Color(0xCFE89D25),
      ),
      LevelCardState.locked => (
        const Color(0xFFE2D2CC),
        const Color(0xFFF8F2EF),
        const Color(0xFFF1E9E6),
        const Color(0x23846C65),
      ),
    };

    canvas.save();
    canvas.scale(size.width / 100, size.height / 100);

    final shield = Path()
      ..moveTo(50, 5)
      ..lineTo(82, 18)
      ..quadraticBezierTo(92, 22, 90, 33)
      ..lineTo(86, 67)
      ..quadraticBezierTo(85, 77, 77, 82)
      ..lineTo(50, 94)
      ..lineTo(23, 82)
      ..quadraticBezierTo(15, 77, 14, 67)
      ..lineTo(10, 33)
      ..quadraticBezierTo(8, 22, 18, 18)
      ..close();
    canvas.drawPath(
      shield.shift(const Offset(0, 5)),
      Paint()
        ..color = glow
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 10),
    );
    canvas.drawPath(shield, Paint()..color = rim);

    canvas.translate(50, 50);
    canvas.scale(.82);
    canvas.translate(-50, -50);
    canvas.drawPath(
      shield,
      Paint()
        ..shader = LinearGradient(
          colors: [light, dark],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ).createShader(shield.getBounds()),
    );

    canvas.clipPath(shield);
    canvas.drawPath(
      Path()..addPolygon(const [
        Offset(0, 5),
        Offset(75, 7),
        Offset(49, 56),
        Offset(0, 32),
      ], true),
      Paint()..color = const Color(0x44FFFFFF),
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(_BadgePainter oldDelegate) => oldDelegate.state != state;
}
