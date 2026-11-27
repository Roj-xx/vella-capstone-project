import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../core/models/gallooner_recognition.dart';
import '../core/models/rewards_models.dart';
import '../core/theme/app_colors.dart';
import '../services/leaderboard_service.dart';
import '../services/rewards_service.dart';
import '../widgets/rewards/rewards_preview_data.dart';
import '../widgets/rewards/rewards_widgets.dart';
import 'gallooner_recognition_screen.dart';
import 'leaderboards_screen.dart';
import 'levels_screen.dart';

class RewardsScreen extends StatefulWidget {
  const RewardsScreen({
    super.key,
    this.onNavigateToDashboardTab,
    this.leaderboardService,
    this.overview,
    this.galloonerRecognition,
    this.showMilestone = false,
  });

  final ValueChanged<int>? onNavigateToDashboardTab;
  final LeaderboardService? leaderboardService;
  final RewardsOverview? overview;
  final GalloonerRecognition? galloonerRecognition;
  final bool showMilestone;

  @override
  State<RewardsScreen> createState() => _RewardsScreenState();
}

class _RewardsScreenState extends State<RewardsScreen> {
  static const _twoColumnBreakpoint = 900.0;
  static const _singleColumnMaxWidth = 600.0;
  static const _twoColumnMaxWidth = 1120.0;
  static const _wideInset = 24.0;
  static const _columnGap = 24.0;
  static final _emptyOverview = RewardsOverview.fromXp(
    totalXp: 0,
    verifiedCompletedDonations: 0,
    galloonerRequiredDonations: GalloonerRecognition.requiredDonations,
    galloonerStatus: 'In Progress',
    achievements: const [],
    recognitions: const [],
    leaderboard: const LeaderboardPreview(
      category: 'Overall XP',
      period: 'All time',
      rank: 0,
      totalParticipants: 0,
      xp: 0,
    ),
  );
  final _milestoneKey = GlobalKey();

  @override
  void initState() {
    super.initState();
    // Always refresh: the hub must show the donor's latest verified activity.
    if (widget.overview == null) {
      _refresh();
    }
    if (widget.showMilestone) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        final milestone = _milestoneKey.currentContext;
        if (milestone != null) Scrollable.ensureVisible(milestone);
      });
    }
  }

  Future<void> _refresh() async {
    try {
      await RewardsService().load();
      await (widget.leaderboardService ?? LeaderboardService.shared).load();
    } catch (error) {
      debugPrint('Failed to load rewards: $error');
    }
  }

  GalloonerRecognition _recognition(int verifiedDonations) {
    if (widget.galloonerRecognition case final recognition?) return recognition;
    if (RewardsService.current.value case final me? when widget.overview == null) {
      return me.recognition;
    }
    return GalloonerRecognition(
      donations: [
        for (
          var ordinal = 1;
          ordinal <= GalloonerRecognition.requiredDonations &&
              ordinal <= verifiedDonations;
          ordinal++
        )
          DonationJourneyEntry(
            ordinal: ordinal,
            status: DonationJourneyStatus.verified,
          ),
      ],
    );
  }

  Widget _section(Widget child) => Padding(
    padding: const EdgeInsets.only(bottom: RewardsTokens.sectionGap),
    child: child,
  );

  @override
  Widget build(BuildContext context) => ValueListenableBuilder<RewardsMe?>(
    valueListenable: RewardsService.current,
    builder: (context, me, _) => _build(context, me),
  );

  Widget _build(BuildContext context, RewardsMe? me) {
    final reducedMotion = MediaQuery.disableAnimationsOf(context);
    final overview = widget.overview ?? me?.overview ?? _emptyOverview;
    final verifiedDonations = overview.verifiedCompletedDonations;
    final topSections = [
      _section(RewardsSummaryCard(overview: overview, expand: true)),
      _section(
        RewardsLevelTimeline(
          overview: overview,
          onSeeAll: () => Navigator.of(context).push<void>(
            MaterialPageRoute(
              builder: (_) => LevelsScreen(totalXp: overview.totalXp),
            ),
          ),
        ),
      ),
      _section(
        GalloonerCard(
          key: _milestoneKey,
          overview: overview,
          onTap: verifiedDonations == null
              ? null
              : () {
                  final recognition = _recognition(verifiedDonations);
                  Navigator.of(context).push<void>(
                    MaterialPageRoute(
                      settings: const RouteSettings(
                        name: 'GalloonerRecognition',
                      ),
                      builder: (_) => GalloonerRecognitionScreen(
                        recognition: recognition,
                      ),
                    ),
                  );
                },
        ),
      ),
    ];
    final progressSections = widget.showMilestone
        ? [
            Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: topSections,
            ),
          ]
        : topSections;
    final leaderboard = _section(
      _LeaderboardPreview(
        service: widget.leaderboardService ?? LeaderboardService.shared,
      ),
    );
    final badges = _section(
      BadgesPreviewCard(
        achievements: overview.achievements,
        specialBadges: me?.specialBadges ?? const [],
      ),
    );
    final pointsHistory = PointsHistoryPreviewCard(
      key: ValueKey(RewardsPreviewData.points),
    );

    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        top: false,
        bottom: false,
        child: LayoutBuilder(
          builder: (context, constraints) {
            final twoColumns = constraints.maxWidth >= _twoColumnBreakpoint;
            final pageInset = twoColumns ? _wideInset : RewardsTokens.pageInset;
            final maxWidth = twoColumns
                ? _twoColumnMaxWidth
                : _singleColumnMaxWidth;
            final horizontalInset =
                pageInset + math.max(0.0, constraints.maxWidth - maxWidth) / 2;
            return Column(
              children: [
                RewardsHeader(
                  horizontalInset: horizontalInset,
                  onBack: Navigator.canPop(context)
                      ? () => Navigator.maybePop(context)
                      : null,
                ),
                Expanded(
                  child: TweenAnimationBuilder<double>(
                    tween: Tween(begin: 0, end: 1),
                    duration: reducedMotion
                        ? Duration.zero
                        : const Duration(milliseconds: 380),
                    curve: Curves.easeOutCubic,
                    builder: (context, progress, child) {
                      final entrance = reducedMotion ? 1.0 : progress;
                      return Opacity(
                        opacity: .6 + .4 * entrance,
                        child: Transform.translate(
                          offset: Offset(0, 14 * (1 - entrance)),
                          child: child,
                        ),
                      );
                    },
                    child: CustomScrollView(
                      semanticChildCount: progressSections.length + 3,
                      slivers: [
                        SliverPadding(
                          padding: EdgeInsets.fromLTRB(
                            horizontalInset,
                            16,
                            horizontalInset,
                            (twoColumns
                                    ? _wideInset
                                    : RewardsTokens.bottomInset) +
                                MediaQuery.paddingOf(context).bottom,
                          ),
                          sliver: twoColumns
                              ? SliverCrossAxisGroup(
                                  slivers: [
                                    SliverList.list(
                                      children: [
                                        ...progressSections,
                                        pointsHistory,
                                      ],
                                    ),
                                    const SliverConstrainedCrossAxis(
                                      maxExtent: _columnGap,
                                      sliver: SliverToBoxAdapter(
                                        child: SizedBox.shrink(),
                                      ),
                                    ),
                                    SliverList(
                                      delegate: SliverChildListDelegate(
                                        [leaderboard, badges],
                                        semanticIndexOffset:
                                            progressSections.length + 1,
                                      ),
                                    ),
                                  ],
                                )
                              : SliverList.list(
                                  children: [
                                    ...progressSections,
                                    leaderboard,
                                    badges,
                                    pointsHistory,
                                  ],
                                ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _LeaderboardPreview extends StatelessWidget {
  const _LeaderboardPreview({required this.service});

  final LeaderboardService service;

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: service,
    builder: (context, _) => LeaderboardSection(
      leaderboard: service.results.preview,
      onJoin: service.results.visible
          ? null
          : () => service.setVisibility(true),
      onViewAll: () => Navigator.of(context).push<void>(
        MaterialPageRoute(
          settings: const RouteSettings(name: 'Leaderboards'),
          builder: (_) => LeaderboardsScreen(service: service),
        ),
      ),
    ),
  );
}
