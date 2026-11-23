import 'package:flutter/material.dart';

import '../../core/models/rewards_models.dart';
import '../../core/theme/theme.dart';
import '../../core/utils/responsive.dart';

class LeaderboardSection extends StatelessWidget {
  const LeaderboardSection({
    super.key,
    required this.leaderboard,
  });

  final LeaderboardPreview leaderboard;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(context.rs(18)),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(context.rs(20)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 14,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: context.rs(44),
            height: context.rs(44),
            decoration: BoxDecoration(
              color: const Color(0xFFFFF3D6),
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.leaderboard_outlined,
              color: Color(0xFFB54708),
            ),
          ),
          SizedBox(width: context.rs(12)),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${leaderboard.category} · ${leaderboard.period}',
                  style: AppTextStyles.headingSmall.copyWith(fontSize: 14),
                ),
                SizedBox(height: context.rs(4)),
                Text(
                  'Your current position',
                  style: AppTextStyles.muted.copyWith(fontSize: 12),
                ),
              ],
            ),
          ),
          Text(
            '#${leaderboard.rank}',
            style: AppTextStyles.headingMedium.copyWith(
              color: AppColors.accent_color,
            ),
          ),
          Text(
            ' / ${leaderboard.totalParticipants}',
            style: AppTextStyles.muted.copyWith(fontSize: 12),
          ),
        ],
      ),
    );
  }
}
