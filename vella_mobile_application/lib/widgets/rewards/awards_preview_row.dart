import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'rewards_preview_data.dart';
import 'rewards_section_header.dart';
import 'rewards_tokens.dart';

class AwardsPreviewRow extends StatelessWidget {
  const AwardsPreviewRow({
    super.key,
    this.onSeeAll,
    this.awardActions = const [],
  });

  final VoidCallback? onSeeAll;
  final List<VoidCallback?> awardActions;

  @override
  Widget build(BuildContext context) {
    final textScale = MediaQuery.textScalerOf(context);
    final minHeight = 242.0 + math.max(0.0, textScale.scale(16) - 16) * 10;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(
            horizontal: RewardsTokens.pageInset,
          ),
          child: RewardsSectionHeader(
            title: 'Awards & Certificates',
            actionKey: const Key('awards-see-all'),
            subtitle: 'Sample certificates',
            onSeeAll: onSeeAll,
          ),
        ),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.fromLTRB(
            RewardsTokens.pageInset,
            8,
            RewardsTokens.pageInset,
            12,
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (final (i, award) in RewardsPreviewData.awards.indexed) ...[
                if (i > 0) const SizedBox(width: 12),
                _AwardTile(
                  award: award,
                  minHeight: minHeight,
                  // ignore: todo
                  // TODO(rewards): wire up certificate details.
                  onTap: awardActions.elementAtOrNull(i),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }
}

class _AwardTile extends StatelessWidget {
  const _AwardTile({required this.award, required this.minHeight, this.onTap});

  final PreviewAward award;
  final double minHeight;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final source = award.source;
    return Container(
      width: 236,
      decoration: RewardsTokens.card(border: source != null),
      child: CustomPaint(
        foregroundPainter: source == null ? const _DashedAwardBorder() : null,
        child: Material(
          type: MaterialType.transparency,
          child: InkWell(
            onTap: onTap,
            borderRadius: BorderRadius.circular(RewardsTokens.cardRadius),
            child: Semantics(
              button: onTap != null,
              child: ConstrainedBox(
                constraints: BoxConstraints(minHeight: minHeight),
                child: Padding(
                  padding: const EdgeInsets.all(RewardsTokens.cardPadding),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          CertificateThumbnail(
                            art: award.art,
                            locked: source == null,
                          ),
                          const SizedBox(height: 16),
                          Text(
                            award.title,
                            style: RewardsTokens.text(
                              16,
                              weight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            award.detail,
                            style: RewardsTokens.text(
                              12,
                              color: RewardsTokens.muted,
                            ),
                          ),
                        ],
                      ),
                      if (source != null)
                        Padding(
                          padding: const EdgeInsets.only(top: 12),
                          child: DecoratedBox(
                            decoration: BoxDecoration(
                              color: RewardsTokens.creamChip,
                              borderRadius: BorderRadius.circular(
                                RewardsTokens.chipRadius,
                              ),
                            ),
                            child: Padding(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 6,
                              ),
                              child: Text(
                                source,
                                style: RewardsTokens.text(
                                  12,
                                  color: RewardsTokens.chipText,
                                  weight: FontWeight.w500,
                                ),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class CertificateThumbnail extends StatelessWidget {
  const CertificateThumbnail({
    super.key,
    required this.art,
    this.locked = false,
  });

  final PreviewArtwork art;
  final bool locked;

  @override
  Widget build(BuildContext context) {
    Color tint(Color color) =>
        locked ? Color.lerp(RewardsTokens.cardBottom, color, .5)! : color;

    final paper = tint(RewardsTokens.cream);
    final edge = tint(RewardsTokens.creamEdge);
    return ExcludeSemantics(
      child: Container(
        width: 100,
        height: 66,
        padding: const EdgeInsets.all(4),
        decoration: BoxDecoration(
          color: paper,
          border: Border.all(color: tint(RewardsTokens.gold), width: 1.5),
          borderRadius: BorderRadius.circular(8),
        ),
        child: DecoratedBox(
          decoration: BoxDecoration(
            border: Border.all(color: edge),
            borderRadius: BorderRadius.circular(4),
          ),
          child: Stack(
            children: [
              Positioned(
                top: 18,
                left: 10,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(width: 44, height: 3, color: edge),
                    const SizedBox(height: 6),
                    Container(width: 36, height: 3, color: edge),
                  ],
                ),
              ),
              Positioned(
                bottom: 4,
                right: 4,
                child: Container(
                  width: 25,
                  height: 25,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: locked
                        ? LinearGradient(
                            colors: [
                              tint(RewardsTokens.goldLight),
                              tint(RewardsTokens.goldMedalDark),
                            ],
                          )
                        : RewardsTokens.goldGradient,
                  ),
                  child: Icon(
                    locked
                        ? Icons.lock_outline_rounded
                        : art == PreviewArtwork.donation
                        ? Icons.water_drop_outlined
                        : Icons.groups_outlined,
                    size: 15,
                    color: locked
                        ? RewardsTokens.chipText
                        : RewardsTokens.white,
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

class _DashedAwardBorder extends CustomPainter {
  const _DashedAwardBorder();

  @override
  void paint(Canvas canvas, Size size) {
    final outline = Path()
      ..addRRect(
        RRect.fromRectAndRadius(
          (Offset.zero & size).deflate(.5),
          const Radius.circular(RewardsTokens.cardRadius),
        ),
      );
    final metric = outline.computeMetrics().first;
    final paint = Paint()
      ..color = RewardsTokens.gold.withValues(alpha: .60)
      ..strokeWidth = 1
      ..style = PaintingStyle.stroke;
    for (var start = 0.0; start < metric.length; start += 8) {
      canvas.drawPath(
        metric.extractPath(start, math.min(start + 4, metric.length)),
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(_DashedAwardBorder oldDelegate) => false;
}
