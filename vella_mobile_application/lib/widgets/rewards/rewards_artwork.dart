import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'rewards_preview_data.dart';
import 'rewards_tokens.dart';

Path _drop(Offset center, double radius) {
  final x = center.dx;
  final y = center.dy;
  return Path()
    ..moveTo(x, y - radius)
    ..cubicTo(
      x - radius * .40,
      y - radius * .45,
      x - radius * .83,
      y,
      x - radius * .77,
      y + radius * .36,
    )
    ..cubicTo(
      x - radius * .65,
      y + radius * 1.26,
      x + radius * .66,
      y + radius * 1.26,
      x + radius * .77,
      y + radius * .36,
    )
    ..cubicTo(
      x + radius * .83,
      y,
      x + radius * .40,
      y - radius * .45,
      x,
      y - radius,
    )
    ..close();
}

Paint _fill(Color color) => Paint()..color = color;
Paint _stroke(Color color, double width) => Paint()
  ..color = color
  ..style = PaintingStyle.stroke
  ..strokeWidth = width
  ..strokeCap = StrokeCap.round;

class HappyDropPainter extends CustomPainter {
  const HappyDropPainter();

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 40, size.height / 40);
    final drop = _drop(const Offset(20, 20), 17.5);
    canvas.drawPath(
      drop,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            RewardsTokens.bloodBag,
            RewardsTokens.crimsonBright,
            RewardsTokens.burgundy,
          ],
        ).createShader(drop.getBounds()),
    );
    canvas.drawPath(
      Path()
        ..moveTo(15.7, 15)
        ..quadraticBezierTo(11, 21, 11.5, 24.4),
      _stroke(RewardsTokens.pink.withValues(alpha: .8), 1.8),
    );
    for (final x in [15.2, 24.8]) {
      canvas.drawOval(
        Rect.fromCenter(center: Offset(x, 25.1), width: 2.6, height: 3.2),
        _fill(RewardsTokens.wine),
      );
      canvas.drawCircle(Offset(x - .35, 24.5), .55, _fill(RewardsTokens.white));
    }
    for (final x in [12.3, 27.7]) {
      canvas.drawOval(
        Rect.fromCenter(center: Offset(x, 28), width: 4.4, height: 2.3),
        _fill(RewardsTokens.pink.withValues(alpha: .65)),
      );
    }
    canvas.drawPath(
      Path()
        ..moveTo(17.5, 27)
        ..quadraticBezierTo(20, 30.6, 22.5, 27),
      _stroke(RewardsTokens.wine, 1.4),
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(HappyDropPainter oldDelegate) => false;
}

class GalloonerSealPainter extends CustomPainter {
  const GalloonerSealPainter();

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 72, size.height / 82);
    const center = Offset(36, 34);
    canvas.drawPath(
      Path()..addPolygon(const [
        Offset(19, 50),
        Offset(35, 56),
        Offset(25, 79),
        Offset(20, 71),
        Offset(11, 74),
      ], true),
      _fill(RewardsTokens.ribbonLight),
    );
    canvas.drawPath(
      Path()..addPolygon(const [
        Offset(38, 55),
        Offset(52, 50),
        Offset(61, 74),
        Offset(52, 71),
        Offset(47, 79),
      ], true),
      _fill(RewardsTokens.ribbonDark),
    );
    final rim = Path();
    for (var i = 0; i <= 144; i++) {
      final angle = 2 * math.pi * i / 144;
      final r = 30 + 1.5 * math.cos(angle * 12);
      final x = center.dx + r * math.cos(angle);
      final y = center.dy + r * math.sin(angle);
      if (i == 0) {
        rim.moveTo(x, y);
      } else {
        rim.lineTo(x, y);
      }
    }
    rim.close();
    canvas.drawPath(
      rim,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            RewardsTokens.cream,
            RewardsTokens.goldPale,
            RewardsTokens.creamEdge,
          ],
        ).createShader(rim.getBounds()),
    );
    canvas.drawCircle(
      center,
      26.5,
      _stroke(RewardsTokens.goldDark.withValues(alpha: .56), 1.2),
    );
    canvas.drawCircle(center, 23.8, _fill(RewardsTokens.goldPale));
    canvas.drawCircle(
      center,
      22.6,
      _stroke(RewardsTokens.gold.withValues(alpha: .55), .75),
    );
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: 27.8),
      3.45,
      1.42,
      false,
      _stroke(RewardsTokens.white.withValues(alpha: .78), 1.6),
    );
    _laurel(canvas, center);
    _bag(canvas);
    canvas.restore();
  }

  void _laurel(Canvas canvas, Offset center) {
    final paint = _fill(RewardsTokens.goldDark.withValues(alpha: .45));
    for (final sign in [-1, 1]) {
      canvas.drawPath(
        Path()
          ..moveTo(center.dx + sign * 9, 51)
          ..quadraticBezierTo(
            center.dx + sign * 19,
            45,
            center.dx + sign * 20,
            33,
          ),
        _stroke(RewardsTokens.goldDark.withValues(alpha: .5), .8),
      );
      for (var i = 0; i < 4; i++) {
        canvas.save();
        canvas.translate(center.dx + sign * (20 - i * 1.7), 34 + i * 4);
        canvas.rotate(sign * (.24 + i * .20));
        canvas.drawOval(
          Rect.fromCenter(center: Offset.zero, width: 2.4, height: 5.6),
          paint,
        );
        canvas.restore();
      }
    }
  }

  void _bag(Canvas canvas) {
    final tab = RRect.fromRectAndRadius(
      const Rect.fromLTWH(31, 17, 10, 8),
      const Radius.circular(2),
    );
    canvas.drawRRect(tab, _fill(RewardsTokens.goldDark));
    canvas.drawCircle(const Offset(36, 20), 1.5, _fill(RewardsTokens.cream));
    final body = RRect.fromRectAndRadius(
      const Rect.fromLTWH(26, 23, 20, 23),
      const Radius.circular(3),
    );
    canvas.drawRRect(body, _fill(RewardsTokens.bloodBag));
    canvas.drawRRect(body, _stroke(RewardsTokens.burgundyDark, 1.5));
    canvas.drawPath(
      Path()
        ..moveTo(37, 46)
        ..cubicTo(37, 52, 43, 54, 47, 49),
      _stroke(RewardsTokens.burgundyDark, 2.5),
    );
    canvas.drawPath(
      _drop(const Offset(36, 34), 5.1),
      _fill(RewardsTokens.white),
    );
    canvas.drawLine(
      const Offset(29.2, 27),
      const Offset(29.2, 39),
      _stroke(RewardsTokens.white.withValues(alpha: .42), 1.3),
    );
  }

  @override
  bool shouldRepaint(GalloonerSealPainter oldDelegate) => false;
}

class RewardsCrownPainter extends CustomPainter {
  const RewardsCrownPainter({
    this.color = RewardsTokens.goldPale,
    this.filled = false,
  });

  final Color color;
  final bool filled;

  @override
  void paint(Canvas canvas, Size size) {
    if (filled) {
      final width = size.width;
      final height = size.height;
      canvas.drawPath(
        Path()
          ..moveTo(0, height * .2)
          ..lineTo(width * .28, height * .52)
          ..lineTo(width / 2, 0)
          ..lineTo(width * .72, height * .52)
          ..lineTo(width, height * .2)
          ..lineTo(width * .94, height)
          ..lineTo(width * .06, height)
          ..close(),
        Paint()..color = color,
      );
      return;
    }
    final paint = _stroke(color, 1.3)..strokeJoin = StrokeJoin.round;
    final center = size.width / 2;
    canvas.drawPath(
      Path()
        ..moveTo(2.5, 4.5)
        ..lineTo(5, 13)
        ..lineTo(size.width - 5, 13)
        ..lineTo(size.width - 2.5, 4.5)
        ..lineTo(center + 2.6, 8)
        ..lineTo(center, 3)
        ..lineTo(center - 2.6, 8)
        ..close(),
      paint,
    );
    for (final point in [
      const Offset(2.4, 3.2),
      Offset(center, 1.8),
      Offset(size.width - 2.4, 3.2),
    ]) {
      canvas.drawCircle(point, 1.2, paint);
    }
  }

  @override
  bool shouldRepaint(RewardsCrownPainter oldDelegate) =>
      color != oldDelegate.color || filled != oldDelegate.filled;
}

class BadgeMedal extends CustomPainter {
  const BadgeMedal({required this.tier, required this.state});

  final PreviewMedalTier tier;
  final PreviewMedalState state;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 76, size.height / 82);
    const center = Offset(38, 36);
    final next = state == PreviewMedalState.next;
    final locked = state == PreviewMedalState.locked;
    final (rimLight, rimDark) = tier == PreviewMedalTier.bronze
        ? (RewardsTokens.bronzeLight, RewardsTokens.bronzeDark)
        : (RewardsTokens.silverLight, RewardsTokens.silverDark);
    final light = next
        ? Color.lerp(RewardsTokens.white, rimLight, .55)!
        : rimLight;
    final dark = next
        ? Color.lerp(RewardsTokens.white, rimDark, .55)!
        : rimDark;
    final ribbon = Path()
      ..addPolygon(const [
        Offset(24, 59),
        Offset(52, 59),
        Offset(49, 80),
        Offset(38, 74),
        Offset(27, 80),
      ], true);
    canvas.drawPath(
      ribbon,
      _fill(locked ? RewardsTokens.medalLockedRim : dark),
    );
    canvas.drawCircle(
      center,
      32,
      locked
          ? _fill(RewardsTokens.medalLockedRim)
          : _tone(center, 32, light, dark),
    );
    canvas.drawCircle(
      center,
      28,
      _stroke(
        locked ? RewardsTokens.hairline : dark.withValues(alpha: .65),
        1.2,
      ),
    );
    canvas.drawCircle(
      center,
      25,
      locked
          ? _fill(RewardsTokens.medalLockedFace)
          : _tone(
              center,
              25,
              Color.lerp(light, RewardsTokens.white, .26)!,
              dark,
            ),
    );
    canvas.drawCircle(
      center,
      24,
      _stroke(RewardsTokens.white.withValues(alpha: .26), .8),
    );
    if (locked) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          const Rect.fromLTWH(30, 34, 16, 13),
          const Radius.circular(2),
        ),
        _stroke(RewardsTokens.lockedInk, 1.8),
      );
      canvas.drawPath(
        Path()
          ..moveTo(34, 34)
          ..lineTo(34, 30)
          ..quadraticBezierTo(38, 23, 42, 30)
          ..lineTo(42, 34),
        _stroke(RewardsTokens.lockedInk, 1.8),
      );
      canvas.drawCircle(
        const Offset(38, 40),
        1.15,
        _fill(RewardsTokens.lockedInk),
      );
    } else {
      canvas.drawArc(
        Rect.fromCircle(center: center, radius: 21.5),
        3.33,
        1.30,
        false,
        _stroke(RewardsTokens.white.withValues(alpha: .56), 1.2),
      );
      final emblem = _drop(center, 10.5);
      canvas.drawPath(
        emblem.shift(const Offset(0, 1)),
        _stroke(dark.withValues(alpha: .52), 1.7),
      );
      canvas.drawPath(emblem, _stroke(RewardsTokens.white, 1.7));
    }
    if (next) {
      final ring = Rect.fromCircle(center: center, radius: 36);
      final paint = _stroke(RewardsTokens.silverDark, 1.5);
      for (var i = 0; i < 52; i++) {
        canvas.drawArc(ring, i * 2 * math.pi / 52, .045, false, paint);
      }
    }
    canvas.restore();
  }

  Paint _tone(Offset center, double radius, Color light, Color dark) => Paint()
    ..shader = LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
      colors: [light, dark],
    ).createShader(Rect.fromCircle(center: center, radius: radius));

  @override
  bool shouldRepaint(BadgeMedal oldDelegate) =>
      tier != oldDelegate.tier || state != oldDelegate.state;
}
