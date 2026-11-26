import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/models/rewards_models.dart';
import '../../core/theme/app_colors.dart';
import 'achievement_card.dart';
import 'badge_artwork.dart';
import 'badge_unlock_dialog.dart';
import 'rewards_section_header.dart';
import 'rewards_tokens.dart';
import 'special_badges.dart';

const _badgeBorder = Color(0xFFF1E6E0);
const _badgeSurface = Color(0xFFFFFEFE);
const _badgeMaroon = Color(0xFF8E1B2E);
const _badgeMuted = Color(0xFF796765);
const _badgeRowRadius = 16.0;

enum _BadgeTab {
  progressive('Progressive'),
  special('Special');

  const _BadgeTab(this.label);

  final String label;
}

class BadgesPreviewCard extends StatefulWidget {
  const BadgesPreviewCard({
    super.key,
    required this.achievements,
    required this.specialBadges,
    this.onSeeAll,
    this.badgeActions = const [],
    this.showUnlockDemo = false,
  });

  final List<AchievementProgress> achievements;
  final List<SpecialBadge> specialBadges;
  final VoidCallback? onSeeAll;
  final List<VoidCallback?> badgeActions;
  final bool showUnlockDemo;

  @override
  State<BadgesPreviewCard> createState() => _BadgesPreviewCardState();
}

class _BadgesPreviewCardState extends State<BadgesPreviewCard>
    with AutomaticKeepAliveClientMixin {
  _BadgeTab _tab = _BadgeTab.progressive;

  @override
  bool get wantKeepAlive => _tab != _BadgeTab.progressive;

  void _select(_BadgeTab tab) {
    if (_tab == tab) return;
    setState(() => _tab = tab);
    updateKeepAlive();
  }

  void _viewAll() {
    final achievements = widget.achievements;
    final specialBadges = widget.specialBadges;
    final initialTab = _tab;
    final showUnlockDemo = widget.showUnlockDemo;
    Navigator.of(context).push<void>(
      MaterialPageRoute(
        settings: const RouteSettings(name: 'Badges'),
        builder: (context) => _BadgeCollection(
          achievements: achievements,
          specialBadges: specialBadges,
          initialTab: initialTab,
          showUnlockDemo: showUnlockDemo,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final List<Widget> badges = switch (_tab) {
      _BadgeTab.progressive => [
        for (final (i, achievement) in widget.achievements.indexed)
          _ProgressiveBadgeTile(
            achievement: achievement,
            onTap: widget.badgeActions.elementAtOrNull(i),
          ),
      ],
      _BadgeTab.special => [SpecialBadgesPreview(badges: widget.specialBadges)],
    };
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        RewardsSectionHeader(
          title: 'Badges',
          label: 'View all',
          actionKey: const Key('badges-see-all'),
          onSeeAll: widget.onSeeAll ?? _viewAll,
        ),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: RewardsTokens.white,
            border: Border.all(color: _badgeBorder),
            borderRadius: BorderRadius.circular(RewardsTokens.cardRadius),
            boxShadow: RewardsTokens.cardShadow,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _BadgeTabs(selected: _tab, onSelected: _select),
              for (final badge in badges) ...[
                const SizedBox(height: 12),
                badge,
              ],
            ],
          ),
        ),
      ],
    );
  }
}

class _BadgeTabs extends StatelessWidget {
  const _BadgeTabs({
    required this.selected,
    required this.onSelected,
    this.compact = false,
  });

  final _BadgeTab selected;
  final ValueChanged<_BadgeTab> onSelected;
  final bool compact;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(4),
    decoration: BoxDecoration(
      color: const Color(0xFFF7EFEC),
      border: Border.all(color: _badgeBorder),
      borderRadius: BorderRadius.circular(_badgeRowRadius),
    ),
    child: Row(
      children: [
        for (final tab in _BadgeTab.values)
          Expanded(
            child: Semantics(
              selected: selected == tab,
              child: TextButton(
                onPressed: () => onSelected(tab),
                style: TextButton.styleFrom(
                  minimumSize: Size(0, compact ? 36 : RewardsTokens.tapSize),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 4,
                    vertical: 6,
                  ),
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                  backgroundColor: selected == tab
                      ? RewardsTokens.burgundyDark
                      : Colors.transparent,
                  foregroundColor: selected == tab
                      ? RewardsTokens.white
                      : _badgeMuted,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(11),
                  ),
                  textStyle: RewardsTokens.text(13, weight: FontWeight.w700),
                ),
                child: Text(tab.label, textAlign: TextAlign.center),
              ),
            ),
          ),
      ],
    ),
  );
}

class _ProgressiveBadgeTile extends StatelessWidget {
  const _ProgressiveBadgeTile({required this.achievement, this.onTap});

  final AchievementProgress achievement;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final highest = AchievementTier.values.reversed
        .where(achievement.isTierUnlocked)
        .firstOrNull;
    final earned = highest != null;
    final next = achievement.nextTier;
    final tier = highest ?? next ?? AchievementTier.bronze;
    final target = next == null ? 0 : achievement.thresholdFor(next);
    final remaining = achievement.remainingForNextTier;
    final category = BadgeCategory.forTitle(achievement.title);
    final requirement =
        category?.activityLabel(remaining) ??
        (remaining == 1 ? 'activity' : 'activities');
    return _BadgeRow(
      earned: earned,
      onTap: onTap,
      artwork: BadgeArtwork(
        category: tier == AchievementTier.bronze ? category : null,
        tier: tier,
      ),
      title: achievement.title,
      status: '${tier.label} · ${earned ? 'Earned' : 'In progress'}',
      supporting: [
        if (next != null && target > 0) ...[
          const SizedBox(height: 12),
          _BadgeProgress(
            count: achievement.currentCount,
            target: target,
            tier: next,
          ),
          const SizedBox(height: 6),
          Text(
            'Next: ${next.label} · $remaining more $requirement',
            style: RewardsTokens.text(13, color: _badgeMuted),
          ),
        ] else if (next == null) ...[
          const SizedBox(height: 10),
          Text(
            'All tiers earned',
            style: RewardsTokens.text(13, color: _badgeMuted),
          ),
        ],
      ],
    );
  }
}

class _BadgeProgress extends StatelessWidget {
  const _BadgeProgress({
    required this.count,
    required this.target,
    required this.tier,
  });

  final int count;
  final int target;
  final AchievementTier tier;

  @override
  Widget build(BuildContext context) {
    final track = LinearProgressIndicator(
      value: (count / target).clamp(0.0, 1.0),
      semanticsLabel: 'Progress to ${tier.label}, $count of $target',
      color: _badgeMaroon,
      backgroundColor: const Color(0xFFF3E9D8),
      minHeight: 6,
      borderRadius: BorderRadius.circular(3),
      trackGap: 0,
      stopIndicatorRadius: 0,
    );
    final label = ExcludeSemantics(
      child: Text(
        '$count of $target',
        textAlign: TextAlign.end,
        style: RewardsTokens.text(
          14,
          color: _badgeMaroon,
          weight: FontWeight.w700,
        ),
      ),
    );
    return LayoutBuilder(
      builder: (context, constraints) {
        final inline =
            constraints.maxWidth >= MediaQuery.textScalerOf(context).scale(110);
        return inline
            ? Row(
                children: [
                  Expanded(child: track),
                  const SizedBox(width: 8),
                  ConstrainedBox(
                    constraints: const BoxConstraints(minWidth: 50),
                    child: label,
                  ),
                ],
              )
            : Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [label, const SizedBox(height: 4), track],
              );
      },
    );
  }
}

class _BadgeRow extends StatelessWidget {
  const _BadgeRow({
    required this.artwork,
    required this.title,
    required this.status,
    required this.earned,
    required this.supporting,
    this.onTap,
  });

  final Widget artwork;
  final String title;
  final String status;
  final bool earned;
  final List<Widget> supporting;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    const shape = RoundedRectangleBorder(
      side: BorderSide(color: _badgeBorder),
      borderRadius: BorderRadius.all(Radius.circular(_badgeRowRadius)),
    );
    return Material(
      color: _badgeSurface,
      shape: shape,
      child: InkWell(
        customBorder: shape,
        onTap: onTap,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 142),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: LayoutBuilder(
              builder: (context, constraints) {
                final compact = constraints.maxWidth < 240;
                final artSize = compact ? 62.0 : 80.0;
                return Row(
                  children: [
                    ExcludeSemantics(
                      child: SizedBox.square(
                        dimension: artSize,
                        child: Stack(
                          alignment: Alignment.center,
                          children: [
                            Padding(
                              padding: const EdgeInsetsDirectional.only(
                                start: 4,
                              ),
                              child: SizedBox.square(
                                dimension: artSize - 14,
                                child: artwork,
                              ),
                            ),
                            PositionedDirectional(
                              bottom: 3,
                              end: 0,
                              child: DecoratedBox(
                                decoration: BoxDecoration(
                                  color: earned
                                      ? const Color(0xFF278853)
                                      : const Color(0xFFB7791F),
                                  shape: BoxShape.circle,
                                  border: Border.all(color: _badgeSurface),
                                ),
                                child: SizedBox.square(
                                  dimension: 16,
                                  child: Icon(
                                    earned
                                        ? Icons.check_rounded
                                        : Icons.history_rounded,
                                    color: Colors.white,
                                    size: 11,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    SizedBox(width: compact ? 12 : 16),
                    Expanded(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Text(
                            title,
                            style: RewardsTokens.text(
                              17,
                              weight: FontWeight.w700,
                            ),
                          ),
                          Text(
                            status,
                            style: RewardsTokens.text(14, color: _badgeMuted),
                          ),
                          ...supporting,
                        ],
                      ),
                    ),
                  ],
                );
              },
            ),
          ),
        ),
      ),
    );
  }
}

class _BadgeCollection extends StatefulWidget {
  const _BadgeCollection({
    required this.achievements,
    required this.specialBadges,
    required this.initialTab,
    required this.showUnlockDemo,
  });

  final List<AchievementProgress> achievements;
  final List<SpecialBadge> specialBadges;
  final _BadgeTab initialTab;
  final bool showUnlockDemo;

  @override
  State<_BadgeCollection> createState() => _BadgeCollectionState();
}

class _BadgeCollectionState extends State<_BadgeCollection> {
  late final _achievementAnchors = List.generate(
    widget.achievements.length,
    (_) => GlobalKey(),
  );
  late final _specialBadgeAnchors = {
    for (final badge in widget.specialBadges) badge.kind: GlobalKey(),
  };
  late _BadgeTab _tab = widget.initialTab;
  late List<AchievementProgress> _achievements = List.of(widget.achievements);
  late List<SpecialBadge> _specialBadges = List.of(widget.specialBadges);
  bool _unlockInProgress = false;
  double get _collectionInset => _tab == _BadgeTab.special ? 20 : 16;

  int get _nextDemoIndex => switch (_tab) {
    _BadgeTab.progressive => _achievements.indexWhere((achievement) {
      final next = achievement.nextTier;
      return next != null && achievement.thresholdFor(next) > 0;
    }),
    _BadgeTab.special => _specialBadges.indexWhere((badge) => !badge.isEarned),
  };

  Future<void> _demoUnlock() async {
    if (_unlockInProgress) return;
    final index = _nextDemoIndex;
    if (index < 0) {
      setState(() {
        switch (_tab) {
          case _BadgeTab.progressive:
            _achievements = List.of(widget.achievements);
          case _BadgeTab.special:
            _specialBadges = List.of(widget.specialBadges);
        }
      });
      return;
    }

    _unlockInProgress = true;
    try {
      switch (_tab) {
        case _BadgeTab.progressive:
          await _unlockProgressiveBadge(index);
        case _BadgeTab.special:
          await _unlockSpecialBadge(index);
      }
    } finally {
      _unlockInProgress = false;
    }
  }

  Future<void> _unlockProgressiveBadge(int index) async {
    final achievement = _achievements[index];
    final tier = achievement.nextTier!;
    final threshold = achievement.thresholdFor(tier);
    final category = BadgeCategory.forTitle(achievement.title);
    final activity =
        category?.activityLabel(threshold) ??
        (threshold == 1 ? 'activity' : 'activities');
    setState(() {
      _achievements[index] = AchievementProgress(
        title: achievement.title,
        description: achievement.description,
        currentCount: math.max(achievement.currentCount, threshold),
        tierThresholds: achievement.tierThresholds,
        unlockedTiers: {...achievement.unlockedTiers, tier},
        earnedAt: {...achievement.earnedAt, tier: DateTime.now()},
      );
    });
    await _showUnlockedBadge(
      anchorKey: _achievementAnchors[index],
      heading: '${tier.label} badge unlocked',
      title: achievement.title,
      detail: 'You reached $threshold $activity',
      artwork: BadgeArtwork(category: category, tier: tier),
    );
  }

  Future<void> _unlockSpecialBadge(int index) async {
    final badge = SpecialBadge(
      kind: _specialBadges[index].kind,
      isEarned: true,
      earnedAt: DateTime.now(),
    );
    setState(() => _specialBadges[index] = badge);
    await _showUnlockedBadge(
      anchorKey: _specialBadgeAnchors[badge.kind],
      heading: 'Special badge unlocked',
      title: badge.kind.title,
      detail: 'This badge was added to your demo collection.',
      artwork: SpecialBadgeArtwork(badge: badge),
    );
  }

  Future<void> _showUnlockedBadge({
    required GlobalKey? anchorKey,
    required String heading,
    required String title,
    required String detail,
    required Widget artwork,
  }) async {
    final viewBadge = await showBadgeUnlockDialog(
      context,
      heading: heading,
      title: title,
      detail: detail,
      artwork: artwork,
    );
    if (!mounted || viewBadge != true) return;

    final anchor = anchorKey?.currentContext;
    if (anchor == null || !anchor.mounted) return;
    await Scrollable.ensureVisible(
      anchor,
      alignment: .06,
      duration: MediaQuery.disableAnimationsOf(anchor)
          ? Duration.zero
          : const Duration(milliseconds: 360),
      curve: Curves.easeOutCubic,
    );
  }

  @override
  Widget build(BuildContext context) => AnnotatedRegion<SystemUiOverlayStyle>(
    value: const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
      statusBarBrightness: Brightness.dark,
      systemNavigationBarColor: AppColors.background,
      systemNavigationBarIconBrightness: Brightness.dark,
    ),
    child: Scaffold(
      backgroundColor: AppColors.background,
      body: Column(
        children: [
          _BadgeCollectionHeader(
            tab: _tab,
            horizontalInset: _collectionInset,
            onSelected: (tab) => setState(() => _tab = tab),
          ),
          Expanded(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 540),
                child: SingleChildScrollView(
                  key: PageStorageKey(_tab),
                  primary: false,
                  padding: EdgeInsets.fromLTRB(
                    _collectionInset,
                    14,
                    _collectionInset,
                    24 + MediaQuery.paddingOf(context).bottom,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      ...switch (_tab) {
                        _BadgeTab.progressive => [
                          Text(
                            'Earn higher tiers as you take part. Earlier tiers are always kept.',
                            style: RewardsTokens.text(14, color: _badgeMuted),
                          ),
                          for (final (index, achievement)
                              in _achievements.indexed) ...[
                            SizedBox(height: index == 0 ? 12 : 16),
                            AchievementCard(
                              key: _achievementAnchors[index],
                              achievement: achievement,
                              entranceOrder:
                                  index * AchievementTier.values.length,
                            ),
                          ],
                        ],
                        _BadgeTab.special => [
                          SpecialBadgesCollection(
                            badges: _specialBadges,
                            badgeAnchors: _specialBadgeAnchors,
                          ),
                        ],
                      },
                      if (widget.showUnlockDemo &&
                          (_tab == _BadgeTab.progressive ||
                              _specialBadges.isNotEmpty)) ...[
                        const SizedBox(height: 14),
                        OutlinedButton.icon(
                          onPressed: _demoUnlock,
                          icon: const Icon(
                            Icons.auto_awesome_outlined,
                            size: 17,
                          ),
                          label: Text(
                            _nextDemoIndex < 0
                                ? 'Reset badge demo'
                                : 'Demo badge unlock',
                          ),
                          style: OutlinedButton.styleFrom(
                            minimumSize: const Size.fromHeight(48),
                            backgroundColor: const Color(0xFFFFF9E9),
                            foregroundColor: const Color(0xFF74500B),
                            side: const BorderSide(color: Color(0xFFE4C88D)),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(16),
                            ),
                            textStyle: RewardsTokens.text(
                              12,
                              weight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

class _BadgeCollectionHeader extends StatelessWidget {
  const _BadgeCollectionHeader({
    required this.tab,
    required this.horizontalInset,
    required this.onSelected,
  });

  final _BadgeTab tab;
  final double horizontalInset;
  final ValueChanged<_BadgeTab> onSelected;

  @override
  Widget build(BuildContext context) => Stack(
    children: [
      Positioned.fill(
        bottom: 26,
        child: ClipRect(
          child: DecoratedBox(
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  RewardsTokens.wine,
                  RewardsTokens.burgundyDark,
                  RewardsTokens.crimson,
                ],
              ),
            ),
            child: Stack(
              children: [
                PositionedDirectional(
                  top: -70,
                  end: -70,
                  child: Container(
                    width: 210,
                    height: 210,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: const Color(0x0CFFFFFF),
                        width: 24,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
      Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 540),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SafeArea(
                bottom: false,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(minHeight: 128),
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(20, 28, 20, 24),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        IconButton(
                          onPressed: () => Navigator.maybePop(context),
                          tooltip: MaterialLocalizations.of(
                            context,
                          ).backButtonTooltip,
                          icon: const Icon(
                            Icons.arrow_back_ios_new_rounded,
                            size: 14,
                          ),
                          style: IconButton.styleFrom(
                            minimumSize: const Size.square(
                              RewardsTokens.tapSize,
                            ),
                            foregroundColor: RewardsTokens.white,
                            backgroundColor: const Color(0x24FFFFFF),
                            side: const BorderSide(color: Color(0x26FFFFFF)),
                            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Semantics(
                                  header: true,
                                  child: Text(
                                    'Badges',
                                    style: RewardsTokens.text(
                                      22,
                                      color: RewardsTokens.white,
                                      weight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  'Your achievement collection',
                                  style: RewardsTokens.text(
                                    13,
                                    color: RewardsTokens.heroCaption,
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
              Padding(
                padding: EdgeInsets.symmetric(horizontal: horizontalInset),
                child: _BadgeTabs(
                  selected: tab,
                  onSelected: onSelected,
                  compact: true,
                ),
              ),
            ],
          ),
        ),
      ),
    ],
  );
}
