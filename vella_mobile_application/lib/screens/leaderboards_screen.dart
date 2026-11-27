import 'dart:ui' show ImageFilter;

import 'package:flutter/material.dart';

import '../core/models/leaderboard.dart';
import '../core/models/rewards_models.dart';
import '../core/theme/app_colors.dart';
import '../services/leaderboard_service.dart';
import '../widgets/rewards/leaderboard_section.dart';
import '../widgets/rewards/rewards_tokens.dart';

const _burgundy = Color(0xFF7A0A1E);
const _surface = Color(0xFFFAF8F6);
const _border = Color(0xFFEEE5DF);

class LeaderboardsScreen extends StatefulWidget {
  const LeaderboardsScreen({super.key, required this.service});

  final LeaderboardService service;

  @override
  State<LeaderboardsScreen> createState() => _LeaderboardsScreenState();
}

class _LeaderboardsScreenState extends State<LeaderboardsScreen> {
  static const _previewLimit = 5;

  LeaderboardCategory _category = LeaderboardCategory.overallXp;

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: widget.service,
    builder: (context, _) => _buildLeaderboard(widget.service.results),
  );

  Widget _buildLeaderboard(LeaderboardResults results) {
    final rankings = results.categories[_category]!;
    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 540),
            child: Column(
              children: [
                _Header(category: _category),
                _CategoryTabs(
                  selected: _category,
                  onSelected: (category) =>
                      setState(() => _category = category),
                ),
                Expanded(
                  child: CustomScrollView(
                    key: PageStorageKey(_category),
                    slivers: [
                      SliverPadding(
                        padding: const EdgeInsets.fromLTRB(16, 16, 16, 20),
                        sliver: SliverList.list(
                          children: [
                            _PeriodTabs(
                              selected: LeaderboardService.effectivePeriod(
                                _category,
                                widget.service.period,
                              ),
                              allTimeOnly:
                                  _category ==
                                  LeaderboardCategory.bloodDonations,
                              onSelected: widget.service.setPeriod,
                            ),
                            const SizedBox(height: 12),
                            _VisibilityCard(
                              visible: results.visible,
                              onChanged: widget.service.setVisibility,
                            ),
                            const SizedBox(height: 20),
                            _PodiumCard(
                              rankings: rankings,
                              category: _category,
                              visible: results.visible,
                              onJoin: () => widget.service.setVisibility(true),
                            ),
                            if (results.visible &&
                                rankings.entries.isEmpty) ...[
                              const SizedBox(height: 16),
                              _StatusCard(message: _category.emptyMessage),
                            ],
                          ],
                        ),
                      ),
                      if (results.visible) _rankedDonors(rankings),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _rankedDonors(CategoryRankings rankings) {
    final donors = [
      for (final (index, donor) in rankings.entries.indexed)
        if (index >= 3 || donor.isCurrentUser) donor,
    ];
    return SliverPadding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 6),
      sliver: SliverList.list(
        children: [
          for (final (index, donor) in donors.take(_previewLimit).indexed)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: _RankingTile(
                entry: donor,
                unit: _category.unit,
                index: index,
              ),
            ),
          if (donors.length > _previewLimit)
            OutlinedButton(
              onPressed: () => _showAllRankings(_category, rankings.entries),
              style: OutlinedButton.styleFrom(
                foregroundColor: _burgundy,
                side: const BorderSide(color: _border),
                minimumSize: const Size.fromHeight(48),
                textStyle: RewardsTokens.text(13, weight: FontWeight.w700),
              ),
              child: const Text('See all'),
            ),
        ],
      ),
    );
  }

  void _showAllRankings(
    LeaderboardCategory category,
    List<LeaderboardEntry> entries,
  ) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      constraints: const BoxConstraints(maxWidth: 540),
      backgroundColor: Colors.white,
      builder: (context) => FractionallySizedBox(
        heightFactor: .8,
        child: SafeArea(
          top: false,
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 8, 4),
                child: Row(
                  children: [
                    Expanded(
                      child: Semantics(
                        header: true,
                        child: Text(
                          '${category.label} rankings',
                          style: RewardsTokens.text(
                            18,
                            weight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),
                    IconButton(
                      tooltip: MaterialLocalizations.of(
                        context,
                      ).closeButtonTooltip,
                      onPressed: () => Navigator.pop(context),
                      icon: const Icon(Icons.close_rounded, color: _burgundy),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: ListView.separated(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
                  itemCount: entries.length,
                  separatorBuilder: (context, index) =>
                      const SizedBox(height: 12),
                  itemBuilder: (context, index) => _RankingTile(
                    entry: entries[index],
                    unit: category.unit,
                    index: index,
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

class _Header extends StatelessWidget {
  const _Header({required this.category});
  final LeaderboardCategory category;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
    child: Row(
      children: [
        IconButton(
          tooltip: MaterialLocalizations.of(context).backButtonTooltip,
          onPressed: () => Navigator.maybePop(context),
          icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 15),
          style: IconButton.styleFrom(
            minimumSize: const Size.square(44),
            backgroundColor: const Color(0xFFF6F1ED),
            foregroundColor: _burgundy,
            side: const BorderSide(color: _border),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Semantics(
                header: true,
                child: Text(
                  'Leaderboard',
                  style: RewardsTokens.text(22, weight: FontWeight.w700),
                ),
              ),
              const SizedBox(height: 3),
              Text(
                category.label,
                style: RewardsTokens.text(
                  13,
                  color: RewardsTokens.leaderboardMuted,
                ),
              ),
            ],
          ),
        ),
      ],
    ),
  );
}

class _CategoryTabs extends StatelessWidget {
  const _CategoryTabs({required this.selected, required this.onSelected});
  final LeaderboardCategory selected;
  final ValueChanged<LeaderboardCategory> onSelected;

  @override
  Widget build(BuildContext context) => Container(
    decoration: const BoxDecoration(
      color: _surface,
      border: Border(bottom: BorderSide(color: _border)),
    ),
    padding: const EdgeInsets.fromLTRB(16, 10, 16, 16),
    child: IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (final category in LeaderboardCategory.values)
            Expanded(
              child: Semantics(
                selected: selected == category,
                child: Material(
                  color: Colors.transparent,
                  child: InkWell(
                    onTap: () => onSelected(category),
                    child: Container(
                      constraints: const BoxConstraints(minHeight: 52),
                      alignment: Alignment.center,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 2,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        border: Border(
                          bottom: BorderSide(
                            color: selected == category ? _burgundy : _border,
                            width: selected == category ? 2 : 1,
                          ),
                        ),
                      ),
                      child: ConstrainedBox(
                        constraints: BoxConstraints(
                          maxWidth:
                              category == LeaderboardCategory.bloodDonations
                              ? 76
                              : double.infinity,
                        ),
                        child: Text(
                          category.label,
                          textAlign: TextAlign.center,
                          style: RewardsTokens.text(
                            11,
                            color: selected == category
                                ? _burgundy
                                : RewardsTokens.leaderboardMuted,
                            weight: selected == category
                                ? FontWeight.w700
                                : FontWeight.w500,
                          ),
                        ),
                      ),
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

class _PeriodTabs extends StatelessWidget {
  const _PeriodTabs({
    required this.selected,
    required this.allTimeOnly,
    required this.onSelected,
  });
  final LeaderboardPeriod selected;
  final bool allTimeOnly;
  final ValueChanged<LeaderboardPeriod> onSelected;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 8,
    runSpacing: 6,
    crossAxisAlignment: WrapCrossAlignment.center,
    children: [
      for (final period in LeaderboardPeriod.values)
        Semantics(
          selected: selected == period,
          button: true,
          enabled: !(allTimeOnly && period == LeaderboardPeriod.monthly),
          child: Material(
            color: selected == period ? _burgundy : Colors.transparent,
            shape: StadiumBorder(
              side: BorderSide(color: selected == period ? _burgundy : _border),
            ),
            child: InkWell(
              customBorder: const StadiumBorder(),
              onTap: allTimeOnly && period == LeaderboardPeriod.monthly
                  ? null
                  : () => onSelected(period),
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 7,
                ),
                child: Text(
                  period.label,
                  style: RewardsTokens.text(
                    11,
                    color: selected == period
                        ? Colors.white
                        : allTimeOnly && period == LeaderboardPeriod.monthly
                        ? RewardsTokens.leaderboardMuted.withValues(alpha: .45)
                        : RewardsTokens.leaderboardMuted,
                    weight: FontWeight.w700,
                  ),
                ),
              ),
            ),
          ),
        ),
      if (allTimeOnly)
        Text(
          'Donations are ranked all-time only.',
          style: RewardsTokens.text(10, color: RewardsTokens.leaderboardMuted),
        ),
    ],
  );
}

class _VisibilityCard extends StatelessWidget {
  const _VisibilityCard({required this.visible, required this.onChanged});
  final bool visible;
  final ValueChanged<bool>? onChanged;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
    decoration: BoxDecoration(
      border: Border.all(color: _border),
      borderRadius: BorderRadius.circular(16),
    ),
    child: Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Show me on the leaderboard',
                style: RewardsTokens.text(13, weight: FontWeight.w700),
              ),
              const SizedBox(height: 4),
              Text(
                'Turn off to remove your name from rankings.',
                style: RewardsTokens.text(
                  11,
                  color: RewardsTokens.leaderboardMuted,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(width: 8),
        Semantics(
          label: 'Leaderboard visibility',
          child: Switch(
            value: visible,
            onChanged: onChanged,
            activeThumbColor: Colors.white,
            activeTrackColor: _burgundy,
            inactiveThumbColor: Colors.white,
            inactiveTrackColor: const Color(0xFFD8CCCD),
            trackOutlineColor: const WidgetStatePropertyAll(Colors.transparent),
          ),
        ),
      ],
    ),
  );
}

class _PodiumCard extends StatelessWidget {
  const _PodiumCard({
    required this.rankings,
    required this.category,
    required this.visible,
    required this.onJoin,
  });
  final CategoryRankings rankings;
  final LeaderboardCategory category;
  final bool visible;
  final VoidCallback onJoin;

  @override
  Widget build(BuildContext context) {
    final podium = LeaderboardPodium(
      entries: {
        for (final (index, entry) in rankings.entries.take(3).indexed)
          index + 1: entry,
      },
      scoreUnit: category.unit,
      animate: visible,
      showcase: true,
    );

    return Container(
      padding: const EdgeInsets.all(20),
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFF781023), Color(0xFF5C0A16)],
        ),
        boxShadow: RewardsTokens.leaderboardPodiumShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (rankings.entries.isNotEmpty) ...[
            if (visible)
              podium
            else
              ExcludeSemantics(
                child: ImageFiltered(
                  imageFilter: ImageFilter.blur(sigmaX: 5, sigmaY: 5),
                  child: Opacity(opacity: .46, child: podium),
                ),
              ),
            const SizedBox(height: 16),
          ],
          if (visible)
            _PersonalRanking(rankings: rankings, unit: category.unit)
          else
            _JoinLeaderboardCard(onJoin: onJoin),
        ],
      ),
    );
  }
}

class _PersonalRanking extends StatelessWidget {
  const _PersonalRanking({required this.rankings, required this.unit});
  final CategoryRankings rankings;
  final String unit;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(15),
    ),
    child: Row(
      children: [
        Text(
          rankings.personalRank == null ? '—' : '#${rankings.personalRank}',
          style: RewardsTokens.text(
            13,
            color: _burgundy,
            weight: FontWeight.w700,
          ),
        ),
        const SizedBox(width: 10),
        LeaderboardAvatar(
          entry: LeaderboardEntry(
            rank: 0,
            displayName: rankings.personalName,
            score: 0,
          ),
          size: 42,
          ink: Colors.white,
          fill: _burgundy,
          border: _burgundy,
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            rankings.personalName,
            style: RewardsTokens.text(
              12,
              color: _burgundy,
              weight: FontWeight.w700,
            ),
          ),
        ),
        const SizedBox(width: 6),
        Expanded(
          child: Wrap(
            alignment: WrapAlignment.end,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 6,
            runSpacing: 4,
            children: [
              DecoratedBox(
                decoration: const ShapeDecoration(
                  color: _burgundy,
                  shape: StadiumBorder(),
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 3,
                  ),
                  child: Text(
                    'YOU',
                    style: RewardsTokens.text(
                      8,
                      color: Colors.white,
                      weight: FontWeight.w700,
                    ),
                  ),
                ),
              ),
              _Score(
                value: rankings.personalScore,
                unit: unit,
                color: _burgundy,
              ),
            ],
          ),
        ),
      ],
    ),
  );
}

class _JoinLeaderboardCard extends StatelessWidget {
  const _JoinLeaderboardCard({required this.onJoin});

  final VoidCallback onJoin;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
    decoration: BoxDecoration(
      color: Colors.white,
      border: Border.all(color: _border),
      borderRadius: BorderRadius.circular(15),
    ),
    child: Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Join the leaderboard (optional)',
                style: RewardsTokens.text(
                  12,
                  color: _burgundy,
                  weight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'Joining shares your display name, initials, rank, and category score.',
                style: RewardsTokens.text(
                  10,
                  color: RewardsTokens.leaderboardMuted,
                  height: 1.3,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(width: 12),
        LeaderboardJoinButton(onPressed: onJoin),
      ],
    ),
  );
}

class _RankingTile extends StatelessWidget {
  const _RankingTile({
    required this.entry,
    required this.unit,
    required this.index,
  });
  final LeaderboardEntry entry;
  final String unit;
  final int index;

  @override
  Widget build(BuildContext context) {
    const palette = [
      (Color(0xFFF7E6EB), _burgundy),
      (Color(0xFFFFF1D1), Color(0xFF6B460C)),
      (Color(0xFFE5F1F2), Color(0xFF315D64)),
      (Color(0xFFEFE8F4), Color(0xFF5B446B)),
    ];
    final (fill, ink) = palette[index % palette.length];
    return Container(
      key: entry.isCurrentUser
          ? const ValueKey('leaderboard-current-user')
          : null,
      constraints: const BoxConstraints(minHeight: 64),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: entry.isCurrentUser ? const Color(0xFFFCEBEF) : _surface,
        border: Border.all(color: entry.isCurrentUser ? _burgundy : _border),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        children: [
          SizedBox(
            width: 36,
            child: Text(
              '#${entry.rank}',
              textAlign: TextAlign.center,
              style: RewardsTokens.text(
                13,
                color: RewardsTokens.leaderboardMuted,
                weight: FontWeight.w700,
              ),
            ),
          ),
          const SizedBox(width: 8),
          LeaderboardAvatar(
            entry: entry,
            size: 40,
            ink: ink,
            fill: fill,
            border: fill,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              entry.displayName,
              style: RewardsTokens.text(13, weight: FontWeight.w600),
            ),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: _Score(
              value: entry.score,
              unit: unit,
              color: RewardsTokens.ink,
            ),
          ),
        ],
      ),
    );
  }
}

class _Score extends StatelessWidget {
  const _Score({required this.value, required this.unit, required this.color});
  final int? value;
  final String unit;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final score = value;
    return Text.rich(
      TextSpan(
        text: score == null
            ? '—'
            : MaterialLocalizations.of(context).formatDecimal(score),
        style: RewardsTokens.text(14, color: color, weight: FontWeight.w700),
        children: [
          if (score != null)
            TextSpan(
              text: ' $unit',
              style: RewardsTokens.text(10, color: color),
            ),
        ],
      ),
      textAlign: TextAlign.end,
    );
  }
}

class _StatusCard extends StatelessWidget {
  const _StatusCard({required this.message});
  final String message;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(16),
    decoration: BoxDecoration(
      color: _surface,
      border: Border.all(color: _border),
      borderRadius: BorderRadius.circular(16),
    ),
    child: Text(
      message,
      textAlign: TextAlign.center,
      style: RewardsTokens.text(14, color: RewardsTokens.leaderboardMuted),
    ),
  );
}
