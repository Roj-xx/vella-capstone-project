import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../../core/models/rewards_models.dart';
import 'rewards_tokens.dart';
import 'viewport_entrance.dart';

const _softWhite = Color(0xC7FFFFFF);
const _cream = Color(0xFFFFF1C2);
const _amber = Color(0xFFFFB21C);
const _cardRadius = BorderRadius.all(Radius.circular(30));

TextStyle _bannerText(
  double size, {
  Color color = Colors.white,
  FontWeight weight = FontWeight.w800,
  double? height,
  double? letterSpacing,
}) => TextStyle(
  fontFamily: 'BricolageGrotesque',
  fontFamilyFallback: const [
    'system-ui',
    '-apple-system',
    'Segoe UI',
    'sans-serif',
  ],
  fontSize: size,
  color: color,
  fontWeight: weight,
  height: height,
  letterSpacing: letterSpacing,
  fontVariations: [
    ui.FontVariation('wght', weight.value.toDouble()),
    ui.FontVariation('opsz', size.clamp(12.0, 96.0)),
  ],
);

class RewardsSummaryCard extends StatefulWidget {
  const RewardsSummaryCard({
    super.key,
    required this.overview,
    this.expand = false,
  });

  final RewardsOverview overview;
  final bool expand;

  @override
  State<RewardsSummaryCard> createState() => _RewardsSummaryCardState();
}

class _RewardsSummaryCardState extends State<RewardsSummaryCard>
    with AutomaticKeepAliveClientMixin<RewardsSummaryCard> {
  @override
  bool get wantKeepAlive => true;

  @override
  Widget build(BuildContext context) {
    super.build(context);
    return Align(
      alignment: Alignment.topCenter,
      heightFactor: 1,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: widget.expand ? double.infinity : 460,
        ),
        child: DecoratedBox(
          decoration: const BoxDecoration(
            borderRadius: _cardRadius,
            boxShadow: RewardsTokens.cardShadow,
          ),
          child: ClipRRect(
            borderRadius: _cardRadius,
            child: CustomPaint(
              painter: const _BannerSurface(),
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final compact = constraints.maxWidth <= 340;
                  return Padding(
                    padding: compact
                        ? const EdgeInsets.fromLTRB(22, 14, 22, 16)
                        : const EdgeInsets.fromLTRB(30, 17, 30, 19),
                    child: ViewportEntrance(
                      duration: const Duration(milliseconds: 1400),
                      builder: (context, entrance) => _BannerContent(
                        overview: widget.overview,
                        entrance: entrance,
                        compact: compact,
                      ),
                    ),
                  );
                },
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _BannerContent extends StatelessWidget {
  const _BannerContent({
    required this.overview,
    required this.entrance,
    required this.compact,
  });

  final RewardsOverview overview;
  final Animation<double> entrance;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final level = overview.currentLevel;
    final isMax = overview.isMaxLevel;
    final next = level + 1;
    final remaining = math.max(0, overview.xpToNextLevel);
    final format = MaterialLocalizations.of(context).formatDecimal;
    final goalStyle = _bannerText(
      17,
      color: _softWhite,
      weight: FontWeight.w500,
    );
    final levelStyle = _bannerText(15, color: _cream);
    final progress =
        !isMax && overview.nextLevelXp <= overview.currentLevelStartXp
        ? 0.0
        : overview.levelProgress;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: _LevelPill(level: level),
        ),
        const SizedBox(height: 15),
        Row(
          children: [
            Expanded(
              child: Semantics(
                label: '${format(overview.totalXp)} XP',
                excludeSemantics: true,
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: AlignmentDirectional.centerStart,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.baseline,
                    textBaseline: TextBaseline.alphabetic,
                    children: [
                      AnimatedBuilder(
                        animation: entrance,
                        builder: (context, _) => Text(
                          format(
                            (overview.totalXp *
                                    Curves.easeOutCubic.transform(
                                      entrance.value,
                                    ))
                                .round(),
                          ),
                          style:
                              _bannerText(
                                compact ? 52 : 64,
                                height: .9,
                                letterSpacing: compact ? -2.34 : -2.88,
                              ).copyWith(
                                fontFeatures: const [
                                  ui.FontFeature.tabularFigures(),
                                ],
                                shadows: const [
                                  Shadow(
                                    color: Color(0x8C3C0014),
                                    offset: Offset(0, 6),
                                    blurRadius: 24,
                                  ),
                                ],
                              ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Text('XP', style: _bannerText(22, color: _softWhite)),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(width: 10),
            _BannerMascot(compact: compact),
          ],
        ),
        const SizedBox(height: 5),
        if (isMax)
          Text('Maximum level reached (Level $level)', style: goalStyle)
        else
          Text.rich(
            TextSpan(
              style: goalStyle,
              children: [
                TextSpan(
                  text: '$remaining XP',
                  style: _bannerText(17, color: _cream),
                ),
                TextSpan(text: ' to Level $next'),
              ],
            ),
          ),
        const SizedBox(height: 15),
        Row(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Expanded(child: Text('Level $level', style: levelStyle)),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                isMax ? 'Max level' : 'Level $next',
                textAlign: TextAlign.end,
                style: levelStyle,
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        _BannerProgress(progress: progress, entrance: entrance),
      ],
    );
  }
}

class _LevelPill extends StatelessWidget {
  const _LevelPill({required this.level});

  final int level;

  @override
  Widget build(BuildContext context) {
    final shape = BorderRadius.circular(999);
    return ClipRRect(
      borderRadius: shape,
      child: BackdropFilter(
        filter: ui.ImageFilter.blur(sigmaX: 6, sigmaY: 6),
        child: Container(
          padding: const EdgeInsets.fromLTRB(10, 7, 14, 7),
          decoration: BoxDecoration(
            color: const Color(0x24FFFFFF),
            border: Border.all(color: const Color(0x4DFFFFFF)),
            borderRadius: shape,
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const DecoratedBox(
                decoration: BoxDecoration(
                  color: _amber,
                  shape: BoxShape.circle,
                  boxShadow: [BoxShadow(color: _amber, blurRadius: 10)],
                ),
                child: SizedBox.square(dimension: 9),
              ),
              const SizedBox(width: 8),
              Flexible(
                child: Text(
                  'Level $level',
                  style: _bannerText(14, letterSpacing: .28),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _BannerProgress extends StatelessWidget {
  const _BannerProgress({required this.progress, required this.entrance});

  final double progress;
  final Animation<double> entrance;

  static const _curve = Cubic(.2, .8, .2, 1);
  static const _radius = BorderRadius.all(Radius.circular(999));
  static const _trackHeight = 10.0;
  static const _knobSize = 22.0;

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    role: ui.SemanticsRole.progressBar,
    label: 'Progress through current level',
    minValue: '0',
    maxValue: '100',
    value: '${(progress * 100).floor()}%',
    child: AnimatedBuilder(
      animation: entrance,
      child: MediaQuery.disableAnimationsOf(context)
          ? null
          : const _FillSheen(),
      builder: (context, sheen) => LayoutBuilder(
        builder: (context, constraints) {
          final edge =
              constraints.maxWidth *
              progress *
              _curve.transform(entrance.value);
          return SizedBox(
            height: _trackHeight,
            child: Stack(
              clipBehavior: Clip.none,
              fit: StackFit.expand,
              children: [
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: [Color(0xC0080003), Color(0x8C140008)],
                      stops: [0, .75],
                    ),
                    borderRadius: _radius,
                    boxShadow: [
                      BoxShadow(color: Color(0x2EFFFFFF), offset: Offset(0, 1)),
                    ],
                  ),
                ),
                if (progress > 0)
                  Positioned(
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: edge,
                    child: DecoratedBox(
                      decoration: const BoxDecoration(
                        borderRadius: _radius,
                        gradient: LinearGradient(
                          colors: [
                            Color(0xFFFF8A00),
                            _amber,
                            Color(0xFFFFE28A),
                          ],
                          stops: [0, .6, 1],
                        ),
                        boxShadow: [
                          BoxShadow(color: Color(0xA6FFB21C), blurRadius: 18),
                        ],
                      ),
                      child: ClipRRect(borderRadius: _radius, child: sheen),
                    ),
                  ),
                Positioned(
                  left: edge - _knobSize / 2,
                  top: (_trackHeight - _knobSize) / 2,
                  child: Container(
                    width: _knobSize,
                    height: _knobSize,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(color: Colors.white, width: 3),
                      gradient: const RadialGradient(
                        center: Alignment(-.3, -.4),
                        radius: .8,
                        colors: [Colors.white, Color(0xFFFFE8A8), _amber],
                        stops: [0, .45, 1],
                      ),
                      boxShadow: const [
                        BoxShadow(color: Color(0x4DFFB21C), spreadRadius: 5),
                        BoxShadow(
                          color: Color(0x80000000),
                          offset: Offset(0, 4),
                          blurRadius: 12,
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    ),
  );
}

class _FillSheen extends StatelessWidget {
  const _FillSheen();

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
    tween: Tween(begin: 0, end: 1),
    duration: const Duration(milliseconds: 1600),
    builder: (context, delay, child) {
      if (delay < 1) return const SizedBox.shrink();
      return ViewportEntrance(
        duration: const Duration(milliseconds: 1000),
        startWhenPartiallyVisible: true,
        builder: (context, phase) => AnimatedBuilder(
          animation: phase,
          child: child,
          builder: (context, child) => FractionalTranslation(
            translation: Offset(
              -1.2 + 2.4 * Curves.easeInOut.transform(phase.value),
              0,
            ),
            child: child,
          ),
        ),
      );
    },
    child: const DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment(-1, -.17),
          end: Alignment(1, .17),
          colors: [Colors.transparent, Color(0xA6FFFFFF), Colors.transparent],
          stops: [.3, .5, .7],
        ),
      ),
    ),
  );
}

class _BannerMascot extends StatelessWidget {
  const _BannerMascot({required this.compact});

  final bool compact;

  @override
  Widget build(BuildContext context) {
    final width = compact ? 60.0 : 69.0;
    final height = compact ? 73.0 : 84.0;
    const drop = RewardsDropArtwork();
    final artwork = SizedBox(
      width: width,
      height: height,
      child: Stack(
        clipBehavior: Clip.none,
        fit: StackFit.expand,
        children: [
          Transform.translate(
            offset: const Offset(0, 14),
            child: ImageFiltered(
              imageFilter: ui.ImageFilter.blur(sigmaX: 14, sigmaY: 14),
              child: ColorFiltered(
                colorFilter: const ColorFilter.mode(
                  Color(0x8C28000C),
                  BlendMode.srcIn,
                ),
                child: drop,
              ),
            ),
          ),
          drop,
        ],
      ),
    );
    return ExcludeSemantics(
      child: MediaQuery.disableAnimationsOf(context)
          ? artwork
          : ViewportEntrance(
              duration: const Duration(milliseconds: 3000),
              startWhenPartiallyVisible: true,
              builder: (context, phase) => AnimatedBuilder(
                animation: phase,
                child: artwork,
                builder: (context, child) {
                  final pulse = Curves.easeInOut.transform(
                    1 - (2 * phase.value - 1).abs(),
                  );
                  return Transform.translate(
                    offset: Offset(0, -7 * pulse),
                    child: Transform.rotate(
                      angle: -math.pi / 90 * pulse,
                      child: Transform.scale(
                        scale: 1 + .08 * pulse,
                        child: child,
                      ),
                    ),
                  );
                },
              ),
            ),
    );
  }
}

class RewardsDropArtwork extends StatelessWidget {
  const RewardsDropArtwork({super.key, this.bright = false});

  final bool bright;

  static final _bannerSvg = _dropSvg('#ffb3c0', '#ff6f8d', '#e03a62');
  static final _brightSvg = _dropSvg('#FF6B81', '#EE3B57', '#D4243F');

  @override
  Widget build(BuildContext context) => SvgPicture.string(
    bright ? _brightSvg : _bannerSvg,
    excludeFromSemantics: true,
  );

  static String _dropSvg(String top, String middle, String bottom) =>
      '''
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 122">
  <defs>
    <linearGradient id="drop" x1="13" y1="0" x2="84" y2="122" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="$top"/>
      <stop offset=".55" stop-color="$middle"/>
      <stop offset="1" stop-color="$bottom"/>
    </linearGradient>
  </defs>
  <path fill="url(#drop)" d="M50 0C39 15 7 53 7 82C7 105 26 122 50 122S93 105 93 82C93 53 61 15 50 0Z"/>
  <path d="M39 35C31 46 26 58 25 69" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="7" stroke-linecap="round"/>
  <g fill="#ff9db0" opacity=".85">
    <ellipse cx="30" cy="91" rx="8" ry="7"/>
    <ellipse cx="70" cy="91" rx="8" ry="7"/>
  </g>
  <g fill="#3a0a16">
    <circle cx="39" cy="79" r="5"/>
    <circle cx="61" cy="79" r="5"/>
  </g>
  <g fill="#fff">
    <circle cx="38" cy="77.5" r="1.4"/>
    <circle cx="60" cy="77.5" r="1.4"/>
  </g>
  <path d="M42 91Q50 99 58 91" fill="none" stroke="#3a0a16" stroke-width="3.5" stroke-linecap="round"/>
</svg>''';
}

class _BannerSurface extends CustomPainter {
  const _BannerSurface();

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;
    final bounds = Offset.zero & size;
    const angle = 145 * math.pi / 180;
    final direction = Offset(math.sin(angle), -math.cos(angle));
    final halfLength =
        (size.width * direction.dx + size.height * direction.dy) / 2;
    final paint = Paint()
      ..shader = ui.Gradient.linear(
        bounds.center - direction * halfLength,
        bounds.center + direction * halfLength,
        const [Color(0xFFC4143C), Color(0xFF5A0A1F), Color(0xFF2A0510)],
        const [0, .7, 1],
      );
    canvas.drawRect(bounds, paint);
    _glow(
      canvas,
      bounds,
      bounds.bottomLeft,
      .9,
      .8,
      .6,
      const Color(0xB3140008),
    );
    _glow(
      canvas,
      bounds,
      bounds.topRight,
      1.2,
      .9,
      .55,
      const Color(0x73FF788C),
    );
    const stripes = 115 * math.pi / 180;
    canvas.drawRect(
      bounds,
      Paint()
        ..blendMode = BlendMode.softLight
        ..shader = ui.Gradient.linear(
          Offset.zero,
          Offset(math.sin(stripes), -math.cos(stripes)) * 14,
          const [
            Color(0x09FFFFFF),
            Color(0x09FFFFFF),
            Colors.transparent,
            Colors.transparent,
          ],
          const [0, 2 / 14, 2 / 14, 1],
          TileMode.repeated,
        ),
    );
    canvas.drawRRect(
      _cardRadius.toRRect(bounds.deflate(.5)),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0x59FFFFFF), Color(0x14FFFFFF)],
          stops: [0, .45],
        ).createShader(bounds),
    );
  }

  void _glow(
    Canvas canvas,
    Rect bounds,
    Offset center,
    double horizontalRadius,
    double verticalRadius,
    double fade,
    Color color,
  ) {
    final rx = bounds.width * horizontalRadius;
    final ry = bounds.height * verticalRadius;
    canvas.save();
    canvas.translate(center.dx, center.dy);
    canvas.scale(rx, ry);
    canvas.drawRect(
      Rect.fromLTRB(
        -center.dx / rx,
        -center.dy / ry,
        (bounds.right - center.dx) / rx,
        (bounds.bottom - center.dy) / ry,
      ),
      Paint()
        ..shader = ui.Gradient.radial(
          Offset.zero,
          1,
          [color, color.withValues(alpha: 0)],
          [0, fade],
        ),
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(_BannerSurface oldDelegate) => false;
}
