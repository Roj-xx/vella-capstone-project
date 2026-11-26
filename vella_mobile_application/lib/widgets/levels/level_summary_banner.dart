import 'dart:ui' show lerpDouble;

import 'package:flutter/material.dart';

import '../../core/models/level_roadmap.dart';
import 'level_badge.dart';
import 'levels_tokens.dart';

class LevelSummaryBanner extends SliverPersistentHeaderDelegate {
  const LevelSummaryBanner({
    required this.progress,
    required this.intro,
    required this.extraHeight,
    required this.bannerKey,
  });

  final RoadmapProgress progress;
  final Animation<double> intro;
  final double extraHeight;
  final Key bannerKey;

  static const _verticalPadding = 8.0;

  @override
  double get minExtent => 64 + _verticalPadding * 2 + extraHeight;

  @override
  double get maxExtent => 148 + _verticalPadding * 2 + extraHeight;

  @override
  Widget build(
    BuildContext context,
    double shrinkOffset,
    bool overlapsContent,
  ) {
    final collapse = (shrinkOffset / (maxExtent - minExtent)).clamp(0.0, 1.0);
    final badgeSize = lerpDouble(78, 34, collapse)!;
    final xpSize = lerpDouble(40, 23, collapse)!;
    final title = 'Level ${progress.current.level}';
    final format = MaterialLocalizations.of(context).formatDecimal;
    final radius = BorderRadius.circular(24);
    return ColoredBox(
      key: bannerKey,
      color: collapse == 0 ? Colors.transparent : LevelsTokens.background,
      child: Padding(
        padding: const EdgeInsets.symmetric(
          horizontal: LevelsTokens.side,
          vertical: _verticalPadding,
        ),
        child: DecoratedBox(
          decoration: BoxDecoration(
            borderRadius: radius,
            boxShadow: LevelsTokens.bannerShadow,
          ),
          child: ClipRRect(
            borderRadius: radius,
            child: DecoratedBox(
              decoration: const BoxDecoration(
                gradient: LevelsTokens.bannerGradient,
              ),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  const DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: RadialGradient(
                        center: Alignment(-.9, -.8),
                        radius: .64,
                        colors: [Color(0x45F77D8A), Color(0x00F77D8A)],
                      ),
                    ),
                  ),
                  PositionedDirectional(
                    end: -36,
                    top: 5,
                    child: Transform.rotate(
                      angle: .5,
                      child: Container(
                        width: 152,
                        height: 152,
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(48),
                          border: Border.all(color: const Color(0x20FFFFFF)),
                        ),
                      ),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 21),
                    child: Semantics(
                      label: '$title, ${format(progress.totalXp)} XP',
                      excludeSemantics: true,
                      child: Row(
                        children: [
                          LevelBadge(
                            label: '${progress.current.level}',
                            state: LevelCardState.current,
                            size: badgeSize,
                          ),
                          const SizedBox(width: 21),
                          Expanded(
                            child: Align(
                              alignment: AlignmentDirectional.centerStart,
                              child: FittedBox(
                                fit: BoxFit.scaleDown,
                                alignment: AlignmentDirectional.centerStart,
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      title,
                                      style: LevelsTokens.text(
                                        13,
                                        color: LevelsTokens.goldText,
                                        weight: FontWeight.w700,
                                      ).copyWith(letterSpacing: .7),
                                    ),
                                    SizedBox(
                                      height: lerpDouble(5, 2, collapse),
                                    ),
                                    AnimatedBuilder(
                                      animation: intro,
                                      builder: (context, _) {
                                        final xp =
                                            (progress.totalXp *
                                                    Curves.easeOutCubic
                                                        .transform(intro.value))
                                                .round();
                                        return Text.rich(
                                          TextSpan(
                                            text: format(xp),
                                            style: LevelsTokens.text(
                                              xpSize,
                                              color: LevelsTokens.white,
                                              height: 1,
                                            ).copyWith(letterSpacing: -1),
                                            children: [
                                              TextSpan(
                                                text: ' XP',
                                                style: LevelsTokens.text(
                                                  13,
                                                  color:
                                                      LevelsTokens.bannerSuffix,
                                                ),
                                              ),
                                            ],
                                          ),
                                        );
                                      },
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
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

  @override
  bool shouldRebuild(LevelSummaryBanner oldDelegate) =>
      oldDelegate.progress != progress ||
      oldDelegate.extraHeight != extraHeight ||
      oldDelegate.bannerKey != bannerKey ||
      oldDelegate.intro != intro;
}
