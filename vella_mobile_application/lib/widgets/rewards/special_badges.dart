import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../../core/models/rewards_models.dart';
import 'badge_artwork.dart';
import 'rewards_tokens.dart';

const _muted = Color(0xFF796765);
const _border = Color(0xFFEFE6E1);

class SpecialBadgesPreview extends StatelessWidget {
  const SpecialBadgesPreview({super.key, required this.badges});

  static const _featured = [
    SpecialBadgeKind.campaignEvent,
    SpecialBadgeKind.firstTimeDonor,
    SpecialBadgeKind.verifiedDonor,
  ];

  final List<SpecialBadge> badges;

  @override
  Widget build(BuildContext context) {
    if (badges.isEmpty) {
      return Text(
        'No special badges yet.',
        style: RewardsTokens.text(14, color: _muted),
      );
    }

    final byKind = {for (final badge in badges) badge.kind: badge};
    final displayed = [
      for (final kind in _featured) ?byKind[kind],
      ...badges.where((badge) => !_featured.contains(badge.kind)),
    ].take(3);
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final badge in displayed)
          Expanded(child: _SpecialBadgeThumbnail(badge: badge)),
      ],
    );
  }
}

class _SpecialBadgeThumbnail extends StatelessWidget {
  const _SpecialBadgeThumbnail({required this.badge});

  final SpecialBadge badge;

  @override
  Widget build(BuildContext context) {
    final isNew = badge.isEarned && badge.isNew;
    final status = isNew
        ? 'New'
        : badge.isEarned
        ? 'Earned'
        : 'Locked';
    return Semantics(
      container: true,
      excludeSemantics: true,
      label: '${badge.kind.title}, $status',
      child: Column(
        children: [
          SizedBox.square(
            dimension: 70,
            child: Stack(
              fit: StackFit.expand,
              clipBehavior: Clip.none,
              children: [
                SpecialBadgeArtwork(badge: badge),
                if (isNew)
                  PositionedDirectional(
                    top: 4,
                    end: 0,
                    child: DecoratedBox(
                      decoration: const ShapeDecoration(
                        color: Color(0xFF8E1B2E),
                        shape: StadiumBorder(
                          side: BorderSide(color: RewardsTokens.white),
                        ),
                      ),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 3,
                        ),
                        child: Text(
                          'New',
                          style: RewardsTokens.text(
                            9,
                            color: RewardsTokens.white,
                            weight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 5),
          Text(
            badge.kind == SpecialBadgeKind.campaignEvent
                ? 'Campaign\n/ Event'
                : badge.kind.title,
            textAlign: TextAlign.center,
            style: RewardsTokens.text(12.5, weight: FontWeight.w600),
          ),
        ],
      ),
    );
  }
}

class SpecialBadgesCollection extends StatelessWidget {
  const SpecialBadgesCollection({
    super.key,
    required this.badges,
    this.badgeAnchors = const {},
  });

  final List<SpecialBadge> badges;
  final Map<SpecialBadgeKind, GlobalKey> badgeAnchors;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Text(
        'Recognition for milestones, campaigns, and special contributions.\n'
        'These are awarded once and are not tiered.',
        style: RewardsTokens.text(11.5, color: _muted, height: 17 / 11.5),
      ),
      const SizedBox(height: 14),
      if (badges.isEmpty)
        Text(
          'No special badges yet.',
          style: RewardsTokens.text(14, color: _muted),
        )
      else
        LayoutBuilder(
          builder: (context, constraints) {
            const gap = 10.0;
            final cardWidth = (constraints.maxWidth - gap) / 2;
            return Wrap(
              spacing: gap,
              runSpacing: gap,
              children: [
                for (final (index, badge) in badges.indexed)
                  SizedBox(
                    width: cardWidth,
                    child: _SpecialBadgeCard(
                      key: badgeAnchors[badge.kind],
                      badge: badge,
                      entranceOrder: index,
                    ),
                  ),
              ],
            );
          },
        ),
    ],
  );
}

class _SpecialBadgeCard extends StatelessWidget {
  const _SpecialBadgeCard({
    super.key,
    required this.badge,
    required this.entranceOrder,
  });

  final SpecialBadge badge;
  final int entranceOrder;

  @override
  Widget build(BuildContext context) => Container(
    constraints: const BoxConstraints(minHeight: 238),
    padding: const EdgeInsets.fromLTRB(8, 24, 8, 18),
    decoration: BoxDecoration(
      color: RewardsTokens.white,
      border: Border.all(color: _border),
      borderRadius: BorderRadius.circular(RewardsTokens.cardRadius),
      boxShadow: RewardsTokens.cardShadow,
    ),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox.square(
          dimension: 90,
          child: BadgeEntrance(
            order: entranceOrder,
            child: SpecialBadgeArtwork(badge: badge),
          ),
        ),
        const SizedBox(height: 14),
        Text(
          badge.kind.title,
          textAlign: TextAlign.center,
          style: RewardsTokens.text(13, weight: FontWeight.w700),
        ),
        const SizedBox(height: 3),
        Text(
          badge.kind.awardType.toUpperCase(),
          textAlign: TextAlign.center,
          style: RewardsTokens.text(
            9,
            color: _muted,
            weight: FontWeight.w500,
            letterSpacing: .55,
          ),
        ),
        const SizedBox(height: 10),
        _SpecialBadgeStatus(badge: badge),
      ],
    ),
  );
}

class _SpecialBadgeStatus extends StatelessWidget {
  const _SpecialBadgeStatus({required this.badge});

  final SpecialBadge badge;

  @override
  Widget build(BuildContext context) {
    final earned = badge.isEarned;
    final date = badge.earnedAt;
    final label = earned
        ? date == null
              ? 'Earned'
              : 'Earned · ${MaterialLocalizations.of(context).formatShortMonthDay(date)}'
        : 'Awarded by MBD Team';
    final foreground = earned ? const Color(0xFF1D624C) : _muted;
    return Semantics(
      container: true,
      excludeSemantics: true,
      label: earned ? label : 'Locked. $label',
      child: DecoratedBox(
        decoration: ShapeDecoration(
          color: earned ? const Color(0xFFEBF5ED) : const Color(0xFFF0EBE6),
          shape: const StadiumBorder(),
        ),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 8),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                earned ? Icons.check_rounded : Icons.lock_outline_rounded,
                color: foreground,
                size: 14,
              ),
              const SizedBox(width: 4),
              Flexible(
                child: Text(
                  label,
                  textAlign: TextAlign.center,
                  style: RewardsTokens.text(
                    10,
                    color: foreground,
                    weight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class SpecialBadgeArtwork extends StatelessWidget {
  const SpecialBadgeArtwork({super.key, required this.badge});

  final SpecialBadge badge;

  @override
  Widget build(BuildContext context) {
    final suffix = badge.isEarned ? '' : '_locked';
    return Padding(
      padding: const EdgeInsets.all(3),
      child: SvgPicture.asset(
        'assets/images/badges/badge_special_${badge.kind.assetName}$suffix.svg',
        excludeFromSemantics: true,
      ),
    );
  }
}
