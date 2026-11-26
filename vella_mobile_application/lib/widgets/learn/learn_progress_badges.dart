import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import 'learn_shared.dart';

const learnLessonIds = <String>[
  'components',
  'pathway',
  'preparation',
  'donation-types',
  'blood-types',
  'first-donation',
  'quiz',
  'lesson-components',
  'lesson-donation-safety',
  'lesson-blood-types',
  'lesson-why-donations',
  'lesson-donation-journey',
  'lesson-donor-preparation',
];

class LearnProgressBadges extends StatelessWidget {
  const LearnProgressBadges({
    super.key,
    required this.completed,
    this.points = 0,
  });
  final Set<String> completed;
  final int points;

  static final _badges = <_LearnBadgeData>[
    _LearnBadgeData('First steps', 'Complete 1 lesson', Icons.flag_rounded, 1),
    _LearnBadgeData(
      'Blood curious',
      'Complete 3 lessons',
      Icons.water_drop_rounded,
      3,
    ),
    _LearnBadgeData(
      'Learn explorer',
      'Complete 5 lessons',
      Icons.explore_rounded,
      5,
    ),
    _LearnBadgeData(
      'Vella graduate',
      'Complete all lessons',
      Icons.emoji_events_rounded,
      learnLessonIds.length,
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final total = learnLessonIds.length;
    final done = completed.length;
    final progress = done / total;
    return LearnCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Expanded(
                child: LearnSectionTitle(
                  icon: Icons.auto_awesome_rounded,
                  title: 'Your Learning Journey',
                  subtitle: 'Read, quiz, and earn XP.',
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 7,
                ),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFF4D9),
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Text(
                  '★ $points XP',
                  style: AppTextStyles.headingSmall.copyWith(
                    fontSize: 10,
                    color: const Color(0xFF9A6710),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      done == total
                          ? 'All lessons complete!'
                          : '$done of $total lessons',
                      style: AppTextStyles.headingSmall.copyWith(fontSize: 14),
                    ),
                    const SizedBox(height: 8),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(9),
                      child: TweenAnimationBuilder<double>(
                        tween: Tween(begin: 0, end: progress),
                        duration: const Duration(milliseconds: 750),
                        curve: Curves.easeOutCubic,
                        builder: (context, value, _) => LinearProgressIndicator(
                          value: value,
                          minHeight: 9,
                          color: AppColors.accent_color,
                          backgroundColor: AppColors.alertBackground,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              TweenAnimationBuilder<double>(
                tween: Tween(begin: 0, end: progress * 100),
                duration: const Duration(milliseconds: 750),
                curve: Curves.easeOutCubic,
                builder: (context, value, _) => Text(
                  '${value.round()}%',
                  style: AppTextStyles.headingSmall.copyWith(
                    fontSize: 15,
                    color: AppColors.accent_color,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 17),
          Text(
            'BADGES',
            style: AppTextStyles.muted.copyWith(
              fontSize: 9,
              fontWeight: FontWeight.w800,
              letterSpacing: 1.2,
            ),
          ),
          const SizedBox(height: 9),
          SizedBox(
            height: 115,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: _badges.length,
              separatorBuilder: (_, _) => const SizedBox(width: 9),
              itemBuilder: (context, index) {
                final badge = _badges[index];
                final unlocked = done >= badge.required;
                return AnimatedContainer(
                  duration: const Duration(milliseconds: 350),
                  width: 111,
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: unlocked
                        ? const Color(0xFFFFF8E7)
                        : const Color(0xFFF7F7F7),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                      color: unlocked
                          ? const Color(0xFFF0D58F)
                          : AppColors.divider,
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      AnimatedSwitcher(
                        duration: const Duration(milliseconds: 250),
                        child: Icon(
                          unlocked ? badge.icon : Icons.lock_outline_rounded,
                          key: ValueKey(unlocked),
                          color: unlocked
                              ? const Color(0xFFC28A14)
                              : AppColors.textSecondary,
                          size: 23,
                        ),
                      ),
                      const Spacer(),
                      Text(
                        badge.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTextStyles.bodyMedium.copyWith(fontSize: 10),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        badge.description,
                        maxLines: 2,
                        style: AppTextStyles.muted.copyWith(
                          fontSize: 8,
                          height: 1.25,
                        ),
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 9),
          Text(
            'Progress is kept while this Learn screen is open.',
            style: AppTextStyles.muted.copyWith(fontSize: 9),
          ),
        ],
      ),
    );
  }
}

class _LearnBadgeData {
  const _LearnBadgeData(this.title, this.description, this.icon, this.required);
  final String title, description;
  final IconData icon;
  final int required;
}
