import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/models/rewards_models.dart';
import 'gallooner_card.dart';
import 'rewards_progress_bar.dart';
import 'rewards_summary_card.dart';
import 'rewards_tokens.dart';
import 'viewport_entrance.dart';

const _red = Color(0xFFD4243F);
const _redInk = Color(0xFFB3162F);
const _wine = Color(0xFF6B1427);
const _charcoal = Color(0xFF3F3337);
const _caption = Color(0xFF6E6065);
const _rose = Color(0xFFFBE8EB);
const _inset = 20.0;

class RewardsSnapshotCard extends StatefulWidget {
  const RewardsSnapshotCard({
    super.key,
    required this.overview,
    required this.onOpen,
    this.animateHomeEffects = false,
    this.showGallooner = true,
  });

  final RewardsSnapshotData overview;
  final VoidCallback onOpen;
  final bool animateHomeEffects;
  final bool showGallooner;

  @override
  State<RewardsSnapshotCard> createState() => _RewardsSnapshotCardState();
}

class _RewardsSnapshotCardState extends State<RewardsSnapshotCard> {
  bool _pressed = false;
  bool _isVisible = false;

  void _setVisible(bool visible) {
    if (_isVisible == visible || !mounted) return;
    setState(() => _isVisible = visible);
  }

  void _highlight(bool pressed) {
    if (_pressed != pressed) setState(() => _pressed = pressed);
  }

  @override
  Widget build(BuildContext context) {
    final reducedMotion = MediaQuery.disableAnimationsOf(context);
    final animate = widget.animateHomeEffects;
    final active = animate && _isVisible && !reducedMotion;
    final overview = widget.overview;
    final radius = BorderRadius.circular(RewardsTokens.cardRadius);
    return AnimatedScale(
      scale: _pressed && !reducedMotion ? .98 : 1,
      duration: reducedMotion
          ? Duration.zero
          : const Duration(milliseconds: 130),
      curve: Curves.easeOut,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: RewardsTokens.white,
          borderRadius: radius,
          border: Border.all(color: RewardsTokens.hairline),
          boxShadow: RewardsTokens.cardShadow,
        ),
        child: Material(
          type: MaterialType.transparency,
          clipBehavior: Clip.antiAlias,
          borderRadius: radius,
          child: ViewportEntrance(
            duration: Duration(milliseconds: animate ? 1200 : 820),
            startWhenPartiallyVisible: true,
            onVisibilityChanged: animate ? _setVisible : null,
            builder: (context, entrance) => Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _XpSnapshot(
                  overview: overview,
                  entrance: entrance,
                  animate: animate,
                  active: active,
                ),
                if (widget.showGallooner) ...[
                  const Divider(
                    height: 1,
                    indent: _inset,
                    endIndent: _inset,
                    color: RewardsTokens.hairline,
                  ),
                  Semantics(
                    label: 'Open Rewards',
                    child: InkWell(
                      onTap: widget.onOpen,
                      onHighlightChanged: _highlight,
                      child: _MilestoneSnapshot(
                        overview: overview,
                        animate: animate,
                        active: active,
                        entrance: entrance.drive(
                          CurveTween(curve: const Interval(.16, 1)),
                        ),
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _XpSnapshot extends StatelessWidget {
  const _XpSnapshot({
    required this.overview,
    required this.entrance,
    required this.animate,
    required this.active,
  });

  static const _progressCurve = Cubic(.2, .8, .2, 1);

  final RewardsSnapshotData overview;
  final Animation<double> entrance;
  final bool animate;
  final bool active;

  @override
  Widget build(BuildContext context) {
    final format = MaterialLocalizations.of(context).formatDecimal;
    final nextLevelXp = overview.nextLevelXp;
    final progress = overview.levelProgress;
    final captionStyle = RewardsTokens.text(12, color: _caption);
    final xpStyle =
        RewardsTokens.text(
          46,
          color: _wine,
          weight: FontWeight.w700,
          height: 1.04,
          letterSpacing: -1.4,
        ).copyWith(
          fontFeatures: animate ? const [FontFeature.tabularFigures()] : null,
        );
    final sheenAnimation = entrance.drive(
      CurveTween(curve: const Interval(.45, 1, curve: Curves.easeInOut)),
    );
    return Padding(
      padding: const EdgeInsetsDirectional.fromSTEB(_inset, 16, _inset, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: DecoratedBox(
              decoration: const ShapeDecoration(
                color: _rose,
                shape: StadiumBorder(),
              ),
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 5,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const DecoratedBox(
                      decoration: BoxDecoration(
                        color: _red,
                        shape: BoxShape.circle,
                      ),
                      child: SizedBox.square(dimension: 7),
                    ),
                    const SizedBox(width: 6),
                    Flexible(
                      child: Text(
                        'Level ${format(overview.level)}',
                        style: RewardsTokens.text(
                          13,
                          color: _redInk,
                          weight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Semantics(
                      label: '${format(overview.xp)} XP',
                      excludeSemantics: true,
                      child: AnimatedBuilder(
                        animation: entrance,
                        builder: (context, _) => FittedBox(
                          fit: BoxFit.scaleDown,
                          alignment: AlignmentDirectional.centerStart,
                          child: Text.rich(
                            TextSpan(
                              text: format(
                                (overview.xp *
                                        Curves.easeOutCubic.transform(
                                          entrance.value,
                                        ))
                                    .round(),
                              ),
                              children: [
                                TextSpan(
                                  text: '  XP',
                                  style: RewardsTokens.text(
                                    14,
                                    color: _caption,
                                    weight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                            style: xpStyle,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      nextLevelXp == null
                          ? 'Top level reached'
                          : '${format(overview.xpToNextLevel)} XP to Level ${format(overview.level + 1)}',
                      style: RewardsTokens.text(
                        14,
                        color: _redInk,
                        weight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              _SnapshotMascot(
                entrance: entrance,
                animate: animate,
                active: active,
              ),
            ],
          ),
          const SizedBox(height: 11),
          Semantics(
            label: 'Progress through current level',
            value: animate
                ? '${format(overview.xp)} of ${format(nextLevelXp ?? overview.xp)} XP'
                : '${(progress * 100).round()}%',
            excludeSemantics: true,
            child: AnimatedBuilder(
              animation: entrance,
              builder: (context, _) => RewardsProgressBar(
                progress:
                    progress *
                    (animate
                        ? Curves.easeOutCubic.transform(entrance.value)
                        : _progressCurve.transform(entrance.value)),
                fillGradient: const LinearGradient(
                  begin: AlignmentDirectional.centerStart,
                  end: AlignmentDirectional.centerEnd,
                  colors: [_redInk, _red],
                ),
                knobColor: RewardsTokens.white,
                knobBorderColor: _red,
                showHighlight: false,
                sheenAnimation: animate ? null : sheenAnimation,
                glowColor: _red,
                semanticValue: animate
                    ? '${format(overview.xp)} of ${format(nextLevelXp ?? overview.xp)} XP'
                    : null,
                animateEffects: animate,
                active: active,
                fillComplete: entrance.status == AnimationStatus.completed,
              ),
            ),
          ),
          const SizedBox(height: 6),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Flexible(
                child: Text(
                  '${format(overview.levelStartXp)} XP',
                  style: captionStyle,
                ),
              ),
              const SizedBox(width: 8),
              Flexible(
                child: Text(
                  nextLevelXp == null
                      ? 'Max level'
                      : '${format(nextLevelXp)} XP',
                  style: captionStyle,
                  textAlign: TextAlign.end,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _SnapshotMascot extends StatefulWidget {
  const _SnapshotMascot({
    required this.entrance,
    required this.animate,
    required this.active,
  });

  final Animation<double> entrance;
  final bool animate;
  final bool active;

  @override
  State<_SnapshotMascot> createState() => _SnapshotMascotState();
}

class _SnapshotMascotState extends State<_SnapshotMascot>
    with SingleTickerProviderStateMixin {
  AnimationController? _idleController;

  void _syncIdleAnimation() {
    final shouldRun =
        widget.animate &&
        widget.active &&
        !MediaQuery.disableAnimationsOf(context);
    if (shouldRun) {
      _idleController ??= AnimationController(
        vsync: this,
        duration: const Duration(seconds: 3),
      );
      if (!_idleController!.isAnimating) _idleController!.repeat();
    } else if (_idleController?.isAnimating ?? false) {
      _idleController!.stop(canceled: false);
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _syncIdleAnimation();
  }

  @override
  void didUpdateWidget(covariant _SnapshotMascot oldWidget) {
    super.didUpdateWidget(oldWidget);
    _syncIdleAnimation();
  }

  @override
  void dispose() {
    _idleController?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final artwork = SizedBox(
      width: 76,
      height: 82,
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: RadialGradient(
            colors: [
              RewardsTokens.snapshotMascotGlow,
              RewardsTokens.snapshotMascotGlow.withValues(alpha: 0),
            ],
            radius: .55,
          ),
        ),
        child: Padding(
          padding: EdgeInsets.all(4),
          child: RewardsDropArtwork(bright: true),
        ),
      ),
    );
    final reducedMotion = MediaQuery.disableAnimationsOf(context);
    if (!widget.animate || reducedMotion) {
      if (reducedMotion) return ExcludeSemantics(child: artwork);
      return ExcludeSemantics(
        child: AnimatedBuilder(
          animation: widget.entrance,
          child: artwork,
          builder: (context, child) {
            final pop = Curves.easeOut.transform(
              (widget.entrance.value / .76).clamp(0.0, 1.0),
            );
            final lift = math.sin(math.pi * pop);
            return Transform.translate(
              offset: Offset(0, -4 * lift),
              child: Transform.scale(scale: 1 + .09 * lift, child: child),
            );
          },
        ),
      );
    }

    final idle = _idleController;
    final listenable = idle == null
        ? widget.entrance
        : Listenable.merge([widget.entrance, idle]);
    return ExcludeSemantics(
      child: RepaintBoundary(
        child: AnimatedBuilder(
          animation: listenable,
          builder: (context, _) {
            final entry = Curves.easeOutBack.transform(
              (widget.entrance.value / .68).clamp(0.0, 1.0),
            );
            final phase = widget.active ? (idle?.value ?? 0) * math.pi * 2 : 0;
            final breath = math.sin(phase + math.pi / 2);
            final glowAlpha = (.20 + .07 * breath).clamp(.12, .28);
            final bob = widget.active ? math.sin(phase) * 5 : 0.0;
            return SizedBox(
              width: 76,
              height: 82,
              child: Stack(
                alignment: Alignment.center,
                children: [
                  DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: RadialGradient(
                        colors: [
                          RewardsTokens.snapshotMascotGlow.withValues(
                            alpha: glowAlpha,
                          ),
                          RewardsTokens.snapshotMascotGlow.withValues(alpha: 0),
                        ],
                        radius: .55,
                      ),
                    ),
                    child: const SizedBox.expand(),
                  ),
                  Transform.translate(
                    offset: Offset(0, bob),
                    child: Transform.scale(
                      scale: .85 + .15 * entry,
                      child: Transform.scale(
                        scaleX: 1 + .04 * breath,
                        scaleY: 1 - .02 * breath,
                        child: const Padding(
                          padding: EdgeInsets.all(4),
                          child: RewardsDropArtwork(bright: true),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

class _MilestoneSnapshot extends StatelessWidget {
  const _MilestoneSnapshot({
    required this.overview,
    required this.entrance,
    required this.animate,
    required this.active,
  });

  final RewardsSnapshotData overview;
  final Animation<double> entrance;
  final bool animate;
  final bool active;

  @override
  Widget build(BuildContext context) {
    final format = MaterialLocalizations.of(context).formatDecimal;
    final milestone = overview.milestone;
    final verified = milestone.verifiedDonations;
    final required = milestone.targetDonations;
    return Padding(
      padding: const EdgeInsetsDirectional.fromSTEB(_inset, 14, _inset, 16),
      child: Row(
        children: [
          AnimatedBuilder(
            animation: entrance,
            child: Image.asset(
              RewardsTokens.galloonerSealAsset,
              width: 48,
              height: 58,
              fit: BoxFit.contain,
              excludeFromSemantics: true,
            ),
            builder: (context, child) {
              final progress = Curves.easeOutBack.transform(
                (entrance.value / .72).clamp(0.0, 1.0),
              );
              return Opacity(
                opacity: progress.clamp(0.0, 1.0),
                child: Transform.rotate(
                  angle: (1 - progress) * -.14,
                  child: Transform.scale(
                    scale: .82 + .18 * progress,
                    child: child,
                  ),
                ),
              );
            },
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  milestone.name,
                  style: RewardsTokens.text(
                    16,
                    color: _charcoal,
                    weight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  '${format(verified)} of ${format(required)} verified donations',
                  style: RewardsTokens.text(12, color: _caption),
                ),
                const SizedBox(height: 7),
                GalloonerDonationProgress(
                  verified: verified,
                  required: required,
                  entrance: entrance,
                  animateEffects: animate,
                  active: active,
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          const Icon(Icons.chevron_right_rounded, color: _redInk, size: 20),
        ],
      ),
    );
  }
}
