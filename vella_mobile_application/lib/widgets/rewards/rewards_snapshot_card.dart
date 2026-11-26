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
  });

  final RewardsSnapshotData overview;
  final VoidCallback onOpen;

  @override
  State<RewardsSnapshotCard> createState() => _RewardsSnapshotCardState();
}

class _RewardsSnapshotCardState extends State<RewardsSnapshotCard> {
  bool _pressed = false;

  void _highlight(bool pressed) {
    if (_pressed != pressed) setState(() => _pressed = pressed);
  }

  @override
  Widget build(BuildContext context) {
    final reducedMotion = MediaQuery.disableAnimationsOf(context);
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
            duration: const Duration(milliseconds: 820),
            startWhenPartiallyVisible: true,
            builder: (context, entrance) => Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _XpSnapshot(overview: overview, entrance: entrance),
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
                      entrance: entrance.drive(
                        CurveTween(curve: const Interval(.16, 1)),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _XpSnapshot extends StatelessWidget {
  const _XpSnapshot({required this.overview, required this.entrance});

  static const _progressCurve = Cubic(.2, .8, .2, 1);

  final RewardsSnapshotData overview;
  final Animation<double> entrance;

  @override
  Widget build(BuildContext context) {
    final format = MaterialLocalizations.of(context).formatDecimal;
    final nextLevelXp = overview.nextLevelXp;
    final progress = overview.levelProgress;
    final captionStyle = RewardsTokens.text(12, color: _caption);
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
                            style: RewardsTokens.text(
                              46,
                              color: _wine,
                              weight: FontWeight.w700,
                              height: 1.04,
                              letterSpacing: -1.4,
                            ),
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
              _SnapshotMascot(entrance: entrance),
            ],
          ),
          const SizedBox(height: 11),
          Semantics(
            label: 'Progress through current level',
            value: '${(progress * 100).round()}%',
            excludeSemantics: true,
            child: AnimatedBuilder(
              animation: entrance,
              builder: (context, _) => RewardsProgressBar(
                progress: progress * _progressCurve.transform(entrance.value),
                fillGradient: const LinearGradient(
                  begin: AlignmentDirectional.centerStart,
                  end: AlignmentDirectional.centerEnd,
                  colors: [_redInk, _red],
                ),
                knobColor: RewardsTokens.white,
                knobBorderColor: _red,
                showHighlight: false,
                sheenAnimation: sheenAnimation,
                glowColor: _red,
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

class _SnapshotMascot extends StatelessWidget {
  const _SnapshotMascot({required this.entrance});

  final Animation<double> entrance;

  @override
  Widget build(BuildContext context) {
    const artwork = SizedBox(
      width: 76,
      height: 82,
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: RadialGradient(
            colors: [Color(0x45FF6B81), Color(0x00FF6B81)],
            radius: .55,
          ),
        ),
        child: Padding(
          padding: EdgeInsets.all(4),
          child: RewardsDropArtwork(bright: true),
        ),
      ),
    );
    if (MediaQuery.disableAnimationsOf(context)) return artwork;
    return AnimatedBuilder(
      animation: entrance,
      child: artwork,
      builder: (context, child) {
        final pop = Curves.easeOut.transform(
          (entrance.value / .76).clamp(0.0, 1.0),
        );
        final lift = math.sin(math.pi * pop);
        return Transform.translate(
          offset: Offset(0, -4 * lift),
          child: Transform.scale(scale: 1 + .09 * lift, child: child),
        );
      },
    );
  }
}

class _MilestoneSnapshot extends StatelessWidget {
  const _MilestoneSnapshot({required this.overview, required this.entrance});

  final RewardsSnapshotData overview;
  final Animation<double> entrance;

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
