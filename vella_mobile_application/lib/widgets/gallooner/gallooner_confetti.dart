import 'dart:math' as math;

import 'package:flutter/material.dart';

class GalloonerConfettiBurst extends StatefulWidget {
  const GalloonerConfettiBurst({
    super.key,
    required this.onCompleted,
    this.origin,
  });

  final VoidCallback onCompleted;
  final Offset? origin;

  @override
  State<GalloonerConfettiBurst> createState() => _GalloonerConfettiBurstState();
}

class _GalloonerConfettiBurstState extends State<GalloonerConfettiBurst>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller =
        AnimationController(
          vsync: this,
          duration: const Duration(milliseconds: 1600),
        )..addStatusListener((status) {
          if (status == AnimationStatus.completed) widget.onCompleted();
        });
    _controller.forward();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: IgnorePointer(
      child: AnimatedBuilder(
        animation: _controller,
        builder: (context, _) => CustomPaint(
          painter: _GalloonerConfettiPainter(
            _controller.value,
            widget.origin ?? const Offset(.5, .48),
          ),
          size: Size.infinite,
        ),
      ),
    ),
  );
}

class _GalloonerConfettiPainter extends CustomPainter {
  const _GalloonerConfettiPainter(this.progress, this.origin);

  final double progress;
  final Offset origin;

  static const _colors = [
    Color(0xFFC62F45),
    Color(0xFFF3B43C),
    Color(0xFF2FA36B),
    Color(0xFF4D7CF0),
    Color(0xFFF08AB0),
    Color(0xFFFFD966),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty || progress <= 0) return;
    final paint = Paint()..style = PaintingStyle.fill;
    const sources = [-.06, 0.0, .06];
    final localTime = progress * 1.6;

    for (var source = 0; source < sources.length; source++) {
      for (var index = 0; index < 5; index++) {
        final seed = source * 127 + index * 31;
        final side = ((seed * 37) % 100) / 100;
        final direction = sources[source] == 0
            ? (index.isEven ? 1.0 : -1.0)
            : sources[source] < 0
            ? -1.0
            : 1.0;
        final velocityX = direction * (22 + side * 115);
        final velocityY = -(115 + ((seed * 19) % 120));
        final x =
            size.width * (origin.dx + sources[source]) +
            velocityX * localTime +
            math.sin(localTime * 2.4 + seed) * 16;
        final y =
            size.height * origin.dy +
            velocityY * localTime +
            160 * localTime * localTime;
        if (x < -20 || x > size.width + 20 || y < -30 || y > size.height + 30) {
          continue;
        }

        final lifetime = (localTime / 1.6).clamp(0.0, 1.0);
        final opacity = (1 - lifetime).clamp(0.0, 1.0).toDouble();
        final width = 4.0 + (index % 3) * 1.2;
        final height = 7.0 + (index % 4) * 1.4;
        paint.color = _colors[seed % _colors.length].withValues(alpha: opacity);
        canvas
          ..save()
          ..translate(x, y)
          ..rotate(localTime * (2.5 + index % 5) * (index.isEven ? 1 : -1));
        canvas.drawRect(
          Rect.fromCenter(center: Offset.zero, width: width, height: height),
          paint,
        );
        canvas.restore();
      }
    }
  }

  @override
  bool shouldRepaint(covariant _GalloonerConfettiPainter oldDelegate) =>
      oldDelegate.progress != progress || oldDelegate.origin != origin;
}
