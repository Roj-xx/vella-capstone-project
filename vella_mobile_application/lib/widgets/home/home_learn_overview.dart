import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../learn/learn_daily_insight.dart';
import '../learn/learn_featured_topics.dart';
import '../learn/learn_quick_access.dart';

class HomeLearnOverview extends StatelessWidget {
  const HomeLearnOverview({super.key, required this.onOpenLearn});

  final VoidCallback onOpenLearn;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Row(
        children: [
          Expanded(
            child: Text(
              'Learn',
              style: const TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 16,
                fontWeight: FontWeight.w700,
                color: Color(0xFF101828),
              ),
            ),
          ),
          TextButton(
            onPressed: onOpenLearn,
            style: TextButton.styleFrom(
              minimumSize: const Size(44, 44),
              padding: const EdgeInsets.symmetric(horizontal: 8),
              foregroundColor: AppColors.accent_color,
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'See all',
                  style: AppTextStyles.headingSmall.copyWith(
                    fontSize: 12,
                    color: AppColors.accent_color,
                  ),
                ),
                const SizedBox(width: 2),
                const Icon(Icons.chevron_right_rounded, size: 18),
              ],
            ),
          ),
        ],
      ),
      const SizedBox(height: 4),
      LearnQuickAccess(compact: true, onSelect: (_) => onOpenLearn()),
      LearnFeaturedTopics(compact: true, itemLimit: 3, onTopicTap: onOpenLearn),
      const SizedBox(height: 4),
      Semantics(
        button: true,
        label: 'Open Learn: Did You Know?',
        onTap: onOpenLearn,
        child: GestureDetector(
          onTap: onOpenLearn,
          child: const LearnDailyInsight(compact: true),
        ),
      ),
    ],
  );
}
