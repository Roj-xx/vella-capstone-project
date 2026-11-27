import 'package:flutter/material.dart';

import '../../core/models/rewards_models.dart';
import '../levels/level_badge.dart';
import 'rewards_section_header.dart';
import 'rewards_tokens.dart';

class RewardsLevelTimeline extends StatelessWidget {
  const RewardsLevelTimeline({
    super.key,
    required this.overview,
    this.onSeeAll,
    this.showSectionHeader = true,
    this.onTap,
  });

  final RewardsOverview overview;
  final VoidCallback? onSeeAll;
  final bool showSectionHeader;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final thresholds = RewardsTokens.levelStartXp;
    final current = overview.currentLevel.clamp(1, thresholds.length);
    final title = 'Level $current of ${thresholds.length}';
    final completed = switch (current) {
      1 => '',
      2 => ' Level 1 completed.',
      3 => ' Levels 1 and 2 completed.',
      _ => ' Levels 1 through ${current - 1} completed.',
    };
    final formatXp = MaterialLocalizations.of(context).formatDecimal;

    Widget card = Container(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 16),
      decoration: BoxDecoration(
        color: RewardsTokens.white,
        border: Border.all(color: RewardsTokens.levelCardBorder),
        borderRadius: BorderRadius.circular(RewardsTokens.cardRadius),
        boxShadow: RewardsTokens.cardShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 8,
            runSpacing: 4,
            children: [
              Text(
                title,
                style: RewardsTokens.text(15, weight: FontWeight.w500),
              ),
              Text(
                'XP is never deducted',
                style: RewardsTokens.text(12, color: RewardsTokens.muted),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Semantics(
            label: '$title.$completed',
            excludeSemantics: true,
            child: LayoutBuilder(
              builder: (context, constraints) {
                final slot = constraints.maxWidth / thresholds.length;
                final badgeSize = (slot - 4).clamp(0.0, 54.0);
                return Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Positioned(
                      left: slot / 2,
                      right: slot / 2,
                      top: (badgeSize - _LevelConnector.stroke) / 2,
                      height: _LevelConnector.stroke,
                      child: ExcludeSemantics(
                        child: CustomPaint(
                          painter: _LevelConnector(
                            fraction: (current - 1) / (thresholds.length - 1),
                            direction: Directionality.of(context),
                          ),
                        ),
                      ),
                    ),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        for (final (index, threshold) in thresholds.indexed)
                          Expanded(
                            child: _LevelMilestone(
                              level: index + 1,
                              currentLevel: current,
                              label: '${formatXp(threshold)} XP',
                              badgeSize: badgeSize,
                            ),
                          ),
                      ],
                    ),
                  ],
                );
              },
            ),
          ),
        ],
      ),
    );
    if (onTap != null) {
      card = Semantics(
        label: '$title, ${formatXp(overview.totalXp)} XP. Opens levels',
        button: true,
        onTap: onTap,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap,
          child: card,
        ),
      );
    }

    if (!showSectionHeader) return card;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        RewardsSectionHeader(
          title: 'Your levels',
          actionKey: const Key('levels-see-all'),
          onSeeAll: onSeeAll,
        ),
        const SizedBox(height: 8),
        card,
      ],
    );
  }
}

class _LevelMilestone extends StatelessWidget {
  const _LevelMilestone({
    required this.level,
    required this.currentLevel,
    required this.label,
    required this.badgeSize,
  });

  final int level;
  final int currentLevel;
  final String label;
  final double badgeSize;

  @override
  Widget build(BuildContext context) {
    final current = level == currentLevel;
    final state = current
        ? LevelCardState.current
        : level < currentLevel
        ? LevelCardState.completed
        : LevelCardState.locked;
    return Column(
      children: [
        SizedBox(
          height: badgeSize,
          child: Center(
            child: LevelBadge(
              label: '$level',
              state: state,
              size: current ? badgeSize : badgeSize * .84,
            ),
          ),
        ),
        const SizedBox(height: 10),
        FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(
            label,
            style: RewardsTokens.text(
              current ? 13 : 12,
              color: state == LevelCardState.locked
                  ? RewardsTokens.muted
                  : RewardsTokens.ink,
              weight: current ? FontWeight.w700 : FontWeight.w400,
            ),
          ),
        ),
      ],
    );
  }
}

class _LevelConnector extends CustomPainter {
  const _LevelConnector({required this.fraction, required this.direction});

  static const stroke = 2.0;

  final double fraction;
  final TextDirection direction;

  @override
  void paint(Canvas canvas, Size size) {
    final left = Offset(0, size.height / 2);
    final right = Offset(size.width, size.height / 2);
    final paint = Paint()
      ..color = RewardsTokens.track
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(left, right, paint);
    if (fraction > 0) {
      final (start, end) = direction == TextDirection.ltr
          ? (left, right)
          : (right, left);
      canvas.drawLine(
        start,
        Offset.lerp(start, end, fraction)!,
        paint..color = RewardsTokens.crimson,
      );
    }
  }

  @override
  bool shouldRepaint(_LevelConnector oldDelegate) =>
      fraction != oldDelegate.fraction || direction != oldDelegate.direction;
}
