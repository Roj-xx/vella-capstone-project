import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../core/models/level_roadmap.dart';
import '../widgets/levels/level_badge.dart';
import '../widgets/levels/level_detail_sheet.dart';
import '../widgets/levels/level_roadmap_cards.dart';
import '../widgets/levels/level_summary_banner.dart';
import '../widgets/levels/levels_tokens.dart';

class LevelsScreen extends StatefulWidget {
  const LevelsScreen({
    super.key,
    this.totalXp = levelsPreviewXp,
    this.levels = levelRoadmap,
  }) : _showAll = false;

  const LevelsScreen._all({required this.totalXp, required this.levels})
    : _showAll = true;

  final int totalXp;
  final List<RoadmapLevel> levels;
  final bool _showAll;

  @override
  State<LevelsScreen> createState() => _LevelsScreenState();
}

class _LevelsScreenState extends State<LevelsScreen>
    with SingleTickerProviderStateMixin {
  static const _previewCount = 5;

  final _viewportKey = GlobalKey();
  final _bannerKey = GlobalKey();
  final _currentKey = GlobalKey();
  final _scroll = ScrollController();

  late RoadmapProgress _progress;
  late final AnimationController _intro;

  bool _introStarted = false;
  bool _expanded = false;
  bool _showJump = false;
  bool _visibilityCheckPending = false;

  @override
  void initState() {
    super.initState();
    _progress = RoadmapProgress(widget.levels, totalXp: widget.totalXp);
    _intro = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    );
    _scroll.addListener(_scheduleVisibilityCheck);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      if (_intro.value != 1) _intro.value = 1;
      _introStarted = true;
    } else if (!_introStarted) {
      _introStarted = true;
      _intro.forward();
    }
  }

  @override
  void didUpdateWidget(LevelsScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.totalXp != widget.totalXp ||
        oldWidget.levels != widget.levels) {
      _progress = RoadmapProgress(widget.levels, totalXp: widget.totalXp);
      _expanded = false;
    }
  }

  @override
  void dispose() {
    _scroll.dispose();
    _intro.dispose();
    super.dispose();
  }

  void _jumpToCurrent() {
    final current = _currentKey.currentContext;
    if (current == null) return;
    Scrollable.ensureVisible(
      current,
      alignment: .23,
      duration: MediaQuery.disableAnimationsOf(context)
          ? Duration.zero
          : const Duration(milliseconds: 340),
      curve: Curves.easeOutCubic,
    );
  }

  void _scheduleVisibilityCheck() {
    if (_visibilityCheckPending) return;
    _visibilityCheckPending = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _visibilityCheckPending = false;
      if (!mounted) return;
      final viewport = _viewportKey.currentContext?.findRenderObject();
      final banner = _bannerKey.currentContext?.findRenderObject();
      final card = _currentKey.currentContext?.findRenderObject();
      if (viewport is! RenderBox ||
          !viewport.hasSize ||
          banner is! RenderBox ||
          !banner.hasSize ||
          card is! RenderBox ||
          !card.hasSize) {
        return;
      }
      final top = card.localToGlobal(Offset.zero, ancestor: viewport).dy;
      final isOutside =
          top + card.size.height <= banner.size.height ||
          top >= viewport.size.height;
      if (isOutside != _showJump) setState(() => _showJump = isOutside);
    });
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: LevelsTokens.background,
    body: DecoratedBox(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Colors.white, LevelsTokens.background],
          stops: [0, .85],
        ),
      ),
      child: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 540),
            child: Column(
              children: [
                _LevelsHeader(
                  title: widget._showAll ? 'All levels' : 'Levels',
                  onBack: Navigator.canPop(context)
                      ? () => Navigator.maybePop(context)
                      : null,
                  onJump: _showJump ? _jumpToCurrent : null,
                ),
                Expanded(child: _buildRoadmap(context)),
              ],
            ),
          ),
        ),
      ),
    ),
  );

  Widget _buildRoadmap(BuildContext context) {
    final completedCount = _progress.currentIndex;
    final showGroup = !widget._showAll && completedCount > 3;
    final showCompleted = !showGroup || _expanded;
    final levelCount = widget.levels.length;
    final visibleEnd = widget._showAll
        ? levelCount
        : math.min(levelCount, math.max(_previewCount, completedCount + 3));
    final bannerExtraHeight = math.max(
      0.0,
      MediaQuery.textScalerOf(context).scale(40) - 40,
    );
    const bottom = 16.0;
    _scheduleVisibilityCheck();

    return CustomScrollView(
      key: _viewportKey,
      controller: _scroll,
      slivers: [
        SliverPersistentHeader(
          pinned: true,
          delegate: LevelSummaryBanner(
            progress: _progress,
            intro: _intro,
            extraHeight: bannerExtraHeight,
            bannerKey: _bannerKey,
          ),
        ),
        SliverPadding(
          padding: const EdgeInsets.symmetric(horizontal: LevelsTokens.side),
          sliver: SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SizedBox(height: 16),
                Wrap(
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: 12,
                  runSpacing: 4,
                  children: [
                    Semantics(
                      header: true,
                      child: Text(
                        'Your levels',
                        style: LevelsTokens.text(16, weight: FontWeight.w500),
                      ),
                    ),
                    Text(
                      '$completedCount of $levelCount completed',
                      style: LevelsTokens.text(12, color: LevelsTokens.muted),
                    ),
                  ],
                ),
                const SizedBox(height: 20),
                if (showGroup) ...[
                  _CompletedGroup(
                    firstLevel: widget.levels.first.level,
                    lastLevel: widget.levels[completedCount - 1].level,
                    expanded: _expanded,
                    onTap: () => setState(() => _expanded = !_expanded),
                  ),
                  const SizedBox(height: LevelsTokens.gap),
                ],
                if (showCompleted)
                  for (var index = 0; index < completedCount; index++) ...[
                    LevelCard(
                      level: widget.levels[index],
                      state: LevelCardState.completed,
                      intro: _intro,
                    ),
                    const SizedBox(height: LevelsTokens.gap),
                  ],
                LevelCard(
                  key: _currentKey,
                  level: _progress.current,
                  state: LevelCardState.current,
                  intro: _intro,
                  progress: _progress,
                ),
              ],
            ),
          ),
        ),
        SliverPadding(
          padding: const EdgeInsets.symmetric(horizontal: LevelsTokens.side),
          sliver: SliverList.builder(
            itemCount: visibleEnd - completedCount - 1,
            itemBuilder: (context, offset) {
              final level = widget.levels[completedCount + offset + 1];
              return Padding(
                key: ValueKey(level.level),
                padding: const EdgeInsets.only(top: LevelsTokens.gap),
                child: LevelCard(
                  level: level,
                  state: LevelCardState.locked,
                  intro: _intro,
                  onTap: () =>
                      showLevelDetailSheet(context, level, _progress.totalXp),
                ),
              );
            },
          ),
        ),
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(
            LevelsTokens.side,
            18,
            LevelsTokens.side,
            bottom,
          ),
          sliver: SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const ComingSoonCard(),
                if (!widget._showAll &&
                    (visibleEnd < levelCount || showGroup)) ...[
                  const SizedBox(height: 20),
                  _ViewAllButton(
                    onPressed: () => Navigator.of(context).push<void>(
                      MaterialPageRoute(
                        builder: (_) => LevelsScreen._all(
                          totalXp: widget.totalXp,
                          levels: widget.levels,
                        ),
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _LevelsHeader extends StatelessWidget {
  const _LevelsHeader({required this.title, this.onBack, this.onJump});

  final String title;
  final VoidCallback? onBack;
  final VoidCallback? onJump;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(
      horizontal: LevelsTokens.side,
      vertical: 11,
    ),
    child: Row(
      children: [
        if (onBack != null) ...[
          IconButton(
            tooltip: MaterialLocalizations.of(context).backButtonTooltip,
            onPressed: onBack,
            icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 16),
            style: IconButton.styleFrom(
              minimumSize: const Size.square(44),
              foregroundColor: LevelsTokens.burgundy,
              backgroundColor: const Color(0xFFFAEFEB),
              side: const BorderSide(color: LevelsTokens.cardBorder),
            ),
          ),
          const SizedBox(width: 2),
        ],
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Semantics(
                header: true,
                child: Text(
                  title,
                  style: LevelsTokens.text(18, weight: FontWeight.w500),
                ),
              ),
              const SizedBox(height: 3),
              Text(
                'Your progress',
                style: LevelsTokens.text(12, color: LevelsTokens.muted),
              ),
            ],
          ),
        ),
        if (onJump != null)
          IconButton(
            tooltip: 'Jump to current',
            onPressed: onJump,
            icon: const Icon(Icons.my_location_rounded, size: 19),
            style: IconButton.styleFrom(
              minimumSize: const Size.square(44),
              backgroundColor: LevelsTokens.goldPale,
              foregroundColor: LevelsTokens.chipInk,
            ),
          ),
      ],
    ),
  );
}

class _ViewAllButton extends StatelessWidget {
  const _ViewAllButton({required this.onPressed});

  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      borderRadius: BorderRadius.circular(32),
      gradient: LevelsTokens.bannerGradient,
      boxShadow: LevelsTokens.cardShadow,
    ),
    child: TextButton(
      onPressed: onPressed,
      style: TextButton.styleFrom(
        foregroundColor: Colors.white,
        minimumSize: const Size.fromHeight(50),
        shape: const StadiumBorder(),
        textStyle: LevelsTokens.text(14, weight: FontWeight.w500),
      ),
      child: const Text('View all levels'),
    ),
  );
}

class _CompletedGroup extends StatelessWidget {
  const _CompletedGroup({
    required this.firstLevel,
    required this.lastLevel,
    required this.expanded,
    required this.onTap,
  });

  final int firstLevel;
  final int lastLevel;
  final bool expanded;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Material(
    color: LevelsTokens.white,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(LevelsTokens.radius),
      side: const BorderSide(color: LevelsTokens.cardBorder),
    ),
    clipBehavior: Clip.antiAlias,
    child: InkWell(
      onTap: onTap,
      child: Semantics(
        button: true,
        expanded: expanded,
        child: Padding(
          padding: const EdgeInsets.all(LevelsTokens.cardInset),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  'Levels $firstLevel–$lastLevel · Completed',
                  style: LevelsTokens.text(14, weight: FontWeight.w700),
                ),
              ),
              Icon(
                expanded
                    ? Icons.expand_less_rounded
                    : Icons.expand_more_rounded,
                color: LevelsTokens.crimson,
              ),
            ],
          ),
        ),
      ),
    ),
  );
}
