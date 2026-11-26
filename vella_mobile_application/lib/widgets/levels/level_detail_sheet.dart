import 'package:flutter/material.dart';

import '../../core/models/level_roadmap.dart';
import 'levels_tokens.dart';

Future<void> showLevelDetailSheet(
  BuildContext context,
  RoadmapLevel level,
  int totalXp,
) {
  return showModalBottomSheet<void>(
    context: context,
    useSafeArea: true,
    isScrollControlled: true,
    showDragHandle: true,
    backgroundColor: LevelsTokens.white,
    sheetAnimationStyle: MediaQuery.disableAnimationsOf(context)
        ? AnimationStyle.noAnimation
        : null,
    builder: (context) => _LevelDetailSheet(level: level, totalXp: totalXp),
  );
}

class _LevelDetailSheet extends StatelessWidget {
  const _LevelDetailSheet({required this.level, required this.totalXp});

  final RoadmapLevel level;
  final int totalXp;

  @override
  Widget build(BuildContext context) {
    final format = MaterialLocalizations.of(context).formatDecimal;
    return SafeArea(
      top: false,
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(
          LevelsTokens.side,
          0,
          LevelsTokens.side,
          24,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Semantics(
              header: true,
              child: Text(
                'Level ${level.level}',
                style: LevelsTokens.text(24, weight: FontWeight.w700),
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Unlocks at ${format(level.minXp)} XP',
              style: LevelsTokens.text(15, color: LevelsTokens.muted),
            ),
            const SizedBox(height: 4),
            Text(
              'You need ${format(level.minXp - totalXp)} more XP',
              style: LevelsTokens.text(
                16,
                color: LevelsTokens.crimson,
                weight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 24),
            Text(
              'How to earn XP',
              style: LevelsTokens.text(17, weight: FontWeight.w700),
            ),
            const SizedBox(height: 8),
            for (final (label, xp, icon) in [
              ('Verified donation', 100, Icons.water_drop_outlined),
              ('Successful referral', 25, Icons.group_outlined),
              ('Passed quiz', 10, Icons.menu_book_outlined),
            ])
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Row(
                  children: [
                    ExcludeSemantics(
                      child: Icon(icon, color: LevelsTokens.crimson, size: 20),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        label,
                        style: LevelsTokens.text(14, weight: FontWeight.w500),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      '+$xp XP',
                      style: LevelsTokens.text(
                        14,
                        color: LevelsTokens.crimson,
                        weight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            const SizedBox(height: 16),
            Text(
              'XP values are proposed and subject to approval.',
              style: LevelsTokens.text(12, color: LevelsTokens.muted),
            ),
          ],
        ),
      ),
    );
  }
}
