import 'package:flutter/material.dart';

import '../../core/models/rewards_models.dart';
import 'rewards_art.dart';
import 'rewards_tokens.dart';
import 'viewport_entrance.dart';

const _gold = Color(0xFFFFD671);
const _softWhite = Color(0xFFFFDFE3);

class LeaderboardSection extends StatefulWidget {
  const LeaderboardSection({
    super.key,
    required this.leaderboard,
    this.onViewAll,
    this.onJoin,
    this.emptyMessage = 'No cumulative XP rankings yet.',
  });

  final LeaderboardPreview leaderboard;
  final VoidCallback? onViewAll;
  final VoidCallback? onJoin;
  final String emptyMessage;

  @override
  State<LeaderboardSection> createState() => _LeaderboardSectionState();
}

class _LeaderboardSectionState extends State<LeaderboardSection>
    with AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => true;

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final view = widget.leaderboard;
    final onJoin = widget.onJoin;
    final entries = view.topEntries;
    final podium = {
      for (final (index, entry) in entries.take(3).indexed) index + 1: entry,
    };
    final rows = entries.skip(3).take(2).toList();
    if (!podium.values.any((entry) => entry.isCurrentUser) &&
        !rows.any((entry) => entry.isCurrentUser)) {
      final currentUser = entries
          .where((entry) => entry.isCurrentUser)
          .firstOrNull;
      if (currentUser != null) {
        rows.add(currentUser);
      } else if (view.rank > 0) {
        rows.add(
          LeaderboardEntry(
            rank: view.rank,
            displayName: view.currentUserName,
            username: view.currentUsername,
            avatarUrl: view.currentAvatarUrl,
            score: view.currentUserScore,
            isCurrentUser: true,
          ),
        );
      }
    }
    const scoreUnit = 'XP';
    final onViewAll = widget.onViewAll;

    return Container(
      padding: EdgeInsets.all(onJoin == null ? 18 : 20),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(25),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF590A16), Color(0xFF7B1123), Color(0xFF88122B)],
          stops: [0, .56, 1],
        ),
        boxShadow: RewardsTokens.cardShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Semantics(
                      header: true,
                      child: Text(
                        'Leaderboard',
                        style: rewardsType(
                          onJoin == null ? 20 : 18,
                          color: Colors.white,
                          weight: FontWeight.w700,
                          spacing: -.4,
                        ),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${view.category} · ${onJoin == null ? 'All time' : 'Cumulative'}',
                      style: rewardsType(12, color: _softWhite),
                    ),
                  ],
                ),
              ),
              if (onViewAll != null)
                TextButton(
                  onPressed: onViewAll,
                  style: TextButton.styleFrom(
                    foregroundColor: RewardsTokens.goldLight,
                    padding: const EdgeInsets.only(left: 6),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'View all',
                        style: rewardsType(
                          13,
                          color: RewardsTokens.goldLight,
                          weight: FontWeight.w500,
                        ),
                      ),
                      const Icon(Icons.chevron_right_rounded, size: 16),
                    ],
                  ),
                ),
            ],
          ),
          if (onJoin != null) ...[
            const SizedBox(height: 36),
            _LeaderboardJoinPreview(onJoin: onJoin),
          ] else ...[
            const SizedBox(height: 16),
            if (podium.isNotEmpty)
              LeaderboardPodium(
                entries: podium,
                scoreUnit: scoreUnit,
                animate: true,
              ),
            if (entries.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 18),
                child: Text(
                  widget.emptyMessage,
                  textAlign: TextAlign.center,
                  style: rewardsType(13, color: _softWhite),
                ),
              ),
            if (rows.isNotEmpty) ...[
              const SizedBox(height: 11),
              for (final (index, entry) in rows.indexed)
                Padding(
                  padding: EdgeInsets.only(
                    top: index == 0 ? 0 : (entry.isCurrentUser ? 10 : 6),
                  ),
                  child: _RankingRow(entry: entry, scoreUnit: scoreUnit),
                ),
            ],
          ],
          SizedBox(height: onJoin == null ? 15 : 22),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 4),
            child: Text(
              'Rankings recognize verified history. Please donate only when medically eligible.',
              textAlign: TextAlign.center,
              style: rewardsType(12, color: _softWhite, height: 1.4),
            ),
          ),
        ],
      ),
    );
  }
}

class _LeaderboardJoinPreview extends StatelessWidget {
  const _LeaderboardJoinPreview({required this.onJoin});

  final VoidCallback onJoin;

  @override
  Widget build(BuildContext context) => Stack(
    alignment: Alignment.topCenter,
    clipBehavior: Clip.none,
    children: [
      Positioned(
        top: -14,
        child: Container(
          width: 178,
          height: 178,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            border: Border.all(color: const Color(0x18FFD8CC)),
          ),
        ),
      ),
      Container(
        width: double.infinity,
        constraints: const BoxConstraints(minHeight: 348),
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: const Color(0x38FFD6CE)),
          gradient: const LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFF530914), Color(0xFF580815), Color(0xFF661924)],
            stops: [0, .78, 1],
          ),
        ),
        child: Stack(
          alignment: Alignment.center,
          children: [
            for (final (alignment, size) in const [
              (Alignment(-.76, -.9), 68.0),
              (Alignment(0, -.8), 92.0),
              (Alignment(.76, -.9), 68.0),
            ])
              Positioned.fill(
                child: Align(
                  alignment: alignment,
                  child: SizedBox.square(
                    dimension: size,
                    child: const DecoratedBox(
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        gradient: RadialGradient(
                          colors: [Color(0x12FFE3C8), Color(0x00FFE3C8)],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 40, 20, 24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'Join the leaderboard (optional)',
                    textAlign: TextAlign.center,
                    style: rewardsType(
                      14,
                      color: Colors.white,
                      weight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 6),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 220),
                    child: Text(
                      'Joining shares your display name, initials, rank, and XP.',
                      textAlign: TextAlign.center,
                      style: rewardsType(11, color: _softWhite, height: 1.4),
                    ),
                  ),
                  const SizedBox(height: 12),
                  LeaderboardJoinButton(onPressed: onJoin, pill: true),
                ],
              ),
            ),
          ],
        ),
      ),
    ],
  );
}

class LeaderboardJoinButton extends StatelessWidget {
  const LeaderboardJoinButton({
    super.key,
    required this.onPressed,
    this.pill = false,
  });

  final VoidCallback onPressed;
  final bool pill;

  @override
  Widget build(BuildContext context) => Material(
    color: Colors.transparent,
    shape: pill
        ? const StadiumBorder()
        : RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    clipBehavior: Clip.antiAlias,
    child: Ink(
      decoration: const BoxDecoration(gradient: RewardsTokens.goldGradient),
      child: TextButton(
        onPressed: onPressed,
        style: TextButton.styleFrom(
          foregroundColor: RewardsTokens.ink,
          minimumSize: Size(pill ? 82 : 76, RewardsTokens.tapSize),
          padding: const EdgeInsets.symmetric(horizontal: 12),
          textStyle: RewardsTokens.text(12, weight: FontWeight.w700),
        ),
        child: const Text('Join'),
      ),
    ),
  );
}

class LeaderboardPodium extends StatelessWidget {
  const LeaderboardPodium({
    super.key,
    required this.entries,
    required this.scoreUnit,
    required this.animate,
    this.showcase = false,
  });

  final Map<int, LeaderboardEntry> entries;
  final String scoreUnit;
  final bool animate;
  final bool showcase;

  @override
  Widget build(BuildContext context) =>
      animate && !MediaQuery.disableAnimationsOf(context)
      ? ViewportEntrance(
          duration: const Duration(milliseconds: 940),
          builder: (context, progress) => _buildPodium(progress),
        )
      : _buildPodium();

  Widget _buildPodium([Animation<double>? progress]) {
    return Stack(
      alignment: Alignment.topCenter,
      children: [
        if (animate && entries.containsKey(1))
          Positioned(top: 0, child: _FirstPlaceHalo(animate: progress != null))
        else
          Positioned(
            top: 4,
            child: ExcludeSemantics(
              child: Container(
                width: 196,
                height: 196,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(color: const Color(0x23FFADAD)),
                  gradient: const RadialGradient(
                    colors: [Color(0x1AF4B39A), Color(0x00F4B39A)],
                  ),
                ),
              ),
            ),
          ),
        Row(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            for (final rank in [2, 1, 3]) ...[
              if (rank != 2) SizedBox(width: showcase ? 8 : 6),
              Expanded(child: _entry(rank, progress)),
            ],
          ],
        ),
      ],
    );
  }

  Widget _entry(int rank, Animation<double>? progress) {
    final entry = entries[rank];
    if (entry == null) return const SizedBox.shrink();
    final podiumEntry = _PodiumEntry(
      entry: entry,
      scoreUnit: scoreUnit,
      slot: rank,
      showcase: showcase,
      shine: rank == 1
          ? progress?.drive(CurveTween(curve: const Interval(.43, 1)))
          : null,
    );
    if (progress == null) return podiumEntry;

    final delay = (rank - 1) * .08;
    final rise = progress.drive(
      CurveTween(
        curve: Interval(delay, delay + .5, curve: Curves.easeOutCubic),
      ),
    );
    return FadeTransition(
      opacity: rise.drive(Tween(begin: .55, end: 1.0)),
      alwaysIncludeSemantics: true,
      child: SlideTransition(
        key: ValueKey('leaderboard-podium-rise-$rank'),
        position: rise.drive(
          Tween(begin: const Offset(0, .07), end: Offset.zero),
        ),
        child: podiumEntry,
      ),
    );
  }
}

class _FirstPlaceHalo extends StatelessWidget {
  const _FirstPlaceHalo({required this.animate});

  final bool animate;

  @override
  Widget build(BuildContext context) => animate
      ? ViewportEntrance(
          duration: const Duration(milliseconds: 2400),
          startWhenPartiallyVisible: true,
          builder: (context, phase) => _buildHalo(phase),
        )
      : _buildHalo();

  Widget _buildHalo([Animation<double>? phase]) {
    final glow = phase?.drive(
      TweenSequence<double>([
        TweenSequenceItem(
          tween: Tween(
            begin: .56,
            end: .96,
          ).chain(CurveTween(curve: Curves.easeInOut)),
          weight: 50,
        ),
        TweenSequenceItem(
          tween: Tween(
            begin: .96,
            end: .56,
          ).chain(CurveTween(curve: Curves.easeInOut)),
          weight: 50,
        ),
      ]),
    );
    const light = DecoratedBox(
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        gradient: RadialGradient(
          center: Alignment(0, -.28),
          colors: [Color(0xA6FFE081), Color(0x59FFD066), Color(0x00FFD066)],
          stops: [0, .43, 1],
        ),
      ),
    );
    return ExcludeSemantics(
      child: SizedBox.square(
        dimension: 136,
        child: Stack(
          fit: StackFit.expand,
          children: [
            if (glow == null)
              const Opacity(opacity: .56, child: light)
            else
              FadeTransition(opacity: glow, child: light),
            if (phase != null)
              for (final delay in [.08, .30]) _ripple(phase, delay),
          ],
        ),
      ),
    );
  }

  Widget _ripple(Animation<double> entrance, double delay) {
    final ripple = entrance.drive(
      CurveTween(curve: Interval(delay, 1, curve: Curves.easeOut)),
    );
    return FadeTransition(
      opacity: ripple.drive(
        TweenSequence<double>([
          TweenSequenceItem(tween: Tween(begin: 0.0, end: .68), weight: 22),
          TweenSequenceItem(tween: Tween(begin: .68, end: 0.0), weight: 78),
        ]),
      ),
      child: ScaleTransition(
        key: ValueKey('leaderboard-rank-one-ripple-$delay'),
        scale: ripple.drive(Tween(begin: .42, end: 1.0)),
        child: const DecoratedBox(
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            border: Border.fromBorderSide(BorderSide(color: _gold, width: 1.5)),
          ),
        ),
      ),
    );
  }
}

class _PodiumEntry extends StatelessWidget {
  const _PodiumEntry({
    required this.entry,
    required this.scoreUnit,
    required this.slot,
    required this.showcase,
    this.shine,
  });

  final LeaderboardEntry entry;
  final String scoreUnit;
  final int slot;
  final bool showcase;
  final Animation<double>? shine;

  @override
  Widget build(BuildContext context) {
    final (metal, height, avatarSize) = switch (slot) {
      1 => (RewardMetal.gold, showcase ? 124.0 : 81.0, showcase ? 64.0 : 47.0),
      2 => (RewardMetal.silver, showcase ? 93.0 : 61.0, showcase ? 56.0 : 39.0),
      _ => (RewardMetal.bronze, showcase ? 69.0 : 46.0, showcase ? 56.0 : 39.0),
    };
    final (stepTop, stepBottom) = showcase
        ? switch (metal) {
            RewardMetal.gold => (
              const Color(0xFFF8D97E),
              const Color(0xFFD6A033),
            ),
            RewardMetal.silver => (
              const Color(0xFFDFE3ED),
              const Color(0xFFB0B8C8),
            ),
            RewardMetal.bronze => (
              const Color(0xFFF2BA93),
              const Color(0xFFC3855C),
            ),
          }
        : (Color.lerp(metal.light, metal.middle, .52)!, metal.dark);
    final score = _score(context, entry.score, scoreUnit);
    final displayName = entry.isCurrentUser && entry.displayName != 'You'
        ? '${entry.displayName} · You'
        : entry.displayName;
    final blockRadius = BorderRadius.vertical(
      top: Radius.circular(showcase ? 16 : 13),
      bottom: Radius.circular(showcase ? 0 : 5),
    );
    final avatar = LeaderboardAvatar(
      entry: entry,
      size: avatarSize,
      ink: metal.ink,
      fill: Colors.white,
      border: metal.middle,
      framed: showcase,
    );
    return Semantics(
      label: 'Rank ${entry.rank}, $displayName, $score',
      excludeSemantics: true,
      child: Column(
        children: [
          if (slot == 1)
            SizedBox(
              width: showcase ? 30 : 22,
              height: showcase ? 27 : 16,
              child: CustomPaint(painter: _Crown(gold: showcase)),
            ),
          avatar,
          const SizedBox(height: 7),
          Text(
            displayName,
            textAlign: TextAlign.center,
            style: rewardsType(
              13,
              color: Colors.white,
              weight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            score,
            textAlign: TextAlign.center,
            style: rewardsType(11, color: _softWhite, weight: FontWeight.w500),
          ),
          const SizedBox(height: 8),
          Container(
            alignment: Alignment.center,
            height: height,
            width: double.infinity,
            decoration: BoxDecoration(
              borderRadius: blockRadius,
              border: Border.all(color: metal.light.withValues(alpha: .45)),
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [stepTop, stepBottom],
              ),
            ),
            child: Stack(
              fit: StackFit.expand,
              children: [
                if (shine case final sweep?)
                  ClipRRect(
                    borderRadius: blockRadius,
                    child: SlideTransition(
                      key: const ValueKey('leaderboard-podium-shine'),
                      position: sweep.drive(
                        Tween(
                          begin: const Offset(-1, 0),
                          end: const Offset(1, 0),
                        ),
                      ),
                      child: const DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                            stops: [.27, .48, .55, .73],
                            colors: [
                              Colors.transparent,
                              Color(0x75FFF3CA),
                              Color(0x28FFF3CA),
                              Colors.transparent,
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                Center(
                  child: Text(
                    '${entry.rank}',
                    textScaler: TextScaler.noScaling,
                    style: RewardsTokens.text(
                      29,
                      color: metal.ink,
                      weight: FontWeight.w700,
                      height: 1,
                      letterSpacing: -.5,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Crown extends CustomPainter {
  const _Crown({this.gold = false});

  final bool gold;

  @override
  void paint(Canvas canvas, Size size) {
    const width = 22.0;
    canvas.save();
    canvas.scale(size.width / width, size.height / 16);
    final paint = Paint()
      ..color = gold ? _gold : _softWhite
      ..style = gold ? PaintingStyle.fill : PaintingStyle.stroke
      ..strokeWidth = 1.2
      ..strokeJoin = StrokeJoin.round;
    const center = width / 2;
    canvas.drawPath(
      Path()
        ..moveTo(3, 4)
        ..lineTo(6, 13)
        ..lineTo(width - 6, 13)
        ..lineTo(width - 3, 4)
        ..lineTo(center + 3, 8)
        ..lineTo(center, 2)
        ..lineTo(center - 3, 8)
        ..close(),
      paint,
    );
    for (final point in [
      const Offset(3, 3),
      Offset(center, 1.6),
      const Offset(width - 3, 3),
    ]) {
      canvas.drawCircle(point, 1.2, paint);
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(_Crown oldDelegate) => gold != oldDelegate.gold;
}

class _RankingRow extends StatelessWidget {
  const _RankingRow({required this.entry, required this.scoreUnit});

  final LeaderboardEntry entry;
  final String scoreUnit;

  @override
  Widget build(BuildContext context) {
    final highlight = entry.isCurrentUser;
    final nameColor = highlight ? rewardsInk : Colors.white;
    final subtitle = highlight ? 'Your ranking' : null;
    return Container(
      decoration: BoxDecoration(
        color: highlight ? Colors.white : const Color(0x1AFFFFFF),
        borderRadius: BorderRadius.circular(15),
        border: Border.all(
          color: highlight ? const Color(0xFFEBCDD2) : const Color(0x18FFFFFF),
        ),
      ),
      padding: EdgeInsets.symmetric(
        horizontal: 9,
        vertical: highlight ? 10 : 6,
      ),
      child: Row(
        children: [
          ConstrainedBox(
            constraints: const BoxConstraints(minWidth: 28, maxWidth: 48),
            child: Text(
              '#${entry.rank}',
              style: rewardsType(
                11,
                color: highlight ? rewardsMaroon : _softWhite,
                weight: FontWeight.w700,
              ),
            ),
          ),
          const SizedBox(width: 5),
          LeaderboardAvatar(
            entry: entry,
            size: highlight ? 35 : 29,
            ink: highlight ? rewardsMaroon : Colors.white,
            fill: highlight ? Colors.white : const Color(0x26FFFFFF),
            border: highlight
                ? const Color(0xFFEBCDD2)
                : const Color(0x3BFFFFFF),
          ),
          const SizedBox(width: 7),
          Expanded(
            flex: 3,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  entry.displayName,
                  style: rewardsType(
                    12,
                    color: nameColor,
                    weight: FontWeight.w700,
                  ),
                ),
                if (subtitle != null)
                  Text(
                    subtitle,
                    style: rewardsType(
                      10,
                      color: highlight ? const Color(0xFF6B626D) : _softWhite,
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(width: 5),
          Expanded(
            flex: highlight ? 3 : 2,
            child: Wrap(
              alignment: WrapAlignment.end,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 6,
              runSpacing: 3,
              children: [
                if (highlight)
                  DecoratedBox(
                    decoration: BoxDecoration(
                      color: rewardsMaroon,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 6,
                        vertical: 3,
                      ),
                      child: Text(
                        'YOU',
                        style: rewardsType(
                          9,
                          color: Colors.white,
                          weight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                Text(
                  _score(context, entry.score, scoreUnit),
                  textAlign: TextAlign.end,
                  style: rewardsType(
                    11,
                    color: nameColor,
                    weight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

String _score(BuildContext context, int score, String unit) =>
    '${MaterialLocalizations.of(context).formatDecimal(score)} $unit';

class LeaderboardAvatar extends StatelessWidget {
  const LeaderboardAvatar({
    super.key,
    required this.entry,
    required this.size,
    required this.ink,
    required this.fill,
    required this.border,
    this.framed = false,
  });

  final LeaderboardEntry entry;
  final double size;
  final Color ink;
  final Color fill;
  final Color border;
  final bool framed;

  @override
  Widget build(BuildContext context) {
    final initials = entry.displayName
        .trim()
        .split(RegExp(r'[\s_]+'))
        .where((word) => word.isNotEmpty)
        .take(2)
        .map((word) => word.characters.first.toUpperCase())
        .join();
    final fallback = Center(
      child: Text(
        initials.isEmpty ? '?' : initials,
        textScaler: TextScaler.noScaling,
        style: rewardsType(size * .26, color: ink, weight: FontWeight.w700),
      ),
    );
    final url = entry.avatarUrl;
    final portrait = ClipOval(
      child: url == null || url.isEmpty
          ? fallback
          : Image.network(
              url,
              fit: BoxFit.cover,
              errorBuilder: (_, _, _) => fallback,
            ),
    );
    return ExcludeSemantics(
      child: Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: fill,
          border: Border.all(
            color: framed ? Colors.white : border,
            width: framed ? 2 : 1,
          ),
        ),
        child: framed
            ? Container(
                margin: const EdgeInsets.all(1),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(color: border, width: 2),
                ),
                child: portrait,
              )
            : portrait,
      ),
    );
  }
}
