import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/models/rewards_models.dart';
import 'rewards_tokens.dart';
import 'viewport_entrance.dart';

class GalloonerCard extends StatelessWidget {
  const GalloonerCard({super.key, required this.overview, this.onTap});

  final RewardsOverview overview;
  final VoidCallback? onTap;

  static const _caption = 'Based on verified donations, not XP.';

  @override
  Widget build(BuildContext context) {
    final count = overview.verifiedCompletedDonations;
    final required = overview.galloonerRequiredDonations;
    final donations = count == null
        ? 'Verified donation count unavailable'
        : '$count of $required verified donations';
    final status = count == null
        ? ''
        : count < required
        ? 'In progress, '
        : 'Eligible, awaiting confirmation, ';
    final actionHint = onTap == null ? '' : ' View details';

    return Semantics(
      button: onTap != null,
      label: 'Gallooner, $status$donations. $_caption$actionHint',
      onTap: onTap,
      excludeSemantics: true,
      child: DecoratedBox(
        decoration: RewardsTokens.galloonerCardDecoration,
        child: Material(
          type: MaterialType.transparency,
          child: InkWell(
            onTap: onTap,
            borderRadius: RewardsTokens.galloonerCardRadius,
            child: ViewportEntrance(
              duration: const Duration(milliseconds: 960),
              startWhenPartiallyVisible: true,
              builder: (context, controller) {
                final entrance = controller.drive(
                  CurveTween(curve: Curves.easeOutCubic),
                );
                final sealEntrance = controller.drive(
                  CurveTween(curve: const Interval(.08, .76)),
                );
                final progressEntrance = controller.drive(
                  CurveTween(
                    curve: const Interval(.24, 1, curve: Curves.easeOutCubic),
                  ),
                );
                return AnimatedBuilder(
                  animation: entrance,
                  child: Padding(
                    padding: const EdgeInsetsDirectional.fromSTEB(
                      12,
                      20,
                      16,
                      22,
                    ),
                    child: Row(
                      children: [
                        Padding(
                          padding: const EdgeInsets.only(top: 8),
                          child: AnimatedBuilder(
                            animation: sealEntrance,
                            child: Transform.scale(
                              scale: 1.3,
                              child: Image.asset(
                                RewardsTokens.galloonerSealAsset,
                                width: 80,
                                height: 90,
                                fit: BoxFit.contain,
                              ),
                            ),
                            builder: (context, child) {
                              final pop = Curves.easeOutBack.transform(
                                sealEntrance.value,
                              );
                              return Opacity(
                                opacity: sealEntrance.value.clamp(0.0, 1.0),
                                child: Transform.rotate(
                                  angle: (1 - pop) * -.26,
                                  child: Transform.scale(
                                    scale: .58 + .42 * pop,
                                    child: child,
                                  ),
                                ),
                              );
                            },
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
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
                                style: RewardsTokens.text(
                                  20,
                                  weight: FontWeight.w700,
                                  letterSpacing: -.2,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                donations,
                                style: RewardsTokens.text(
                                  13,
                                  weight: FontWeight.w500,
                                ),
                              ),
                              if (count != null) ...[
                                const SizedBox(height: 10),
                                GalloonerDonationProgress(
                                  verified: count,
                                  required: required,
                                  entrance: progressEntrance,
                                ),
                              ],
                              const SizedBox(height: 8),
                              ConstrainedBox(
                                constraints: const BoxConstraints(
                                  maxWidth: 194,
                                ),
                                child: Text(
                                  _caption,
                                  style: RewardsTokens.text(
                                    13,
                                    color: RewardsTokens.muted,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        if (count != null) ...[
                          const SizedBox(width: 16),
                          const Icon(
                            Icons.chevron_right_rounded,
                            size: 16,
                            color: RewardsTokens.chevron,
                          ),
                        ],
                      ],
                    ),
                  ),
                  builder: (context, child) => Opacity(
                    opacity: entrance.value,
                    child: Transform.translate(
                      offset: Offset(0, 14 * (1 - entrance.value)),
                      child: child,
                    ),
                  ),
                );
              },
            ),
          ),
        ),
      ),
    );
  }
}

class GalloonerDonationProgress extends StatelessWidget {
  const GalloonerDonationProgress({
    super.key,
    required this.verified,
    required this.required,
    this.height = RewardsTokens.galloonerProgressHeight,
    this.spacing = RewardsTokens.galloonerProgressSpacing,
    this.entrance = kAlwaysCompleteAnimation,
  });

  final int verified;
  final int required;
  final double height;
  final double spacing;
  final Animation<double> entrance;

  @override
  Widget build(BuildContext context) {
    if (required <= 0) return const SizedBox.shrink();
    final completed = verified.clamp(0, required);

    return LayoutBuilder(
      builder: (context, constraints) {
        final gap = math.min(spacing, constraints.maxWidth / required * .25);
        final radius = BorderRadius.circular(height / 2);
        return AnimatedBuilder(
          animation: entrance,
          builder: (context, _) {
            final revealed = entrance.value * completed;
            final filled = revealed.floor();
            return Row(
              children: [
                for (var step = 0; step < required; step++) ...[
                  if (step > 0) SizedBox(width: gap),
                  Expanded(
                    child: Container(
                      height: height,
                      decoration: BoxDecoration(
                        borderRadius: radius,
                        gradient: step < filled
                            ? RewardsTokens.galloonerProgressGradient
                            : step == filled && revealed > filled
                            ? Gradient.lerp(
                                null,
                                RewardsTokens.galloonerProgressGradient,
                                Curves.easeOut.transform(revealed - filled),
                              )
                            : null,
                        color: step < filled
                            ? null
                            : RewardsTokens.galloonerTrack,
                        border: step == completed
                            ? Border.all(color: RewardsTokens.gold)
                            : null,
                      ),
                    ),
                  ),
                ],
              ],
            );
          },
        );
      },
    );
  }
}
