import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import 'learn_completion_celebration.dart' show LearnConfettiPainter;
import 'learn_shared.dart';

class LearnDonationPathway extends StatefulWidget {
  const LearnDonationPathway({
    super.key,
    required this.onComplete,
    this.scrollController,
    this.completed = false,
  });
  final VoidCallback onComplete;
  final ScrollController? scrollController;
  final bool completed;

  @override
  State<LearnDonationPathway> createState() => _LearnDonationPathwayState();
}

class _LearnDonationPathwayState extends State<LearnDonationPathway> {
  int _step = 0;

  static const _steps = <_JourneyStep>[
    _JourneyStep(
      'Donation',
      'A trained collection team welcomes the donor and collects the selected donation type.',
      Icons.volunteer_activism_rounded,
    ),
    _JourneyStep(
      'Testing',
      'Samples are tested and reviewed under the blood service’s safety procedures.',
      Icons.biotech_rounded,
    ),
    _JourneyStep(
      'Processing',
      'Depending on the collection, blood may be separated into components for different patient needs.',
      Icons.science_rounded,
    ),
    _JourneyStep(
      'Storage & supply',
      'Suitable components are stored and managed by the blood service until requested by a hospital.',
      Icons.inventory_2_rounded,
    ),
    _JourneyStep(
      'Matching & care',
      'The hospital checks compatibility and the clinical team decides which component is appropriate for the patient.',
      Icons.health_and_safety_rounded,
    ),
  ];

  @override
  Widget build(BuildContext context) => LearnCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const LearnSectionTitle(
          icon: Icons.route_rounded,
          title: 'Where Does a Donation Go?',
          subtitle: 'Follow a donation through the blood supply',
        ),
        const SizedBox(height: 15),
        Row(
          children: List.generate(_steps.length, (index) {
            final active = index <= _step;
            return Expanded(
              child: Row(
                children: [
                  AnimatedContainer(
                    duration: const Duration(milliseconds: 240),
                    width: 27,
                    height: 27,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: active
                          ? AppColors.accent_color
                          : AppColors.alertBackground,
                    ),
                    child: Center(
                      child: Text(
                        '${index + 1}',
                        style: AppTextStyles.bodyMedium.copyWith(
                          color: active
                              ? Colors.white
                              : AppColors.textSecondary,
                          fontSize: 10,
                        ),
                      ),
                    ),
                  ),
                  if (index != _steps.length - 1)
                    Expanded(
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 240),
                        height: 2,
                        color: index < _step
                            ? AppColors.accent_color
                            : AppColors.divider,
                      ),
                    ),
                ],
              ),
            );
          }),
        ),
        const SizedBox(height: 13),
        AnimatedSwitcher(
          duration: const Duration(milliseconds: 260),
          transitionBuilder: (child, animation) => FadeTransition(
            opacity: animation,
            child: SlideTransition(
              position: Tween<Offset>(
                begin: const Offset(.03, 0),
                end: Offset.zero,
              ).animate(animation),
              child: child,
            ),
          ),
          child: Container(
            key: ValueKey(_step),
            width: double.infinity,
            padding: const EdgeInsets.all(15),
            decoration: BoxDecoration(
              color: const Color(0xFFFAF8F7),
              borderRadius: BorderRadius.circular(17),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(_steps[_step].icon, color: AppColors.accent_color),
                const SizedBox(width: 11),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _steps[_step].title,
                        style: AppTextStyles.headingSmall,
                      ),
                      const SizedBox(height: 5),
                      Text(
                        _steps[_step].detail,
                        style: AppTextStyles.body.copyWith(
                          fontSize: 12,
                          height: 1.45,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 13),
        Row(
          children: [
            Expanded(
              child: OutlinedButton.icon(
                onPressed: _step == 0 ? null : () => setState(() => _step--),
                icon: const Icon(Icons.arrow_back_rounded, size: 16),
                label: const Text('Back'),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: _step == _steps.length - 1 || widget.completed
                  ? LearnCompletionButton(
                      label: 'Complete',
                      scrollController: widget.scrollController,
                      completed: widget.completed,
                      onTap: widget.onComplete,
                    )
                  : LearnGradientButton(
                      label: 'Next step',
                      icon: Icons.arrow_forward_rounded,
                      onTap: () => setState(() => _step++),
                    ),
            ),
          ],
        ),
      ],
    ),
  );
}

class _JourneyStep {
  const _JourneyStep(this.title, this.detail, this.icon);
  final String title, detail;
  final IconData icon;
}

class LearnDonationPreparation extends StatefulWidget {
  const LearnDonationPreparation({
    super.key,
    required this.onReviewed,
    required this.scrollController,
  });

  final VoidCallback onReviewed;
  final ScrollController scrollController;

  @override
  State<LearnDonationPreparation> createState() =>
      _LearnDonationPreparationState();
}

class _LearnDonationPreparationState extends State<LearnDonationPreparation>
    with SingleTickerProviderStateMixin {
  static const _before = [
    'Review the instructions from your donation center.',
    'Bring the identification and information the center requests.',
    'Tell the screening team about your health, medicines and recent travel.',
  ];
  static const _after = [
    'Take a short rest and follow the staff’s aftercare guidance.',
    'Have refreshments and fluids as advised by the donation team.',
    'Ask staff what to do if you feel unwell or have a concern later.',
  ];
  static const _stepMs = 720;
  static const _pauseMs = 280;
  static const _afterStartMs = _stepMs * 3 + _pauseMs;
  static const _totalMs = _afterStartMs + _stepMs * 3;

  late final AnimationController _reveal = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: _totalMs),
  )..addStatusListener(_onStatus);
  bool _lastReminderVisible = false;
  bool _reviewed = false;

  void _start() {
    if (MediaQuery.disableAnimationsOf(context)) {
      _reveal.value = 1;
    } else {
      _reveal.forward();
    }
  }

  void _onStatus(AnimationStatus status) {
    if (status == AnimationStatus.completed) _reportReview();
  }

  void _reportReview() {
    if (_reviewed || !_lastReminderVisible || !_reveal.isCompleted) return;
    _reviewed = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) widget.onReviewed();
    });
  }

  Widget _group(
    String heading,
    List<String> reminders, {
    int startMs = 0,
    bool isAfter = false,
  }) {
    final title = Text(
      heading,
      style: AppTextStyles.headingSmall.copyWith(
        fontSize: 14,
        color: AppColors.accent_color,
      ),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (isAfter)
          FadeTransition(
            opacity: _reveal.drive(
              CurveTween(
                curve: const Interval(
                  (_afterStartMs - _pauseMs) / _totalMs,
                  _afterStartMs / _totalMs,
                  curve: Curves.easeOut,
                ),
              ),
            ),
            alwaysIncludeSemantics: true,
            child: title,
          )
        else
          title,
        const SizedBox(height: 10),
        for (final (index, text) in reminders.indexed)
          _ReminderStep(
            reveal: _reveal.drive(
              CurveTween(
                curve: Interval(
                  (startMs + index * _stepMs) / _totalMs,
                  (startMs + (index + 1) * _stepMs) / _totalMs,
                ),
              ),
            ),
            connectsToNext: index < reminders.length - 1,
            text: text,
          ),
      ],
    );
  }

  @override
  void dispose() {
    _reveal.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => LearnCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const LearnSectionTitle(
          icon: Icons.event_note_rounded,
          title: 'Before & After You Donate',
        ),
        const SizedBox(height: 14),
        LearnAutoReadOnVisible(
          scrollController: widget.scrollController,
          onVisible: _start,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _group('Before your visit', _before),
              const SizedBox(height: 16),
              _group(
                'After donation',
                _after,
                startMs: _afterStartMs,
                isAfter: true,
              ),
              LearnAutoReadOnVisible(
                scrollController: widget.scrollController,
                onVisible: () {
                  _lastReminderVisible = true;
                  _reportReview();
                },
                child: const SizedBox(height: 1),
              ),
            ],
          ),
        ),
        const SizedBox(height: 9),
        Text(
          'Follow your donation center’s instructions. Guidance can vary by center and donation type.',
          style: AppTextStyles.muted.copyWith(fontSize: 11, height: 1.4),
        ),
      ],
    ),
  );
}

class _ReminderStep extends StatelessWidget {
  const _ReminderStep({
    required this.reveal,
    required this.connectsToNext,
    required this.text,
  });

  final Animation<double> reveal;
  static const _markerSize = 20.0;
  static const _markerLeft = (38.0 - _markerSize) / 2;
  final bool connectsToNext;
  final String text;

  static double _phase(double progress, double from, double to) => Curves
      .easeInOutCubic
      .transform(((progress - from) / (to - from)).clamp(0.0, 1.0));

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: reveal,
    child: Padding(
      padding: EdgeInsets.only(
        left: 49,
        top: 1,
        bottom: connectsToNext ? 14 : 3,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            text,
            style: AppTextStyles.body.copyWith(fontSize: 12, height: 1.45),
          ),
        ],
      ),
    ),
    builder: (context, child) {
      final progress = reveal.value;
      return Stack(
        clipBehavior: Clip.none,
        children: [
          if (connectsToNext)
            Positioned(
              left: _markerLeft + _markerSize / 2 - 1,
              top: _markerSize / 2,
              bottom: -_markerSize / 2,
              width: 2,
              child: Align(
                alignment: Alignment.topCenter,
                child: FractionallySizedBox(
                  heightFactor: _phase(progress, .58, 1),
                  widthFactor: 1,
                  child: const DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [Color(0xFFB3001B), Color(0xFFEFA3AE)],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          Positioned(
            left: _markerLeft,
            top: 0,
            child: Opacity(
              opacity: _phase(progress, 0, .22),
              child: CustomPaint(
                size: const Size.square(_markerSize),
                painter: _ReminderMarker(
                  outline: _phase(progress, 0, .55),
                  check: _phase(progress, .36, .72),
                ),
              ),
            ),
          ),
          Opacity(
            opacity: _phase(progress, .35, .82),
            alwaysIncludeSemantics: true,
            child: child,
          ),
        ],
      );
    },
  );
}

class _ReminderMarker extends CustomPainter {
  const _ReminderMarker({required this.outline, required this.check});

  final double outline, check;

  @override
  void paint(Canvas canvas, Size size) {
    final bounds = Offset.zero & size;
    final center = bounds.center;
    final radius = size.shortestSide / 2;
    canvas.drawCircle(
      center,
      radius - 3,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFFD00025), Color(0xFF750014)],
        ).createShader(bounds),
    );

    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius - 1),
      -math.pi / 2,
      2 * math.pi * outline,
      false,
      Paint()
        ..color = const Color(0xFFD42645)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.5
        ..strokeCap = StrokeCap.round,
    );

    final tick = Path()
      ..moveTo(center.dx - 4.5, center.dy)
      ..lineTo(center.dx - 1.2, center.dy + 3.3)
      ..lineTo(center.dx + 5, center.dy - 3.3);
    final segment = tick.computeMetrics().first;
    canvas.drawPath(
      segment.extractPath(0, segment.length * check),
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.8
        ..strokeJoin = StrokeJoin.round
        ..strokeCap = StrokeCap.round,
    );
  }

  @override
  bool shouldRepaint(covariant _ReminderMarker oldDelegate) =>
      outline != oldDelegate.outline || check != oldDelegate.check;
}

class LearnFirstTimeDonorGuide extends StatefulWidget {
  const LearnFirstTimeDonorGuide({
    super.key,
    required this.onComplete,
    this.scrollController,
    this.completed = false,
  });
  final VoidCallback onComplete;
  final ScrollController? scrollController;
  final bool completed;

  @override
  State<LearnFirstTimeDonorGuide> createState() =>
      _LearnFirstTimeDonorGuideState();
}

class _LearnFirstTimeDonorGuideState extends State<LearnFirstTimeDonorGuide> {
  int _step = 0;
  bool _celebrateCompletion = false;

  @override
  void didUpdateWidget(covariant LearnFirstTimeDonorGuide oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.completed != oldWidget.completed) {
      _celebrateCompletion = widget.completed;
    }
  }

  static const _steps = <_FirstVisitStep>[
    _FirstVisitStep(
      'Choose a donation center',
      'Find a licensed, convenient center and check its current appointment and donation options.',
      Icons.location_on_rounded,
    ),
    _FirstVisitStep(
      'Complete the screening',
      'Staff will ask about your health and review whether donating is appropriate that day. Answer honestly and privately.',
      Icons.fact_check_rounded,
    ),
    _FirstVisitStep(
      'Meet the collection team',
      'A trained staff member explains the collection and helps you get comfortable. Speak up if you have questions.',
      Icons.support_agent_rounded,
    ),
    _FirstVisitStep(
      'Take time to recover',
      'Follow the team’s recovery instructions before leaving. Let staff know if you feel unwell.',
      Icons.self_improvement_rounded,
    ),
  ];

  @override
  Widget build(BuildContext context) => LearnCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const LearnSectionTitle(
          icon: Icons.waving_hand_rounded,
          title: 'First-Time Donor Guide',
          subtitle: 'A calm walkthrough, one step at a time',
        ),
        const SizedBox(height: 13),
        Row(
          children: [
            Expanded(
              child: ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: LinearProgressIndicator(
                  minHeight: 7,
                  value: (_step + 1) / _steps.length,
                  color: AppColors.accent_color,
                  backgroundColor: AppColors.alertBackground,
                ),
              ),
            ),
            const SizedBox(width: 10),
            Text(
              '${_step + 1}/${_steps.length}',
              style: AppTextStyles.muted.copyWith(fontSize: 10),
            ),
          ],
        ),
        const SizedBox(height: 13),
        ClipRect(
          child: AnimatedSwitcher(
            duration: MediaQuery.disableAnimationsOf(context)
                ? Duration.zero
                : const Duration(milliseconds: 360),
            switchInCurve: Curves.easeOutCubic,
            switchOutCurve: Curves.easeInCubic,
            transitionBuilder: (child, animation) => AnimatedBuilder(
              animation: animation,
              child: child,
              builder: (context, child) {
                final direction = animation.status == AnimationStatus.reverse
                    ? 1.0
                    : -1.0;
                return FractionalTranslation(
                  translation: Offset(direction * (1 - animation.value), 0),
                  child: Opacity(opacity: animation.value, child: child),
                );
              },
            ),
            child: Container(
              key: ValueKey(_step),
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                gradient: AppColors.accentLinearGradient,
                borderRadius: BorderRadius.circular(18),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(_steps[_step].icon, color: Colors.white, size: 26),
                  const SizedBox(height: 10),
                  Text(
                    _steps[_step].title,
                    style: AppTextStyles.headingSmall.copyWith(
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 5),
                  Text(
                    _steps[_step].detail,
                    style: AppTextStyles.body.copyWith(
                      color: Colors.white.withValues(alpha: .9),
                      fontSize: 12,
                      height: 1.45,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 13),
        _step == _steps.length - 1 || widget.completed
            ? TweenAnimationBuilder<double>(
                tween: Tween(
                  begin: 0,
                  end:
                      _celebrateCompletion &&
                          !MediaQuery.disableAnimationsOf(context)
                      ? 1
                      : 0,
                ),
                duration: const Duration(milliseconds: 1050),
                builder: (context, progress, child) => Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Transform.scale(
                      scale:
                          1 +
                          .07 *
                              math.sin(
                                math.pi * (progress * 2).clamp(0.0, 1.0),
                              ),
                      child: child,
                    ),
                    if (progress > 0 && progress < 1)
                      Positioned(
                        top: -62,
                        left: 0,
                        right: 0,
                        height: 105,
                        child: IgnorePointer(
                          child: CustomPaint(
                            painter: LearnConfettiPainter(progress),
                          ),
                        ),
                      ),
                  ],
                ),
                child: LearnCompletionButton(
                  label: 'Finish walkthrough',
                  scrollController: widget.scrollController,
                  completed: widget.completed,
                  onTap: widget.onComplete,
                ),
              )
            : LearnGradientButton(
                label: 'Continue',
                icon: Icons.arrow_forward_rounded,
                onTap: () => setState(() => _step++),
              ),
      ],
    ),
  );
}

class _FirstVisitStep {
  const _FirstVisitStep(this.title, this.detail, this.icon);
  final String title, detail;
  final IconData icon;
}
