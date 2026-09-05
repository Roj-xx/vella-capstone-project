import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../../core/utils/responsive.dart';

// 🩸 Parehong red gradient na ginamit sa dashboard header
// (_dashboardHeaderGradient sa dashboard_screen.dart) — dito na rin
// gagamitin para consistent ang red tone ng buong app.
const LinearGradient _metricCardGradient = LinearGradient(
  begin: Alignment.topLeft,
  end: Alignment.bottomRight,
  colors: [
    Color(0xFF1E0000),
    Color(0xFF5A000C),
    Color(0xFFA8001A),
    Color(0xFFC80017),
    Color(0xFFD4102A),
  ],
  stops: [0.0, 0.30, 0.62, 0.85, 1.0],
);

/// Ang 3 metric cards sa itaas ng listahan ng donation drives
/// ("Active Drives", "You Joined", "You Completed").
///
/// Parehong disenyo/animation ito ng `RequestMetricCard` (Request screen) —
/// animated counting number, pulsing radar rings mula sa bottom-left
/// corner, at traveling dot sa centered divider line. Iba lang ang icon
/// asset folder (`donation_drives/` sa halip na `blood_request/`) at ang
/// mga label/subtitle.
///
/// `DonationMetricCard` ang reusable na single card. `DonationMetricsRow`
/// ang naglalagay ng tatlo sa isang Row — ito ang direktang tinatawag
/// ng screen (pareho pa rin ang public API nito, kaya hindi na kailangang
/// baguhin ang donation_screen.dart).
class DonationMetricsRow extends StatelessWidget {
  final int activeCount;
  final int joinedCount;
  final int completedCount;

  const DonationMetricsRow({
    super.key,
    required this.activeCount,
    required this.joinedCount,
    required this.completedCount,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        DonationMetricCard(
          iconAsset:
              'assets/images/metric_icon/donation_drives/active_drives.png',
          label: 'ACTIVE\nDRIVES',
          value: activeCount,
          subtitle: 'Available to Join',
        ),
        DonationMetricCard(
          iconAsset:
              'assets/images/metric_icon/donation_drives/joined_drives.png',
          label: 'YOU\nJOINED',
          value: joinedCount,
          subtitle: 'Active Participation',
        ),
        DonationMetricCard(
          iconAsset:
              'assets/images/metric_icon/donation_drives/completed_drives.png',
          label: 'YOU\nCOMPLETED',
          value: completedCount,
          subtitle: 'Attended Donation Drives',
        ),
      ],
    );
  }
}

class DonationMetricCard extends StatefulWidget {
  /// Path ng PNG icon, hal.
  /// 'assets/images/metric_icon/donation_drives/active_drives.png'
  final String iconAsset;

  /// Label sa tabi ng number, hal. 'UPCOMING\nDRIVES' — \n para sa dalawang
  /// linya, kagaya ng nasa reference design.
  final String label;
  final int value;
  final String subtitle;

  const DonationMetricCard({
    super.key,
    required this.iconAsset,
    required this.label,
    required this.value,
    required this.subtitle,
  });

  @override
  State<DonationMetricCard> createState() => _DonationMetricCardState();
}

class _DonationMetricCardState extends State<DonationMetricCard>
    with TickerProviderStateMixin {
  late final AnimationController _countController;
  late Animation<double> _countAnimation;
  late final AnimationController _ringsController;
  late final AnimationController _glowController;

  @override
  void initState() {
    super.initState();

    // Nagbibilang mula 0 papunta sa TUNAY na value (widget.value) tuwing
    // mag-lo-load ang screen.
    _countController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1300),
    );
    _countAnimation = Tween<double>(begin: 0, end: widget.value.toDouble())
        .animate(
          CurvedAnimation(parent: _countController, curve: Curves.easeOutCubic),
        );
    _countController.forward();

    // Sobrang bagal na "radar ping" mula sa corner ng card.
    _ringsController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 8000),
    )..repeat();

    // Mabagal na traveling dot sa divider line.
    _glowController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 4500),
    )..repeat();
  }

  @override
  void dispose() {
    _countController.dispose();
    _ringsController.dispose();
    _glowController.dispose();
    super.dispose();
  }

  @override
  void didUpdateWidget(covariant DonationMetricCard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.value != widget.value) {
      _countAnimation = Tween<double>(begin: 0, end: widget.value.toDouble())
          .animate(
            CurvedAnimation(
              parent: _countController,
              curve: Curves.easeOutCubic,
            ),
          );
      _countController.forward(from: 0);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: context.rs(4)),
        child: AspectRatio(
          // Halos parisukat na "box" — hindi patayo/makitid.
          aspectRatio: 0.95,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(context.rs(20)),
            child: Stack(
              children: [
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: _metricCardGradient,
                  ),
                  child: SizedBox.expand(),
                ),
                // Radar rings — nagsisimula sa bottom-left corner, sobrang
                // bagal ang takbo.
                Positioned.fill(
                  child: AnimatedBuilder(
                    animation: _ringsController,
                    builder: (context, _) => CustomPaint(
                      painter: _RadarRingsPainter(
                        progress: _ringsController.value,
                      ),
                    ),
                  ),
                ),
                // Content — lahat naka-center.
                Padding(
                  padding: EdgeInsets.fromLTRB(
                    context.rs(8),
                    context.rs(10),
                    context.rs(8),
                    context.rs(10),
                  ),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.center,
                    child: SizedBox(
                      width: context.rs(92),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.center,
                        children: [
                          Image.asset(
                            widget.iconAsset,
                            width: context.rs(30),
                            height: context.rs(30),
                            color: Colors.white,
                            errorBuilder: (_, _, _) => Icon(
                              Icons.volunteer_activism_outlined,
                              color: Colors.white,
                              size: context.rs(28),
                            ),
                          ),
                          SizedBox(height: context.rs(8)),
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Flexible(
                                child: AnimatedBuilder(
                                  animation: _countAnimation,
                                  builder: (context, _) => Text(
                                    '${_countAnimation.value.round()}',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontFamily: AppTextStyles.fontFamily,
                                      fontSize: context.rf(26),
                                      fontWeight: FontWeight.w800,
                                      color: Colors.white,
                                      height: 1,
                                    ),
                                  ),
                                ),
                              ),
                              SizedBox(width: context.rs(5)),
                              Padding(
                                padding: EdgeInsets.only(bottom: context.rs(2)),
                                child: Text(
                                  widget.label.toUpperCase(),
                                  maxLines: 2,
                                  textAlign: TextAlign.left,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontFamily: AppTextStyles.fontFamily,
                                    fontSize: context.rf(9),
                                    fontWeight: FontWeight.w800,
                                    color: Colors.white,
                                    height: 1.05,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          SizedBox(height: context.rs(8)),
                          _DonationGlowDivider(animation: _glowController),
                          SizedBox(height: context.rs(6)),
                          Text(
                            widget.subtitle,
                            maxLines: 1,
                            textAlign: TextAlign.center,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontFamily: AppTextStyles.fontFamily,
                              fontSize: context.rf(8),
                              fontWeight: FontWeight.w500,
                              color: Colors.white.withValues(alpha: 0.85),
                            ),
                          ),
                        ],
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

/// Sobrang bagal na "radar ping" mula sa bottom-left corner ng card — mga
/// bilog na paisa-isang lumalaki at unti-unting nawawala.
class _RadarRingsPainter extends CustomPainter {
  final double progress;

  const _RadarRingsPainter({required this.progress});

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(0, size.height);
    final maxRadius = size.longestSide * 0.9;
    const ringCount = 3;

    for (var i = 0; i < ringCount; i++) {
      final t = (progress + i / ringCount) % 1.0;
      final radius = t * maxRadius;
      final opacity = (1 - t).clamp(0.0, 1.0) * 0.28;
      final paint = Paint()
        ..color = Colors.white.withValues(alpha: opacity)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.2;
      canvas.drawCircle(center, radius, paint);
    }
  }

  @override
  bool shouldRepaint(covariant _RadarRingsPainter oldDelegate) =>
      oldDelegate.progress != progress;
}

/// Manipis na centered divider line na may maliit na red dot na tumatakbo
/// dito — walang glow/blur, dot lang.
class _DonationGlowDivider extends StatelessWidget {
  final Animation<double> animation;

  const _DonationGlowDivider({required this.animation});

  @override
  Widget build(BuildContext context) {
    return FractionallySizedBox(
      widthFactor: 0.85,
      child: SizedBox(
        height: 6,
        child: LayoutBuilder(
          builder: (context, constraints) {
            final width = constraints.maxWidth;
            return Stack(
              clipBehavior: Clip.none,
              alignment: Alignment.centerLeft,
              children: [
                Container(
                  height: 1,
                  width: width,
                  color: Colors.white.withValues(alpha: 0.5),
                ),
                AnimatedBuilder(
                  animation: animation,
                  builder: (context, child) {
                    final dx = animation.value * (width - 6);
                    return Positioned(left: dx, child: child!);
                  },
                  child: Container(
                    width: 6,
                    height: 6,
                    decoration: const BoxDecoration(
                      color: Color(0xFFFF1A3C),
                      shape: BoxShape.circle,
                    ),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}