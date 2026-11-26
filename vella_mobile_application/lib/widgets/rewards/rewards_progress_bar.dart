import 'package:flutter/material.dart';

import 'rewards_tokens.dart';

class RewardsProgressBar extends StatelessWidget {
  const RewardsProgressBar({
    super.key,
    required this.progress,
    this.trackColor = RewardsTokens.track,
    this.height = 10,
    this.knobSize = 16,
    this.label = 'Progress',
    this.fillGradient = const LinearGradient(
      colors: [RewardsTokens.barHighlight, RewardsTokens.gold],
    ),
    this.knobColor = RewardsTokens.gold,
    this.knobBorderColor = RewardsTokens.white,
    this.showHighlight = true,
    this.sheenAnimation,
    this.glowColor = RewardsTokens.crimsonBright,
  });

  final double progress;
  final Color trackColor;
  final double height;
  final double knobSize;
  final String label;
  final Gradient fillGradient;
  final Color knobColor;
  final Color knobBorderColor;
  final bool showHighlight;
  final Animation<double>? sheenAnimation;
  final Color glowColor;

  @override
  Widget build(BuildContext context) {
    final value = progress.clamp(0.0, 1.0);
    final reducedMotion = MediaQuery.disableAnimationsOf(context);
    final sheenAnimation = this.sheenAnimation;
    return Semantics(
      label: label,
      value: '${(value * 100).round()}%',
      child: LayoutBuilder(
        builder: (context, constraints) {
          final width = constraints.maxWidth;
          final size = knobSize.clamp(0.0, width);
          final fill = width * value;
          final center = fill.clamp(size / 2, width - size / 2);
          final radius = BorderRadius.circular(height);
          return SizedBox(
            height: size > height ? size : height,
            child: Stack(
              alignment: AlignmentDirectional.centerStart,
              children: [
                Container(
                  height: height,
                  decoration: BoxDecoration(
                    color: trackColor,
                    borderRadius: radius,
                  ),
                ),
                Container(
                  width: fill,
                  height: height,
                  decoration: BoxDecoration(
                    borderRadius: radius,
                    gradient: fillGradient,
                    boxShadow: sheenAnimation != null
                        ? [
                            BoxShadow(
                              color: glowColor.withValues(alpha: .38),
                              blurRadius: 14,
                            ),
                          ]
                        : null,
                  ),
                  child: sheenAnimation != null && !reducedMotion && fill > 12
                      ? ClipRRect(
                          borderRadius: radius,
                          child: _ProgressSheen(animation: sheenAnimation),
                        )
                      : null,
                ),
                if (showHighlight && fill > 12)
                  PositionedDirectional(
                    start: 6,
                    top: ((size > height ? size : height) - height) / 2 + 1,
                    child: Container(
                      width: fill - 12,
                      height: 4,
                      decoration: BoxDecoration(
                        color: RewardsTokens.goldPale.withValues(alpha: .5),
                        borderRadius: radius,
                      ),
                    ),
                  ),
                if (size > 0)
                  PositionedDirectional(
                    start: center - size / 2,
                    child: Container(
                      width: size,
                      height: size,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: knobColor,
                        border: Border.all(
                          color: knobBorderColor,
                          width: size < 12 ? 2 : 3,
                        ),
                        boxShadow: RewardsTokens.knobShadow,
                      ),
                    ),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _ProgressSheen extends StatelessWidget {
  const _ProgressSheen({required this.animation});

  final Animation<double> animation;

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: animation,
    child: const DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment(-1, -.17),
          end: Alignment(1, .17),
          colors: [Colors.transparent, Color(0x99FFFFFF), Colors.transparent],
          stops: [.3, .5, .7],
        ),
      ),
    ),
    builder: (context, child) {
      if (animation.value <= 0 || animation.value >= 1) {
        return const SizedBox.shrink();
      }
      return FractionalTranslation(
        translation: Offset(
          -1.2 + 2.4 * Curves.easeInOut.transform(animation.value),
          0,
        ),
        child: child,
      );
    },
  );
}
