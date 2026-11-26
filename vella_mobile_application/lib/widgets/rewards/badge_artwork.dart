import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../../core/models/rewards_models.dart';
import 'rewards_tokens.dart';
import 'viewport_entrance.dart';

enum BadgeCategory {
  blood(
    'Blood Donations',
    'verified donation',
    'verified donations',
    Icons.water_drop_outlined,
    Color(0xFF8E1B2E),
  ),
  referrals(
    'Successful Referrals',
    'validated referral',
    'validated referrals',
    Icons.groups_outlined,
    Color(0xFFA6492E),
  ),
  quizzes(
    'Learning Quizzes',
    'unique quiz passed',
    'unique quizzes passed',
    Icons.menu_book_outlined,
    Color(0xFF916000),
  );

  const BadgeCategory(
    this.title,
    this.singular,
    this.plural,
    this.icon,
    this.color,
  );

  final String title;
  final String singular;
  final String plural;
  final IconData icon;
  final Color color;

  static BadgeCategory? forTitle(String title) =>
      values.where((category) => category.title == title).firstOrNull;

  String activityLabel(int count) => count == 1 ? singular : plural;
}

class BadgeArtwork extends StatelessWidget {
  const BadgeArtwork({super.key, required this.category, required this.tier});

  final BadgeCategory? category;
  final AchievementTier tier;

  @override
  Widget build(BuildContext context) {
    final category = this.category;
    if (category == null) {
      return const Icon(
        Icons.workspace_premium_rounded,
        size: 44,
        color: RewardsTokens.goldDark,
      );
    }
    return SvgPicture.asset(
      'assets/images/badges/badge_${category.name}_${tier.name}.svg',
      excludeFromSemantics: true,
    );
  }
}

class BadgeEntrance extends StatelessWidget {
  const BadgeEntrance({super.key, required this.order, required this.child});

  final int order;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final delay = 32 + order.clamp(0, 8).toInt() * 36;
    final duration = delay + 440;
    return ViewportEntrance(
      duration: Duration(milliseconds: duration),
      builder: (context, progress) {
        final entrance = progress.drive(
          CurveTween(
            curve: Interval(delay / duration, 1, curve: Curves.easeOutCubic),
          ),
        );
        return FadeTransition(
          opacity: entrance.drive(Tween(begin: .45, end: 1.0)),
          alwaysIncludeSemantics: true,
          child: SlideTransition(
            position: entrance.drive(
              Tween(begin: const Offset(0, .09), end: Offset.zero),
            ),
            child: ScaleTransition(
              scale: entrance.drive(Tween(begin: .92, end: 1.0)),
              child: child,
            ),
          ),
        );
      },
    );
  }
}
