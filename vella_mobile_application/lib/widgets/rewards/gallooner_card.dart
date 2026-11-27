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

class GalloonerDonationProgress extends StatefulWidget {
  const GalloonerDonationProgress({
    super.key,
    required this.verified,
    required this.required,
    this.height = RewardsTokens.galloonerProgressHeight,
    this.spacing = RewardsTokens.galloonerProgressSpacing,
    this.entrance = kAlwaysCompleteAnimation,
    this.animateEffects = false,
    this.active = false,
  });

  final int verified;
  final int required;
  final double height;
  final double spacing;
  final Animation<double> entrance;
  final bool animateEffects;
  final bool active;

  @override
  State<GalloonerDonationProgress> createState() =>
      _GalloonerDonationProgressState();
}

class _GalloonerDonationProgressState extends State<GalloonerDonationProgress>
    with TickerProviderStateMixin {
  AnimationController? _entryController;
  AnimationController? _changeController;
  AnimationController? _pulseController;
  int? _changedIndex;
  bool _changeFilling = true;
  bool _hasStartedEntry = false;

  int get _completed => widget.verified.clamp(0, widget.required);

  void _ensureControllers() {
    _entryController ??= AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1250),
    );
    _changeController ??= AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 380),
    );
    _pulseController ??= AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1800),
    );
  }

  void _syncAnimations() {
    if (!widget.animateEffects) return;
    _ensureControllers();
    final canAnimate =
        widget.active && !MediaQuery.disableAnimationsOf(context);
    if (canAnimate) {
      if (!_hasStartedEntry) {
        _hasStartedEntry = true;
        _entryController!.forward();
      }
      if (_completed < widget.required && !_pulseController!.isAnimating) {
        _pulseController!.repeat(reverse: true);
      } else if (_completed >= widget.required &&
          _pulseController!.isAnimating) {
        _pulseController!.stop(canceled: false);
      }
    } else {
      if (_entryController!.isAnimating) {
        _entryController!
          ..stop(canceled: false)
          ..value = 1;
      }
      if (_pulseController!.isAnimating) {
        _pulseController!.stop(canceled: false);
      }
      if (_changeController!.isAnimating) {
        _changeController!
          ..stop(canceled: false)
          ..value = 1;
      }
    }
  }

  @override
  void initState() {
    super.initState();
    if (widget.animateEffects) _ensureControllers();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _syncAnimations();
  }

  @override
  void didUpdateWidget(covariant GalloonerDonationProgress oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.animateEffects) {
      _ensureControllers();
      final oldCompleted = oldWidget.verified.clamp(0, widget.required);
      if (oldCompleted != _completed &&
          widget.active &&
          (_entryController?.isCompleted ?? true)) {
        _changedIndex = math.min(oldCompleted, _completed);
        _changeFilling = _completed > oldCompleted;
        _changeController!
          ..reset()
          ..forward().whenComplete(() {
            if (mounted) setState(() => _changedIndex = null);
          });
      }
      _syncAnimations();
    } else {
      _entryController?.stop(canceled: false);
      _changeController?.stop(canceled: false);
      _pulseController?.stop(canceled: false);
    }
  }

  @override
  void dispose() {
    _entryController?.dispose();
    _changeController?.dispose();
    _pulseController?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (widget.required <= 0) return const SizedBox.shrink();
    final completed = _completed;

    if (widget.animateEffects) {
      final reducedMotion = MediaQuery.disableAnimationsOf(context);
      final entry = _entryController;
      final change = _changeController;
      final pulse = _pulseController;
      return RepaintBoundary(
        child: LayoutBuilder(
          builder: (context, constraints) {
            final gap = math.min(
              widget.spacing,
              constraints.maxWidth / widget.required * .25,
            );
            final radius = BorderRadius.circular(widget.height / 2);
            return AnimatedBuilder(
              animation: Listenable.merge([?entry, ?change, ?pulse]),
              builder: (context, _) => Row(
                children: [
                  for (var step = 0; step < widget.required; step++) ...[
                    if (step > 0) SizedBox(width: gap),
                    Expanded(
                      child: _buildAnimatedSegment(
                        step: step,
                        completed: completed,
                        radius: radius,
                        entry: entry,
                        change: change,
                        pulse: pulse,
                        reducedMotion: reducedMotion,
                      ),
                    ),
                  ],
                ],
              ),
            );
          },
        ),
      );
    }

    return LayoutBuilder(
      builder: (context, constraints) {
        final gap = math.min(
          widget.spacing,
          constraints.maxWidth / widget.required * .25,
        );
        final radius = BorderRadius.circular(widget.height / 2);
        return AnimatedBuilder(
          animation: widget.entrance,
          builder: (context, _) {
            final revealed = widget.entrance.value * completed;
            final filled = revealed.floor();
            return Row(
              children: [
                for (var step = 0; step < widget.required; step++) ...[
                  if (step > 0) SizedBox(width: gap),
                  Expanded(
                    child: Container(
                      height: widget.height,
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

  Widget _buildAnimatedSegment({
    required int step,
    required int completed,
    required BorderRadius radius,
    required AnimationController? entry,
    required AnimationController? change,
    required AnimationController? pulse,
    required bool reducedMotion,
  }) {
    final baseProgress = step < completed ? 1.0 : 0.0;
    var progress = baseProgress;
    final count = widget.required;
    if (!reducedMotion &&
        entry != null &&
        entry.value < 1 &&
        step < completed) {
      final stagger = math.min(.34, .85 / count);
      final start = step * stagger;
      final end = math.min(1.0, start + .42);
      progress = Curves.easeOutBack.transform(
        ((entry.value - start) / (end - start)).clamp(0.0, 1.0),
      );
    }
    if (!reducedMotion && _changedIndex == step && change != null) {
      final phase = Curves.easeOutBack.transform(change.value.clamp(0.0, 1.0));
      progress = _changeFilling ? phase : 1 - phase;
    }

    final isCurrent = step == completed && completed < widget.required;
    final pulseValue =
        !reducedMotion && widget.active && isCurrent && pulse != null
        ? .5 + .5 * math.sin(pulse.value * math.pi * 2)
        : 0.0;
    final hasFill = progress > .01;
    final decoration = BoxDecoration(
      borderRadius: radius,
      color: RewardsTokens.galloonerTrack,
      boxShadow: isCurrent && pulseValue > 0
          ? [
              BoxShadow(
                color: RewardsTokens.gold.withValues(alpha: .12 * pulseValue),
                blurRadius: 5,
              ),
            ]
          : null,
    );
    return Transform.scale(
      scale: hasFill && !reducedMotion
          ? .94 + .06 * Curves.easeOutBack.transform(progress)
          : 1,
      child: ClipRRect(
        borderRadius: radius,
        child: SizedBox(
          height: widget.height,
          child: Stack(
            fit: StackFit.expand,
            children: [
              DecoratedBox(decoration: decoration),
              if (hasFill)
                Align(
                  alignment: AlignmentDirectional.centerStart,
                  child: FractionallySizedBox(
                    widthFactor: progress.clamp(0.0, 1.0),
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: RewardsTokens.galloonerProgressGradient,
                        borderRadius: radius,
                      ),
                    ),
                  ),
                ),
              if (isCurrent)
                DecoratedBox(
                  decoration: BoxDecoration(
                    borderRadius: radius,
                    border: Border.all(
                      color: RewardsTokens.gold.withValues(
                        alpha: .68 + .32 * pulseValue,
                      ),
                      width: 1 + .25 * pulseValue,
                    ),
                  ),
                ),
              if (hasFill && !reducedMotion && progress < 1)
                Align(
                  alignment: AlignmentDirectional.centerStart,
                  child: FractionallySizedBox(
                    widthFactor: progress.clamp(0.0, 1.0),
                    child: ClipRRect(
                      borderRadius: radius,
                      child: Align(
                        alignment: Alignment.centerRight,
                        child: Container(
                          width: 8,
                          decoration: const BoxDecoration(
                            gradient: LinearGradient(
                              colors: [
                                Colors.transparent,
                                RewardsTokens.white,
                                Colors.transparent,
                              ],
                            ),
                          ),
                        ),
                      ),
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
