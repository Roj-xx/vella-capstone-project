import 'package:flutter/material.dart';

import '../../core/models/rewards_models.dart';
import '../../core/theme/theme.dart';
import '../../core/utils/responsive.dart';

class GalloonerCard extends StatelessWidget {
  const GalloonerCard({
    super.key,
    required this.overview,
  });

  final RewardsOverview overview;

  @override
  Widget build(BuildContext context) {
    return _RewardsSurface(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const _SectionHeading(
            icon: Icons.favorite_outline_rounded,
            title: 'Gallooner progress',
          ),
          SizedBox(height: context.rs(16)),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                '${overview.verifiedCompletedDonations}',
                style: AppTextStyles.headingLarge.copyWith(
                  color: AppColors.accent_color,
                  fontSize: context.rf(30),
                ),
              ),
              const SizedBox(width: 6),
              Padding(
                padding: const EdgeInsets.only(bottom: 4),
                child: Text(
                  '/ ${overview.galloonerRequiredDonations} verified donations',
                  style: AppTextStyles.muted.copyWith(fontSize: context.rf(13)),
                ),
              ),
            ],
          ),
          SizedBox(height: context.rs(10)),
          ClipRRect(
            borderRadius: BorderRadius.circular(100),
            child: LinearProgressIndicator(
              value: overview.galloonerProgress,
              minHeight: context.rs(8),
              backgroundColor: const Color(0xFFF3DDE0),
              valueColor: const AlwaysStoppedAnimation<Color>(
                AppColors.accent_color,
              ),
            ),
          ),
          SizedBox(height: context.rs(10)),
          Text(
            overview.galloonerStatus,
            style: AppTextStyles.bodyMedium.copyWith(
              color: AppColors.accent_color,
            ),
          ),
          SizedBox(height: context.rs(4)),
          const Text(
            'Only completed donations verified by the MBD Team count toward Gallooner recognition.',
            style: AppTextStyles.muted,
          ),
        ],
      ),
    );
  }
}

class _RewardsSurface extends StatelessWidget {
  const _RewardsSurface({required this.child});

  final Widget child;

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
      child: child,
    );
  }
}

class _SectionHeading extends StatelessWidget {
  const _SectionHeading({
    required this.icon,
    required this.title,
  });

  final IconData icon;
  final String title;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, color: AppColors.accent_color, size: context.rs(20)),
        SizedBox(width: context.rs(8)),
        Text(title, style: AppTextStyles.headingSmall),
      ],
    );
  }
}
