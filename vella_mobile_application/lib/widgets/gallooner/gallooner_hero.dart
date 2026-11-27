import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/models/gallooner_recognition.dart';
import '../../core/models/rewards_models.dart';
import '../rewards/rewards_tokens.dart';
import 'gallooner_tokens.dart';

class GalloonerHeroCard extends StatelessWidget {
  const GalloonerHeroCard({
    super.key,
    required this.recognition,
    this.animateProgress = true,
    this.playShine = true,
  });

  final GalloonerRecognition recognition;
  final bool animateProgress;
  final bool playShine;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    final unlocked = recognition.isUnlocked;
    final verified = recognition.verifiedCount;
    final remaining = recognition.remaining;
    const thresholds = AchievementProgress.bloodDonationThresholds;
    final nextTier = thresholds.indexWhere((threshold) => verified < threshold);
    final summary = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'MILESTONE',
          style: RewardsTokens.text(
            12,
            weight: FontWeight.w700,
            color: RewardsTokens.galloonerLabel,
            caps: true,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          'Gallooner',
          style: palette.milestoneName.copyWith(
            fontSize: 26,
            height: 1.12,
            letterSpacing: -.35,
          ),
        ),
        const SizedBox(height: 2),
        Text(
          '$verified of ${GalloonerRecognition.requiredDonations} verified donations',
          style: palette.count.copyWith(fontWeight: FontWeight.w500),
        ),
      ],
    );
    final seal = _MilestoneSeal(unlocked: unlocked, playShine: playShine);
    return DecoratedBox(
      decoration: RewardsTokens.galloonerCardDecoration,
      child: Padding(
        padding: GalloonerTokens.cardPadding,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            LayoutBuilder(
              builder: (context, constraints) {
                final textWidth = MediaQuery.textScalerOf(context).scale(108);
                if (constraints.maxWidth <
                    textWidth + GalloonerTokens.sealSize + 16) {
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [seal, const SizedBox(height: 12), summary],
                  );
                }
                return Row(
                  children: [
                    seal,
                    const SizedBox(width: 16),
                    Expanded(child: summary),
                  ],
                );
              },
            ),
            if (unlocked) ...[
              const SizedBox(height: 12),
              Text(
                'Thank you for 8 verified donations. Your recognition is ready.',
                style: palette.supporting,
              ),
            ],
            const SizedBox(height: 16),
            SegmentedProgress(
              verified: verified,
              pending: recognition.pendingCount,
              animate: animateProgress,
            ),
            const SizedBox(height: 12),
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 8,
              runSpacing: 8,
              children: [
                DecoratedBox(
                  decoration: ShapeDecoration(
                    color: RewardsTokens.creamChip,
                    shape: const StadiumBorder(),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 5,
                    ),
                    child: Text(
                      unlocked
                          ? 'Gallooner reached'
                          : recognition.isAwaitingConfirmation
                          ? 'Awaiting confirmation'
                          : '$remaining to go',
                      style: palette.chipLabel(RewardsTokens.chipText),
                    ),
                  ),
                ),
                if (nextTier >= 0)
                  Text(
                    'Next tier: ${AchievementTier.values[nextTier].label} at ${thresholds[nextTier]} donations',
                    style: palette.caption.copyWith(
                      fontWeight: FontWeight.w600,
                    ),
                  )
                else
                  _MilestoneChip('Unlocked', emphasized: unlocked),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _MilestoneSeal extends StatelessWidget {
  const _MilestoneSeal({required this.unlocked, required this.playShine});

  final bool unlocked;
  final bool playShine;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    return ExcludeSemantics(
      child: SizedBox.square(
        dimension: GalloonerTokens.sealSize,
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: unlocked ? palette.goldWash : null,
                  boxShadow: [
                    if (unlocked)
                      BoxShadow(
                        color: palette.goldBar.withValues(alpha: .36),
                        blurRadius: 24,
                        spreadRadius: 3,
                      ),
                  ],
                ),
                child: Transform.scale(
                  scale: 1.26,
                  child: Image.asset(
                    RewardsTokens.galloonerSealAsset,
                    fit: BoxFit.contain,
                  ),
                ),
              ),
            ),
            if (unlocked &&
                playShine &&
                !MediaQuery.disableAnimationsOf(context))
              const Positioned.fill(child: _MedalShine()),
            if (unlocked)
              PositionedDirectional(
                end: 0,
                bottom: 8,
                child: CircleAvatar(
                  radius: 12,
                  backgroundColor: palette.goldBar,
                  foregroundColor: GalloonerTokens.light.ink,
                  child: const Icon(Icons.check_rounded, size: 16),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _MedalShine extends StatelessWidget {
  const _MedalShine();

  @override
  Widget build(BuildContext context) => ClipOval(
    child: TweenAnimationBuilder<double>(
      tween: Tween(begin: -1, end: 1),
      duration: const Duration(milliseconds: 900),
      curve: Curves.easeInOut,
      builder: (context, position, child) => Transform.translate(
        offset: Offset(position * GalloonerTokens.sealSize, 0),
        child: child,
      ),
      child: const DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.bottomLeft,
            end: Alignment.topRight,
            stops: [.28, .49, .57, .7],
            colors: [
              Colors.transparent,
              Color(0xA6FFF7E2),
              Color(0x33FFFFFF),
              Colors.transparent,
            ],
          ),
        ),
      ),
    ),
  );
}

class _MilestoneChip extends StatelessWidget {
  const _MilestoneChip(this.label, {required this.emphasized});

  final String label;
  final bool emphasized;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    final foreground = emphasized ? palette.success : palette.inkSecondary;
    return DecoratedBox(
      decoration: ShapeDecoration(
        color: emphasized ? palette.successSoft : null,
        shape: StadiumBorder(
          side: emphasized ? BorderSide.none : BorderSide(color: palette.line),
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        child: Wrap(
          spacing: 4,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            if (emphasized)
              Icon(Icons.check_rounded, size: 14, color: foreground),
            Text(label, style: palette.chipLabel(foreground)),
          ],
        ),
      ),
    );
  }
}

class SegmentedProgress extends StatelessWidget {
  const SegmentedProgress({
    super.key,
    required this.verified,
    this.pending = 0,
    this.compact = false,
    this.animate = true,
  });

  final int verified;
  final int pending;
  final bool compact;
  final bool animate;

  @override
  Widget build(BuildContext context) {
    const segments = GalloonerRecognition.requiredDonations;
    final animateFill = animate && !MediaQuery.disableAnimationsOf(context);
    final height = compact ? 5.0 : RewardsTokens.galloonerProgressHeight;
    final radius = BorderRadius.circular(height / 2);
    final highlightedEnd = verified + math.max(1, pending);
    return Semantics(
      container: true,
      label: '$verified of $segments verified donations',
      hint: pending == 0 ? null : '$pending awaiting verification',
      excludeSemantics: true,
      child: TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: verified.toDouble()),
        duration: animateFill
            ? const Duration(milliseconds: 620)
            : Duration.zero,
        curve: Curves.easeInOut,
        builder: (context, progress, child) => LayoutBuilder(
          builder: (context, constraints) {
            final gap = math.min(
              compact ? 3.0 : RewardsTokens.galloonerProgressSpacing,
              constraints.maxWidth / (segments * 2),
            );
            final fill = animateFill ? progress : verified.toDouble();
            return Row(
              children: [
                for (var index = 0; index < segments; index++) ...[
                  if (index > 0) SizedBox(width: gap),
                  Expanded(
                    child: Container(
                      height: height,
                      clipBehavior: Clip.antiAlias,
                      decoration: BoxDecoration(
                        color: RewardsTokens.galloonerTrack,
                        border:
                            !compact &&
                                index >= verified &&
                                index < highlightedEnd
                            ? Border.all(color: RewardsTokens.gold)
                            : null,
                        borderRadius: radius,
                      ),
                      child: index < fill
                          ? FractionallySizedBox(
                              alignment: AlignmentDirectional.centerStart,
                              widthFactor: (fill - index).clamp(0.0, 1.0),
                              child: Container(
                                decoration: const BoxDecoration(
                                  gradient:
                                      RewardsTokens.galloonerProgressGradient,
                                ),
                              ),
                            )
                          : null,
                    ),
                  ),
                ],
              ],
            );
          },
        ),
      ),
    );
  }
}
