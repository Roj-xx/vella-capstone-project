import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/models/rewards_models.dart';
import 'badge_artwork.dart';
import 'rewards_tokens.dart';

const _inkMuted = Color(0xFF796765);
const _maroon = Color(0xFF8E1B2E);
const _track = Color(0xFFEFE8E4);
const _cardBorder = Color(0xFFF1E6E0);

enum _TierStatus { earned, inProgress, locked }

class AchievementCard extends StatelessWidget {
  const AchievementCard({
    super.key,
    required this.achievement,
    this.entranceOrder,
  });

  final AchievementProgress achievement;
  final int? entranceOrder;

  @override
  Widget build(BuildContext context) {
    final category = BadgeCategory.forTitle(achievement.title);
    final next = achievement.nextTier;
    final target = next == null ? 0 : achievement.thresholdFor(next);
    final firstBadge = entranceOrder;
    final activity = category?.activityLabel(
      target > 0 ? target : achievement.currentCount,
    );
    final summary = activity == null
        ? achievement.description
        : target > 0
        ? '${achievement.currentCount} of $target $activity'
        : '${achievement.currentCount} $activity';
    return Container(
      constraints: const BoxConstraints(minHeight: 274),
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
      decoration: BoxDecoration(
        color: RewardsTokens.white,
        border: Border.all(color: _cardBorder),
        borderRadius: BorderRadius.circular(20),
        boxShadow: RewardsTokens.cardShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              ExcludeSemantics(
                child: SizedBox(
                  width: 32,
                  child: Icon(
                    category?.icon ?? Icons.workspace_premium_outlined,
                    size: 18,
                    color: category?.color ?? _maroon,
                  ),
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Semantics(
                      header: true,
                      child: Text(
                        achievement.title,
                        style: RewardsTokens.text(18, weight: FontWeight.w600),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      summary,
                      style: RewardsTokens.text(14, color: _inkMuted),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          const Divider(height: 1, thickness: 1, color: _cardBorder),
          const SizedBox(height: 25),
          LayoutBuilder(
            builder: (context, constraints) {
              final columnWidth =
                  constraints.maxWidth / AchievementTier.values.length;
              final artSize = (columnWidth - 10).clamp(0.0, 84.0);
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  for (final tier in AchievementTier.values)
                    Expanded(
                      child: _CollectibleBadge(
                        category: category,
                        tier: tier,
                        status: achievement.isTierUnlocked(tier)
                            ? _TierStatus.earned
                            : tier == next && target > 0
                            ? _TierStatus.inProgress
                            : _TierStatus.locked,
                        target: achievement.thresholdFor(tier),
                        count: achievement.currentCount,
                        earnedAt: achievement.earnedAt[tier],
                        artSize: artSize,
                        entranceOrder: firstBadge == null
                            ? null
                            : firstBadge + tier.index,
                      ),
                    ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}

class _CollectibleBadge extends StatelessWidget {
  const _CollectibleBadge({
    required this.category,
    required this.tier,
    required this.status,
    required this.target,
    required this.count,
    required this.earnedAt,
    required this.artSize,
    required this.entranceOrder,
  });

  final BadgeCategory? category;
  final AchievementTier tier;
  final _TierStatus status;
  final int target;
  final int count;
  final DateTime? earnedAt;
  final double artSize;
  final int? entranceOrder;

  @override
  Widget build(BuildContext context) {
    final date = earnedAt;
    final remaining = math.max(0, target - count);
    final (label, icon, color) = switch (status) {
      _TierStatus.earned => (
        date == null
            ? 'Earned'
            : MaterialLocalizations.of(context).formatShortMonthDay(date),
        Icons.check_rounded,
        const Color(0xFF278853),
      ),
      _TierStatus.inProgress => (
        '$remaining more to go',
        Icons.history_rounded,
        const Color(0xFFB7791F),
      ),
      _TierStatus.locked => (
        target > 0 ? 'Requires $target' : 'Locked',
        Icons.lock_outline_rounded,
        const Color(0xFF8D817D),
      ),
    };
    final statusLabel = switch (status) {
      _TierStatus.earned => date == null ? 'earned' : 'earned $label',
      _TierStatus.inProgress => 'in progress, $label',
      _TierStatus.locked => target > 0 ? 'locked, $label' : 'locked',
    };
    final glowColor = switch (tier) {
      AchievementTier.bronze => RewardsTokens.bronzePodiumLight,
      AchievementTier.silver => RewardsTokens.silverPodiumLight,
      AchievementTier.gold => RewardsTokens.goldLight,
    };
    final order = entranceOrder;
    final artwork = BadgeArtwork(category: category, tier: tier);

    return Semantics(
      label: '${tier.label}, $statusLabel',
      container: true,
      excludeSemantics: true,
      child: Column(
        children: [
          SizedBox.square(
            dimension: artSize,
            child: Stack(
              fit: StackFit.expand,
              children: [
                Center(
                  child: SizedBox.square(
                    dimension: artSize * .58,
                    child: const DecoratedBox(
                      decoration: BoxDecoration(
                        color: RewardsTokens.white,
                        shape: BoxShape.circle,
                      ),
                    ),
                  ),
                ),
                if (status == _TierStatus.earned)
                  DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: RadialGradient(
                        colors: [
                          glowColor.withValues(alpha: .34),
                          glowColor.withValues(alpha: 0),
                        ],
                      ),
                    ),
                  ),
                AnimatedOpacity(
                  duration: MediaQuery.disableAnimationsOf(context)
                      ? Duration.zero
                      : const Duration(milliseconds: 220),
                  opacity: status == _TierStatus.locked ? .53 : 1,
                  child: Padding(
                    padding: const EdgeInsets.all(4),
                    child: order == null
                        ? artwork
                        : BadgeEntrance(order: order, child: artwork),
                  ),
                ),
                PositionedDirectional(
                  end: 3,
                  bottom: 5,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: color,
                      shape: BoxShape.circle,
                      border: Border.all(color: RewardsTokens.white),
                    ),
                    child: SizedBox.square(
                      dimension: 18,
                      child: Icon(icon, color: RewardsTokens.white, size: 12),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          Text(
            tier.label,
            textAlign: TextAlign.center,
            style: RewardsTokens.text(15, weight: FontWeight.w600),
          ),
          const SizedBox(height: 3),
          if (status == _TierStatus.inProgress && target > 0) ...[
            SizedBox(
              width: 64,
              child: LinearProgressIndicator(
                value: (count / target).clamp(0.0, 1.0),
                minHeight: 4,
                borderRadius: BorderRadius.circular(2),
                color: _maroon,
                backgroundColor: _track,
                trackGap: 0,
                stopIndicatorRadius: 0,
              ),
            ),
            const SizedBox(height: 3),
          ],
          Text(
            label,
            textAlign: TextAlign.center,
            style: RewardsTokens.text(13, color: _inkMuted),
          ),
        ],
      ),
    );
  }
}
