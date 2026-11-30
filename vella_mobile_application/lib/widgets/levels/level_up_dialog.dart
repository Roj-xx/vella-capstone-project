import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'level_badge.dart';
import 'levels_tokens.dart';

/// "You leveled up" pop-up with the level badge. Resolves to true when the
/// donor chooses to view the levels page.
Future<bool?> showLevelUpDialog(BuildContext context, {required int level}) {
  final reduceMotion = MediaQuery.disableAnimationsOf(context);
  return showGeneralDialog<bool>(
    context: context,
    barrierDismissible: true,
    barrierLabel: MaterialLocalizations.of(context).modalBarrierDismissLabel,
    barrierColor: const Color(0xB32A1418),
    transitionDuration: reduceMotion
        ? Duration.zero
        : const Duration(milliseconds: 260),
    pageBuilder: (context, animation, secondaryAnimation) =>
        SafeArea(child: _LevelUpDialog(level: level, reduceMotion: reduceMotion)),
    transitionBuilder: (context, animation, secondaryAnimation, child) {
      final entrance = animation.drive(CurveTween(curve: Curves.easeOutCubic));
      return FadeTransition(opacity: entrance, child: child);
    },
  );
}

class _LevelUpDialog extends StatefulWidget {
  const _LevelUpDialog({required this.level, required this.reduceMotion});

  final int level;
  final bool reduceMotion;

  @override
  State<_LevelUpDialog> createState() => _LevelUpDialogState();
}

class _LevelUpDialogState extends State<_LevelUpDialog>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 2600),
  );

  @override
  void initState() {
    super.initState();
    if (widget.reduceMotion) {
      _controller.value = 1;
    } else {
      _controller.forward();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  // Eased 0..1 progress of the controller between [begin] and [end].
  double _at(double begin, double end, [Curve curve = Curves.easeOutCubic]) =>
      curve.transform(
        ((_controller.value - begin) / (end - begin)).clamp(0.0, 1.0),
      );

  @override
  Widget build(BuildContext context) {
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 340),
        child: Material(
          color: Colors.white,
          borderRadius: BorderRadius.circular(28),
          clipBehavior: Clip.antiAlias,
          child: AnimatedBuilder(
            animation: _controller,
            builder: (context, _) => Padding(
              padding: const EdgeInsets.fromLTRB(24, 28, 24, 20),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SizedBox(height: 190, child: _buildBadgeStage()),
                  const SizedBox(height: 8),
                  _fadeUp(
                    0.35,
                    0.6,
                    Semantics(
                      header: true,
                      child: Text(
                        'Level up!',
                        textAlign: TextAlign.center,
                        style: LevelsTokens.text(
                          26,
                          weight: FontWeight.w800,
                          color: LevelsTokens.burgundy,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 6),
                  _fadeUp(
                    0.45,
                    0.7,
                    Text(
                      'You reached Level ${widget.level}',
                      textAlign: TextAlign.center,
                      style: LevelsTokens.text(17, weight: FontWeight.w600),
                    ),
                  ),
                  const SizedBox(height: 8),
                  _fadeUp(
                    0.55,
                    0.8,
                    Text(
                      'Thank you for helping save lives. Keep donating, '
                      'learning and referring to climb even higher.',
                      textAlign: TextAlign.center,
                      style: LevelsTokens.text(
                        13.5,
                        color: LevelsTokens.muted,
                        height: 1.4,
                      ),
                    ),
                  ),
                  const SizedBox(height: 22),
                  _fadeUp(
                    0.65,
                    0.9,
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        FilledButton(
                          onPressed: () => Navigator.of(context).pop(false),
                          style: FilledButton.styleFrom(
                            backgroundColor: LevelsTokens.burgundy,
                            foregroundColor: Colors.white,
                            minimumSize: const Size.fromHeight(46),
                            shape: const StadiumBorder(),
                            textStyle: LevelsTokens.text(
                              14.5,
                              weight: FontWeight.w600,
                            ),
                          ),
                          child: const Text('Awesome!'),
                        ),
                        const SizedBox(height: 6),
                        TextButton(
                          onPressed: () => Navigator.of(context).pop(true),
                          style: TextButton.styleFrom(
                            foregroundColor: LevelsTokens.burgundy,
                            minimumSize: const Size.fromHeight(44),
                            textStyle: LevelsTokens.text(
                              14,
                              weight: FontWeight.w500,
                            ),
                          ),
                          child: const Text('View levels'),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _fadeUp(double begin, double end, Widget child) {
    final t = _at(begin, end);
    return Opacity(
      opacity: t,
      child: Transform.translate(offset: Offset(0, 14 * (1 - t)), child: child),
    );
  }

  // Glow rings and sparkles behind a badge that pops in with a bounce.
  Widget _buildBadgeStage() {
    final pop = _at(0.0, 0.45, Curves.elasticOut);
    final glow = _at(0.0, 0.5);
    final spin = _controller.value * 2 * math.pi * 0.35;
    return Stack(
      alignment: Alignment.center,
      children: [
        Opacity(
          opacity: 0.55 * glow,
          child: Transform.rotate(
            angle: spin,
            child: CustomPaint(
              size: const Size.square(190),
              painter: _RaysPainter(),
            ),
          ),
        ),
        Transform.scale(
          scale: 0.4 + 0.6 * pop,
          child: Transform.rotate(
            angle: -0.25 * (1 - _at(0.0, 0.45)),
            child: ExcludeSemantics(
              child: LevelBadge(
                label: '${widget.level}',
                state: LevelCardState.current,
                size: 132,
              ),
            ),
          ),
        ),
        for (var i = 0; i < 6; i++) _sparkle(i),
      ],
    );
  }

  Widget _sparkle(int index) {
    final angle = index * math.pi / 3 + 0.4;
    final start = 0.2 + index * 0.05;
    final t = _at(start, start + 0.4);
    final distance = 62 + 30 * t;
    final fade = t < 0.6 ? t / 0.6 : (1 - t) / 0.4;
    return Transform.translate(
      offset: Offset(math.cos(angle) * distance, math.sin(angle) * distance),
      child: Opacity(
        opacity: fade.clamp(0.0, 1.0),
        child: Icon(
          Icons.star_rounded,
          size: 14 + (index % 3) * 4,
          color: LevelsTokens.goldText,
        ),
      ),
    );
  }
}

class _RaysPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final paint = Paint()
      ..shader = RadialGradient(
        colors: [const Color(0x99FFE8A1), const Color(0x00FFE8A1)],
      ).createShader(Rect.fromCircle(center: center, radius: size.width / 2));
    const rays = 10;
    for (var i = 0; i < rays; i++) {
      final start = i * 2 * math.pi / rays;
      canvas.drawArc(
        Rect.fromCircle(center: center, radius: size.width / 2),
        start,
        math.pi / rays,
        true,
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(_RaysPainter oldDelegate) => false;
}
