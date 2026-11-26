import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/models/level_roadmap.dart';
import 'level_badge.dart';
import 'levels_tokens.dart';

class LevelCard extends StatelessWidget {
  const LevelCard({
    super.key,
    required this.level,
    required this.state,
    required this.intro,
    this.progress,
    this.onTap,
  });

  final RoadmapLevel level;
  final LevelCardState state;
  final Animation<double> intro;
  final RoadmapProgress? progress;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final current = state == LevelCardState.current;
    final locked = state == LevelCardState.locked;
    final format = MaterialLocalizations.of(context).formatDecimal;
    final name = 'Level ${level.level}';
    final min = format(level.minXp);
    final next = progress?.next;
    final remaining = progress?.xpToNextLevel;
    final nextLabel = next == null || remaining == null
        ? null
        : '${format(remaining)} XP to Level ${next.level}';
    final earnedXp = progress?.totalXp ?? level.minXp;
    final reachedDate = level.reachedDate;
    final subtitle = switch (state) {
      LevelCardState.completed =>
        reachedDate == null ? 'Completed' : 'Reached $reachedDate',
      LevelCardState.current =>
        next == null
            ? '${format(earnedXp)} XP'
            : '${format(earnedXp)} / ${format(next.minXp)} XP',
      LevelCardState.locked => '$min XP',
    };
    final title = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          name,
          style: LevelsTokens.text(
            current ? 17 : 15,
            color: locked ? LevelsTokens.lockedText : LevelsTokens.ink,
            weight: FontWeight.w500,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          subtitle,
          style: LevelsTokens.text(
            12,
            color: locked ? LevelsTokens.lockedText : LevelsTokens.muted,
          ),
        ),
      ],
    );

    final card = Container(
      constraints: BoxConstraints(minHeight: current ? 142 : 82),
      alignment: AlignmentDirectional.centerStart,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: LevelsTokens.white,
        gradient: current ? LevelsTokens.currentGradient : null,
        borderRadius: BorderRadius.circular(LevelsTokens.radius),
        border: Border.all(
          color: current ? LevelsTokens.crimson : LevelsTokens.cardBorder,
        ),
        boxShadow: locked ? null : LevelsTokens.cardShadow,
      ),
      child: Row(
        crossAxisAlignment: current
            ? CrossAxisAlignment.start
            : CrossAxisAlignment.center,
        children: [
          Transform.translate(
            offset: Offset(0, current ? -8 : 0),
            child: LevelBadge(
              label: '${level.level}',
              state: state,
              size: current ? 56 : 50,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: current
                ? Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Wrap(
                        alignment: WrapAlignment.spaceBetween,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        spacing: 8,
                        runSpacing: 8,
                        children: [title, const _CurrentChip()],
                      ),
                      if (nextLabel != null) ...[
                        const SizedBox(height: 20),
                        _CurrentProgress(
                          value: (earnedXp / next!.minXp).clamp(0.0, 1.0),
                          intro: intro,
                        ),
                        const SizedBox(height: 9),
                        Text(
                          nextLabel,
                          style: LevelsTokens.text(
                            13,
                            color: LevelsTokens.crimson,
                            weight: FontWeight.w500,
                          ),
                        ),
                      ],
                    ],
                  )
                : Row(
                    children: [
                      Expanded(child: title),
                      const SizedBox(width: 8),
                      if (locked)
                        const Icon(
                          Icons.lock_rounded,
                          size: 16,
                          color: LevelsTokens.lockedText,
                        )
                      else
                        const _CompletedCheck(),
                    ],
                  ),
          ),
        ],
      ),
    );

    final tap = onTap;
    if (locked && tap != null) {
      return Semantics(
        button: true,
        onTap: tap,
        excludeSemantics: true,
        label: '$name, locked, unlocks at $min XP',
        child: _LockedPress(onTap: tap, child: card),
      );
    }
    if (current) {
      return Semantics(
        label: [
          name,
          'current level',
          subtitle,
          ?nextLabel,
        ].join(', '),
        excludeSemantics: true,
        child: card,
      );
    }
    return card;
  }
}

class _CurrentChip extends StatelessWidget {
  const _CurrentChip();

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      color: LevelsTokens.goldPale,
      borderRadius: BorderRadius.circular(20),
    ),
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      child: Text(
        'You are here',
        style: LevelsTokens.text(
          11,
          color: LevelsTokens.chipInk,
          weight: FontWeight.w700,
        ),
      ),
    ),
  );
}

class _CompletedCheck extends StatelessWidget {
  const _CompletedCheck();

  @override
  Widget build(BuildContext context) => Semantics(
    label: 'Completed',
    child: const CircleAvatar(
      radius: 12,
      backgroundColor: LevelsTokens.activeTab,
      foregroundColor: LevelsTokens.burgundy,
      child: Icon(Icons.check_rounded, size: 15),
    ),
  );
}

class _CurrentProgress extends StatelessWidget {
  const _CurrentProgress({required this.value, required this.intro});

  final double value;
  final Animation<double> intro;

  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(8),
    child: ColoredBox(
      color: LevelsTokens.track,
      child: SizedBox(
        height: 9,
        width: double.infinity,
        child: AnimatedBuilder(
          animation: intro,
          builder: (context, child) => FractionallySizedBox(
            alignment: AlignmentDirectional.centerStart,
            widthFactor: value * Curves.easeOutCubic.transform(intro.value),
            child: child,
          ),
          child: const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LevelsTokens.progressGradient,
              borderRadius: BorderRadius.all(Radius.circular(8)),
            ),
          ),
        ),
      ),
    ),
  );
}

class _LockedPress extends StatefulWidget {
  const _LockedPress({required this.onTap, required this.child});

  final VoidCallback onTap;
  final Widget child;

  @override
  State<_LockedPress> createState() => _LockedPressState();
}

class _LockedPressState extends State<_LockedPress> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    final reducedMotion = MediaQuery.disableAnimationsOf(context);
    return AnimatedScale(
      scale: _pressed && !reducedMotion ? .98 : 1,
      duration: reducedMotion
          ? Duration.zero
          : const Duration(milliseconds: 100),
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          onTap: widget.onTap,
          onHighlightChanged: reducedMotion
              ? null
              : (pressed) => setState(() => _pressed = pressed),
          excludeFromSemantics: true,
          borderRadius: BorderRadius.circular(LevelsTokens.radius),
          child: widget.child,
        ),
      ),
    );
  }
}

class ComingSoonCard extends StatelessWidget {
  const ComingSoonCard({super.key});

  @override
  Widget build(BuildContext context) => CustomPaint(
    foregroundPainter: const _DashedOutline(),
    child: Padding(
      padding: const EdgeInsets.symmetric(
        horizontal: LevelsTokens.cardInset,
        vertical: 18,
      ),
      child: Column(
        children: [
          const Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              LevelBadge(label: '?', size: 38, state: LevelCardState.locked),
              LevelBadge(label: '?', size: 38, state: LevelCardState.locked),
            ],
          ),
          const CircleAvatar(
            radius: 16,
            backgroundColor: Color(0xFFF7E1E7),
            foregroundColor: LevelsTokens.burgundy,
            child: Icon(Icons.auto_awesome, size: 15),
          ),
          const SizedBox(height: 9),
          Text(
            'More levels are coming soon',
            textAlign: TextAlign.center,
            style: LevelsTokens.text(14, color: LevelsTokens.burgundy),
          ),
          const SizedBox(height: 6),
          Text(
            'Keep donating and earning XP. New levels will be added as VELLA grows.',
            textAlign: TextAlign.center,
            style: LevelsTokens.text(
              12,
              color: LevelsTokens.muted,
              height: 1.4,
            ),
          ),
        ],
      ),
    ),
  );
}

class _DashedOutline extends CustomPainter {
  const _DashedOutline();

  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..addRRect(
        RRect.fromRectAndRadius(
          (Offset.zero & size).deflate(.5),
          const Radius.circular(LevelsTokens.radius),
        ),
      );
    final paint = Paint()
      ..color = LevelsTokens.cardBorder
      ..style = PaintingStyle.stroke;
    for (final contour in path.computeMetrics()) {
      for (var offset = 0.0; offset < contour.length; offset += 4) {
        canvas.drawPath(
          contour.extractPath(offset, math.min(offset + 2, contour.length)),
          paint,
        );
      }
    }
  }

  @override
  bool shouldRepaint(_DashedOutline oldDelegate) => false;
}
