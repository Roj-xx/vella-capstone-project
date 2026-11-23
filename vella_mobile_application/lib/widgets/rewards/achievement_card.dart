import 'package:flutter/material.dart';

import '../../core/models/rewards_models.dart';
import '../../core/theme/theme.dart';
import '../../core/utils/responsive.dart';

class AchievementCard extends StatelessWidget {
  const AchievementCard({
    super.key,
    required this.achievement,
  });

  final AchievementProgress achievement;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: context.rs(168),
      padding: EdgeInsets.all(context.rs(14)),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(context.rs(18)),
        border: Border.all(color: AppColors.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: context.rs(36),
            height: context.rs(36),
            decoration: BoxDecoration(
              color: const Color(0xFFFFF3D6),
              borderRadius: BorderRadius.circular(context.rs(12)),
            ),
            child: const Icon(
              Icons.emoji_events_outlined,
              color: Color(0xFFF79009),
              size: 20,
            ),
          ),
          SizedBox(height: context.rs(12)),
          Text(
            achievement.title,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: AppTextStyles.headingSmall.copyWith(fontSize: 14),
          ),
          SizedBox(height: context.rs(4)),
          Text(
            '${achievement.currentCount} completed',
            style: AppTextStyles.muted.copyWith(fontSize: 12),
          ),
          SizedBox(height: context.rs(12)),
          Wrap(
            spacing: context.rs(4),
            runSpacing: context.rs(4),
            children: AchievementTier.values
                .map(
                  (tier) => _TierChip(
                    tier: tier,
                    isUnlocked: achievement.unlockedTiers.contains(tier),
                  ),
                )
                .toList(),
          ),
        ],
      ),
    );
  }
}

class _TierChip extends StatelessWidget {
  const _TierChip({
    required this.tier,
    required this.isUnlocked,
  });

  final AchievementTier tier;
  final bool isUnlocked;

  String get _label {
    switch (tier) {
      case AchievementTier.bronze:
        return 'Bronze';
      case AchievementTier.silver:
        return 'Silver';
      case AchievementTier.gold:
        return 'Gold';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: context.rs(7),
        vertical: context.rs(4),
      ),
      decoration: BoxDecoration(
        color: isUnlocked ? const Color(0xFFFFF3D6) : const Color(0xFFF2F4F7),
        borderRadius: BorderRadius.circular(100),
      ),
      child: Text(
        _label,
        style: TextStyle(
          fontFamily: AppTextStyles.fontFamily,
          fontSize: 10,
          fontWeight: FontWeight.w700,
          color: isUnlocked ? const Color(0xFFB54708) : AppColors.textMuted,
        ),
      ),
    );
  }
}
