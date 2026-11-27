import 'package:flutter/material.dart';

import 'points_history_section.dart';
import 'rewards_preview_data.dart';
import 'rewards_section_header.dart';
import 'rewards_tokens.dart';

const _caption = Color(0xFF796B74);

class PointsHistoryPreviewCard extends StatelessWidget {
  const PointsHistoryPreviewCard({super.key, this.onSeeAll});

  final VoidCallback? onSeeAll;

  @override
  Widget build(BuildContext context) {
    final entries = RewardsPreviewData.points;
    final totalXp = entries.fold(0, (total, entry) => total + entry.xp);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        RewardsSectionHeader(
          title: 'Points history',
          subtitle: 'Your earned XP',
          actionKey: const Key('history-see-all'),
          onSeeAll: onSeeAll,
        ),
        const SizedBox(height: 14),
        _MonthlySummary(entries: entries, totalXp: totalXp),
        const SizedBox(height: 14),
        for (final (index, entry) in entries.indexed) ...[
          if (index > 0) const SizedBox(height: 10),
          _ActivityCard(entry: entry),
        ],
      ],
    );
  }
}

class _MonthlySummary extends StatelessWidget {
  const _MonthlySummary({required this.entries, required this.totalXp});

  final List<PreviewPoints> entries;
  final int totalXp;

  static const _xpInk = Color(0xFF741B35);
  static const _accent = Color(0xFF884853);

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(18),
    decoration: BoxDecoration(
      gradient: const RadialGradient(
        center: Alignment(.85, -.9),
        radius: .95,
        colors: [Color(0xFFFFE3EB), Color(0xFFFFF3F4)],
      ),
      border: Border.all(color: const Color(0xFFF2D7DE)),
      borderRadius: BorderRadius.circular(RewardsTokens.cardRadius),
      boxShadow: RewardsTokens.cardShadow,
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            const Icon(Icons.auto_awesome, color: _accent, size: 17),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                RewardsPreviewData.pointsPeriod,
                style: RewardsTokens.text(
                  13,
                  color: _accent,
                  weight: FontWeight.w500,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        Text.rich(
          TextSpan(
            children: [
              TextSpan(
                text:
                    '+${MaterialLocalizations.of(context).formatDecimal(totalXp)}',
                style: RewardsTokens.text(
                  34,
                  color: _xpInk,
                  height: 1.19,
                  letterSpacing: -1,
                ),
              ),
              const TextSpan(text: ' XP earned'),
            ],
          ),
          style: RewardsTokens.text(15, color: _accent),
        ),
        const SizedBox(height: 14),
        ExcludeSemantics(
          child: ClipRRect(
            borderRadius: BorderRadius.circular(10),
            child: SizedBox(
              height: 10,
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  for (final (index, entry) in entries
                      .where((entry) => entry.xp > 0)
                      .indexed) ...[
                    if (index > 0) const SizedBox(width: 3),
                    Expanded(
                      flex: entry.xp,
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: _categoryGradient(entry.art),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 12),
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          spacing: 10,
          runSpacing: 6,
          children: [
            for (final entry in entries)
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  DecoratedBox(
                    decoration: BoxDecoration(
                      color: pointsHistoryCategoryStyles[entry.art]!.chart,
                      shape: BoxShape.circle,
                    ),
                    child: const SizedBox.square(dimension: 7),
                  ),
                  const SizedBox(width: 5),
                  Flexible(
                    child: Text.rich(
                      TextSpan(
                        text: '${entry.title} ',
                        children: [
                          TextSpan(
                            text: '${totalXp == 0 ? 0 : (entry.xp * 100 / totalXp).round()}%',
                            style: const TextStyle(
                              color: _xpInk,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                      style: RewardsTokens.text(11, color: _caption),
                    ),
                  ),
                ],
              ),
          ],
        ),
      ],
    ),
  );

  LinearGradient _categoryGradient(PreviewArtwork art) {
    final color = pointsHistoryCategoryStyles[art]!.chart;
    return LinearGradient(
      colors: [Color.lerp(color, Colors.white, .4)!, color],
    );
  }
}

class _ActivityCard extends StatelessWidget {
  const _ActivityCard({required this.entry});

  final PreviewPoints entry;

  @override
  Widget build(BuildContext context) {
    final style = pointsHistoryCategoryStyles[entry.art]!;
    final amount =
        '+${MaterialLocalizations.of(context).formatDecimal(entry.xp)}';
    final pending = entry.pending;
    final radius = BorderRadius.circular(RewardsTokens.ticketRadius);
    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: radius,
        border: Border.all(color: const Color(0xFFF1D8CE)),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Colors.white, Color(0xFFFFF5EF)],
        ),
        boxShadow: RewardsTokens.cardShadow,
      ),
      child: Material(
        type: MaterialType.transparency,
        borderRadius: radius,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => Navigator.of(context).push<void>(
            MaterialPageRoute(
              builder: (_) => PointsHistorySection(entry: entry),
            ),
          ),
          child: Container(
            constraints: BoxConstraints(minHeight: pending == null ? 84 : 100),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
            child: Row(
              children: [
                PointsHistoryCategoryIcon(art: entry.art),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        entry.title,
                        style: RewardsTokens.text(15, weight: FontWeight.w500),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        entry.detail,
                        style: RewardsTokens.text(12, color: _caption),
                      ),
                      if (pending != null) ...[
                        const SizedBox(height: 6),
                        _PendingStatus(label: pending),
                      ],
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      amount,
                      style: RewardsTokens.text(
                        15,
                        color: style.ink,
                        weight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text('XP', style: RewardsTokens.text(10, color: _caption)),
                  ],
                ),
                const SizedBox(width: 12),
                const Icon(
                  Icons.chevron_right_rounded,
                  color: RewardsTokens.chevron,
                  size: 18,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _PendingStatus extends StatelessWidget {
  const _PendingStatus({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: const ShapeDecoration(
      shape: StadiumBorder(),
      gradient: LinearGradient(colors: [Color(0xFFFFF1D5), Color(0xFFFFE1A1)]),
    ),
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.schedule, size: 12, color: Color(0xFF704200)),
          const SizedBox(width: 4),
          Flexible(
            child: Text(
              label,
              style: RewardsTokens.text(
                11,
                color: const Color(0xFF704200),
                weight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    ),
  );
}
