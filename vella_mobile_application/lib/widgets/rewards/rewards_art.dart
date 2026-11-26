import 'package:flutter/material.dart';

import '../../core/models/rewards_models.dart';
import 'rewards_tokens.dart';

const rewardsMaroon = Color(0xFF870013);
const rewardsInk = Color(0xFF222222);
const rewardsGold = Color(0xFFF5C451);

TextStyle rewardsType(
  double size, {
  Color color = rewardsInk,
  FontWeight weight = FontWeight.w400,
  double? spacing,
  double height = 1.25,
}) => RewardsTokens.text(
  size,
  color: color,
  weight: weight,
  caps: spacing != null && spacing > 0,
  height: height,
);

enum RewardMetal {
  bronze(
    Color(0xFFFFD7B3),
    Color(0xFFCD8B57),
    Color(0xFF995936),
    Color(0xFF67341F),
  ),
  silver(
    Color(0xFFF3F7FF),
    Color(0xFFC8CDD5),
    Color(0xFF8694AA),
    Color(0xFF46566D),
  ),
  gold(Color(0xFFFFF1B0), rewardsGold, Color(0xFFD19039), Color(0xFF80501C));

  const RewardMetal(this.light, this.middle, this.dark, this.ink);

  final Color light;
  final Color middle;
  final Color dark;
  final Color ink;

  static RewardMetal forTier(AchievementTier tier) => switch (tier) {
    AchievementTier.bronze => bronze,
    AchievementTier.silver => silver,
    AchievementTier.gold => gold,
  };
}

enum RewardEmblemShape {
  shield([
    Offset(50, 5),
    Offset(69, 15),
    Offset(87, 27),
    Offset(87, 53),
    Offset(76, 71),
    Offset(50, 88),
    Offset(24, 71),
    Offset(13, 53),
    Offset(13, 27),
    Offset(31, 15),
  ]),
  medallion([
    Offset(50, 5),
    Offset(75, 12),
    Offset(89, 33),
    Offset(89, 58),
    Offset(73, 77),
    Offset(50, 86),
    Offset(27, 77),
    Offset(11, 58),
    Offset(11, 33),
    Offset(25, 12),
  ]),
  crest([
    Offset(50, 9),
    Offset(80, 9),
    Offset(92, 26),
    Offset(88, 56),
    Offset(75, 72),
    Offset(50, 84),
    Offset(25, 72),
    Offset(12, 56),
    Offset(8, 26),
    Offset(20, 9),
  ]);

  const RewardEmblemShape(this.vertices);

  final List<Offset> vertices;
}

/// Scalable, faceted artwork shared by level emblems, badges and award seals.
class RewardEmblem extends StatelessWidget {
  const RewardEmblem({
    super.key,
    required this.size,
    required this.metal,
    required this.face,
    this.icon,
    this.number,
    this.muted = false,
    this.laurel = false,
    this.shape = RewardEmblemShape.shield,
  });

  final double size;
  final RewardMetal metal;
  final Color face;
  final IconData? icon;
  final int? number;
  final bool muted;
  final bool laurel;
  final RewardEmblemShape shape;

  @override
  Widget build(BuildContext context) {
    final mark = muted ? const Color(0xFFF2EEEE) : metal.light;
    final shadow = muted ? const Color(0xFF6F6872) : metal.ink;

    return ExcludeSemantics(
      child: SizedBox.square(
        dimension: size,
        child: CustomPaint(
          painter: _EmblemPainter(
            metal,
            face,
            shape: shape,
            muted: muted,
            laurel: laurel,
          ),
          child: Center(
            child: Padding(
              padding: EdgeInsets.only(bottom: size * .07),
              child: number != null
                  ? Text(
                      '$number',
                      textScaler: TextScaler.noScaling,
                      style:
                          rewardsType(
                            size * .35,
                            color: mark,
                            weight: FontWeight.w700,
                            height: 1,
                          ).copyWith(
                            shadows: [
                              Shadow(color: shadow, offset: const Offset(0, 2)),
                            ],
                          ),
                    )
                  : Icon(
                      icon,
                      size: size * .32,
                      color: mark,
                      shadows: [
                        Shadow(color: shadow, offset: const Offset(0, 2)),
                      ],
                    ),
            ),
          ),
        ),
      ),
    );
  }
}

class _EmblemPainter extends CustomPainter {
  const _EmblemPainter(
    this.metal,
    this.face, {
    required this.shape,
    required this.muted,
    required this.laurel,
  });

  final RewardMetal metal;
  final Color face;
  final bool muted;
  final bool laurel;
  final RewardEmblemShape shape;
  static const _center = Offset(50, 47);

  Path _polygon(List<Offset> points) => Path()..addPolygon(points, true);

  List<Offset> _inset(double scale) => [
    for (final vertex in shape.vertices) _center + (vertex - _center) * scale,
  ];

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 100, size.height / 100);

    final light = muted
        ? Color.lerp(metal.light, const Color(0xFFF1EDF1), .80)!
        : metal.light;
    final mid = muted
        ? Color.lerp(metal.middle, const Color(0xFFCDC6CD), .80)!
        : metal.middle;
    final dark = muted ? const Color(0xFF9A909B) : metal.dark;
    final ink = muted ? const Color(0xFF776F7C) : metal.ink;
    final enamel = muted ? const Color(0xFF9A909D) : face;
    final vertices = shape.vertices;
    final outer = _polygon(vertices);
    canvas.drawShadow(outer, ink.withValues(alpha: .48), 5, true);
    canvas.drawPath(outer.shift(const Offset(0, 4)), Paint()..color = ink);
    canvas.drawPath(outer, Paint()..color = mid);

    final bevel = _inset(.79);
    final facets = [light, mid, dark, mid, dark, ink, dark, mid, light, mid];
    for (var i = 0; i < vertices.length; i++) {
      final next = (i + 1) % vertices.length;
      canvas.drawPath(
        _polygon([vertices[i], vertices[next], bevel[next], bevel[i]]),
        Paint()..color = facets[i],
      );
    }

    canvas.drawPath(_polygon(bevel), Paint()..color = light);
    final inner = _polygon(_inset(.72));
    canvas.drawPath(
      inner,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Color.lerp(enamel, Colors.white, .22)!,
            enamel,
            Color.lerp(enamel, Colors.black, .32)!,
          ],
          stops: const [0, .45, 1],
        ).createShader(inner.getBounds()),
    );
    canvas.drawPath(
      _polygon(_inset(.61)),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = .75
        ..color = light.withValues(alpha: .52),
    );

    final shine = Path()
      ..moveTo(24, 34)
      ..lineTo(34, 25)
      ..lineTo(50, 16)
      ..lineTo(73, 30)
      ..quadraticBezierTo(49, 28, 24, 43)
      ..close();
    canvas.save();
    canvas.clipPath(inner);
    canvas.drawPath(
      shine,
      Paint()..color = Colors.white.withValues(alpha: .13),
    );
    canvas.restore();

    if (laurel) {
      _paintLaurel(canvas, light);
    } else {
      canvas.drawPath(
        _polygon(const [
          Offset(50, 63),
          Offset(53, 66),
          Offset(50, 69),
          Offset(47, 66),
        ]),
        Paint()..color = light,
      );
    }
    canvas.restore();
  }

  void _paintLaurel(Canvas canvas, Color color) {
    final paint = Paint()..color = color;
    for (final mirrored in [false, true]) {
      canvas.save();
      if (mirrored) {
        canvas.translate(100, 0);
        canvas.scale(-1, 1);
      }
      canvas.drawPath(
        Path()
          ..moveTo(34, 53)
          ..quadraticBezierTo(35, 64, 46, 69),
        Paint()
          ..color = color
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1,
      );
      for (var i = 0; i < 4; i++) {
        final x = 33.0 + i * 2.45;
        final y = 53.0 + i * 3.5;
        canvas.drawPath(
          Path()
            ..moveTo(x + 2, y + 4)
            ..quadraticBezierTo(x - 3, y + 3, x - 3, y - 3)
            ..quadraticBezierTo(x + 2, y - 2, x + 2, y + 4),
          paint,
        );
      }
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(_EmblemPainter old) =>
      metal != old.metal ||
      shape != old.shape ||
      face != old.face ||
      muted != old.muted ||
      laurel != old.laurel;
}
