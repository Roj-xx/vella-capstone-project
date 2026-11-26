import 'package:flutter/material.dart';

import '../../core/models/gallooner_recognition.dart';
import '../../core/models/rewards_models.dart';
import '../rewards/segmented_seal_ring.dart';
import '../rewards/viewport_entrance.dart';
import 'gallooner_tokens.dart';

class GalloonerTimelineCard extends StatelessWidget {
  const GalloonerTimelineCard({
    super.key,
    required this.recognition,
    this.animateChecks = true,
  });

  final GalloonerRecognition recognition;
  final bool animateChecks;

  Widget _buildRows(Animation<double>? entrance) {
    const thresholds = AchievementProgress.bloodDonationThresholds;
    final donations = recognition.donations;
    final verifiedCount = recognition.verifiedCount;
    final rows = <Widget>[];
    var verifiedIndex = 0;
    for (var index = 0; index < donations.length;) {
      final donation = donations[index];
      final tierIndex = thresholds.indexOf(donation.ordinal);
      final locked = donation.status == DonationJourneyStatus.locked;
      var end = index;
      if (locked && tierIndex < 0) {
        while (end + 1 < donations.length &&
            donations[end + 1].status == DonationJourneyStatus.locked &&
            !thresholds.contains(donations[end + 1].ordinal)) {
          end++;
        }
      }
      final notice = tierIndex < 0
          ? null
          : _TierNotice(
              tier: AchievementTier.values[tierIndex],
              threshold: thresholds[tierIndex],
              earned: verifiedCount >= thresholds[tierIndex],
            );
      final noticeBefore = locked && end < donations.length - 1;
      if (noticeBefore && notice != null) rows.add(notice);

      Animation<double>? checkEntrance;
      if (entrance != null &&
          donation.status == DonationJourneyStatus.verified) {
        checkEntrance = entrance.drive(
          CurveTween(
            curve: Interval(
              verifiedIndex / verifiedCount,
              (verifiedIndex + 1) / verifiedCount,
              curve: Curves.easeOutCubic,
            ),
          ),
        );
        verifiedIndex++;
      }
      rows.add(
        GalloonerTimelineRow(
          key: ValueKey(donation.ordinal),
          donation: donation,
          lastOrdinalLabel: end > index ? donations[end].ordinalLabel : null,
          previousStatus: index > 0 ? donations[index - 1].status : null,
          nextStatus: donations.elementAtOrNull(end + 1)?.status,
          checkEntrance: checkEntrance,
        ),
      );
      if (!noticeBefore && notice != null) rows.add(notice);
      index = end + 1;
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: rows,
    );
  }

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    final verified = recognition.verifiedCount;
    const required = GalloonerRecognition.requiredDonations;
    return DecoratedBox(
      decoration: palette.card(),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Expanded(
                  child: Semantics(
                    header: true,
                    child: Text(
                      'Donation journey',
                      style: palette.sectionTitle,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Semantics(
                  label: '$verified of $required verified donations',
                  excludeSemantics: true,
                  child: SizedBox.square(
                    dimension: 36,
                    child: CustomPaint(
                      painter: SegmentedRingPainter(
                        verified: verified,
                        required: required,
                        stroke: 2.5,
                        fillColor: palette.success,
                        trackColor: palette.line,
                        nextColor: palette.line,
                      ),
                      child: Center(
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Padding(
                            padding: const EdgeInsets.all(5),
                            child: Text(
                              '$verified/$required',
                              style: palette.caption.copyWith(
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            if (animateChecks && verified > 0)
              ViewportEntrance(
                duration: Duration(milliseconds: verified * 190),
                startWhenPartiallyVisible: true,
                builder: (context, entrance) => _buildRows(entrance),
              )
            else
              _buildRows(null),
            const SizedBox(height: 6),
            DecoratedBox(
              decoration: BoxDecoration(
                color: palette.bg,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(
                      Icons.info_outline_rounded,
                      size: 16,
                      color: palette.inkSecondary,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Only donations verified by the MBD Team count.',
                        style: palette.caption,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class GalloonerTimelineRow extends StatelessWidget {
  const GalloonerTimelineRow({
    super.key,
    required this.donation,
    this.lastOrdinalLabel,
    this.previousStatus,
    this.nextStatus,
    this.checkEntrance,
  });

  final DonationJourneyEntry donation;
  final String? lastOrdinalLabel;
  final DonationJourneyStatus? previousStatus;
  final DonationJourneyStatus? nextStatus;
  final Animation<double>? checkEntrance;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    final status = donation.status;
    final locked = status == DonationJourneyStatus.locked;
    final pending = status == DonationJourneyStatus.pending;
    final date = donation.date;
    final dateLabel = date == null
        ? null
        : MaterialLocalizations.of(context).formatShortMonthDay(date);
    final end = lastOrdinalLabel;
    final title = end == null
        ? '${donation.ordinalLabel} Donation'
        : '${donation.ordinalLabel} and $end Donations';
    final radius = BorderRadius.circular(locked ? 12 : 16);
    final decoration = BoxDecoration(
      color: locked
          ? palette.surface
          : pending
          ? palette.pendingSoft
          : const Color(0xFFF2F9F4),
      borderRadius: radius,
      border: locked
          ? null
          : Border.all(
              color: pending
                  ? const Color(0xFFC8D8FF)
                  : const Color(0xFFD4EBDC),
            ),
      boxShadow: pending
          ? const [
              BoxShadow(
                color: Color(0x33244FC8),
                blurRadius: 12,
                offset: Offset(0, 5),
              ),
            ]
          : null,
    );
    return Semantics(
      container: true,
      child: Stack(
        children: [
          PositionedDirectional(
            start: 0,
            top: 0,
            bottom: 0,
            width: GalloonerTokens.nodeSize,
            child: CustomPaint(
              painter: _TimelineRail(
                before: _Connection.between(
                  status,
                  previousStatus,
                ).style(palette),
                after: _Connection.between(status, nextStatus).style(palette),
              ),
            ),
          ),
          PositionedDirectional(
            start: 0,
            top: GalloonerTokens.nodeTop,
            child: _StatusMark(status: status, checkEntrance: checkEntrance),
          ),
          Padding(
            padding: const EdgeInsetsDirectional.only(
              start: GalloonerTokens.journeyInset,
              bottom: 12,
            ),
            child: DecoratedBox(
              decoration: decoration,
              child: CustomPaint(
                foregroundPainter: locked
                    ? _LockedOutline(palette.line, radius)
                    : null,
                child: Padding(
                  padding: EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: locked ? 10 : 16,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Wrap(
                        alignment: WrapAlignment.spaceBetween,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        spacing: 8,
                        runSpacing: 4,
                        children: [
                          Text(
                            title,
                            style: palette.donationTitle.copyWith(
                              color: locked
                                  ? palette.inkSecondary
                                  : palette.ink,
                              fontWeight: locked
                                  ? FontWeight.w500
                                  : FontWeight.w700,
                            ),
                          ),
                          if (locked)
                            Text('Locked', style: palette.caption)
                          else if (!pending)
                            Semantics(
                              label: dateLabel == null
                                  ? 'Verified'
                                  : 'Verified on $dateLabel',
                              excludeSemantics: true,
                              child: _JourneyPill(
                                dateLabel ?? 'Verified',
                                ink: palette.brand,
                                fill: palette.surface,
                                icon: Icons.check,
                              ),
                            )
                          else if (dateLabel != null)
                            Text(dateLabel, style: palette.caption),
                        ],
                      ),
                      if (donation.venue case final venue? when !locked) ...[
                        const SizedBox(height: 8),
                        Text(
                          venue,
                          style: palette.venue.copyWith(
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ],
                      if (donation.location case final location?
                          when !locked) ...[
                        const SizedBox(height: 3),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Icon(
                              Icons.location_on_outlined,
                              size: 14,
                              color: palette.inkSecondary,
                            ),
                            const SizedBox(width: 4),
                            Expanded(
                              child: Text(location, style: palette.caption),
                            ),
                          ],
                        ),
                      ],
                      if (pending) ...[
                        const SizedBox(height: 12),
                        _JourneyPill(
                          'Awaiting verification',
                          ink: palette.pending,
                          fill: const Color(0xFFE3ECFF),
                          icon: Icons.schedule,
                          centered: true,
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _TierNotice extends StatelessWidget {
  const _TierNotice({
    required this.tier,
    required this.threshold,
    required this.earned,
  });

  final AchievementTier tier;
  final int threshold;
  final bool earned;

  @override
  Widget build(BuildContext context) {
    final (ink, fill) = switch (tier) {
      AchievementTier.bronze => (
        const Color(0xFF884425),
        const Color(0xFFFAECE3),
      ),
      AchievementTier.silver => (
        const Color(0xFF52616C),
        const Color(0xFFEEF2F4),
      ),
      AchievementTier.gold => (
        const Color(0xFF816524),
        const Color(0xFFF8F1DD),
      ),
    };
    final label = earned
        ? '${tier.label} tier unlocked'
        : tier == AchievementTier.gold
        ? 'Gold · Gallooner at $threshold donations'
        : '${tier.label} unlocks at $threshold donations';
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        children: [
          SizedBox(
            width: GalloonerTokens.nodeSize,
            child: Center(
              child: DecoratedBox(
                decoration: BoxDecoration(color: fill, shape: BoxShape.circle),
                child: SizedBox.square(
                  dimension: 24,
                  child: Icon(
                    earned
                        ? Icons.emoji_events_outlined
                        : Icons.lock_outline_rounded,
                    color: ink,
                    size: 13,
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: GalloonerTokens.columnGap),
          Flexible(
            child: _JourneyPill(label, ink: ink, fill: fill),
          ),
        ],
      ),
    );
  }
}

class _JourneyPill extends StatelessWidget {
  const _JourneyPill(
    this.label, {
    required this.ink,
    required this.fill,
    this.icon,
    this.centered = false,
  });

  final String label;
  final Color ink;
  final Color fill;
  final IconData? icon;
  final bool centered;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    return DecoratedBox(
      decoration: ShapeDecoration(color: fill, shape: const StadiumBorder()),
      child: Padding(
        padding: EdgeInsets.symmetric(
          horizontal: 9,
          vertical: centered ? 7 : 4,
        ),
        child: Row(
          mainAxisSize: centered ? MainAxisSize.max : MainAxisSize.min,
          mainAxisAlignment: centered
              ? MainAxisAlignment.center
              : MainAxisAlignment.start,
          children: [
            if (icon case final symbol?) ...[
              Icon(symbol, color: ink, size: 12),
              const SizedBox(width: 4),
            ],
            Flexible(
              child: Text(
                label,
                textAlign: centered ? TextAlign.center : TextAlign.start,
                style: palette.chipLabel(ink),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LockedOutline extends CustomPainter {
  const _LockedOutline(this.color, this.radius);

  final Color color;
  final BorderRadius radius;

  @override
  void paint(Canvas canvas, Size size) {
    final outline = Path()
      ..addRRect(radius.toRRect((Offset.zero & size).deflate(.5)));
    final paint = Paint()
      ..color = color
      ..strokeWidth = 1
      ..style = PaintingStyle.stroke;
    for (final metric in outline.computeMetrics()) {
      for (var start = 0.0; start < metric.length; start += 3) {
        canvas.drawPath(
          metric.extractPath(start, (start + 1.5).clamp(0.0, metric.length)),
          paint,
        );
      }
    }
  }

  @override
  bool shouldRepaint(_LockedOutline oldDelegate) =>
      oldDelegate.color != color || oldDelegate.radius != radius;
}

class _StatusMark extends StatelessWidget {
  const _StatusMark({required this.status, this.checkEntrance});

  final DonationJourneyStatus status;
  final Animation<double>? checkEntrance;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    final (foreground, icon, decoration) = switch (status) {
      DonationJourneyStatus.verified => (
        Colors.white,
        Icons.check_rounded,
        BoxDecoration(
          shape: BoxShape.circle,
          gradient: const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFFCC334D), Color(0xFFA4102E)],
          ),
          border: Border.all(color: const Color(0x4DFFFFFF)),
          boxShadow: const [
            BoxShadow(
              color: Color(0x26A83849),
              blurRadius: 4,
              offset: Offset(0, 1.5),
            ),
          ],
        ),
      ),
      DonationJourneyStatus.pending => (
        palette.pending,
        Icons.schedule_rounded,
        BoxDecoration(
          color: palette.surface,
          shape: BoxShape.circle,
          border: Border.all(color: palette.pending, width: 1.5),
        ),
      ),
      DonationJourneyStatus.locked => (
        palette.inkTertiary,
        Icons.lock_outline_rounded,
        BoxDecoration(color: palette.chip, shape: BoxShape.circle),
      ),
    };
    final mark = Icon(icon, color: foreground, size: 13);
    final entrance = checkEntrance;
    return SizedBox.square(
      dimension: GalloonerTokens.nodeSize,
      child: Center(
        child: SizedBox.square(
          dimension: status == DonationJourneyStatus.pending ? 30 : 23,
          child: DecoratedBox(
            decoration: decoration,
            child: entrance == null
                ? mark
                : FadeTransition(
                    opacity: entrance,
                    child: ScaleTransition(
                      scale: entrance.drive(Tween(begin: .7, end: 1.0)),
                      child: mark,
                    ),
                  ),
          ),
        ),
      ),
    );
  }
}

enum _Connection {
  none,
  verified,
  pending,
  future;

  _RailStyle? style(GalloonerTokens palette) => switch (this) {
    none => null,
    verified => (color: palette.brand.withValues(alpha: .28), dotted: false),
    pending => (color: palette.pending.withValues(alpha: .32), dotted: false),
    future => (color: palette.line, dotted: true),
  };

  static _Connection between(
    DonationJourneyStatus current,
    DonationJourneyStatus? other,
  ) {
    if (other == null) return none;
    if (current == DonationJourneyStatus.locked ||
        other == DonationJourneyStatus.locked) {
      return future;
    }
    if (current == DonationJourneyStatus.pending ||
        other == DonationJourneyStatus.pending) {
      return pending;
    }
    return verified;
  }
}

typedef _RailStyle = ({Color color, bool dotted});

class _TimelineRail extends CustomPainter {
  const _TimelineRail({required this.before, required this.after});

  final _RailStyle? before;
  final _RailStyle? after;

  @override
  void paint(Canvas canvas, Size size) {
    final x = size.width / 2;
    final anchor = GalloonerTokens.nodeTop + GalloonerTokens.nodeSize / 2;
    final paint = Paint()..strokeWidth = 1.5;

    void draw(_RailStyle? style, double start, double end) {
      if (style == null) return;
      paint.color = style.color;
      if (style.dotted) {
        for (var y = start; y < end; y += 4) {
          canvas.drawLine(
            Offset(x, y),
            Offset(x, (y + 2).clamp(y, end)),
            paint,
          );
        }
      } else {
        canvas.drawLine(Offset(x, start), Offset(x, end), paint);
      }
    }

    draw(before, 0, anchor);
    draw(after, anchor, size.height);
  }

  @override
  bool shouldRepaint(_TimelineRail oldDelegate) =>
      before != oldDelegate.before || after != oldDelegate.after;
}
