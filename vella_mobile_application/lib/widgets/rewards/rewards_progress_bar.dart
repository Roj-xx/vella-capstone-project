import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'rewards_tokens.dart';

class RewardsProgressBar extends StatefulWidget {
  const RewardsProgressBar({
    super.key,
    required this.progress,
    this.trackColor = RewardsTokens.track,
    this.height = 10,
    this.knobSize = 16,
    this.label = 'Progress',
    this.fillGradient = const LinearGradient(
      colors: [RewardsTokens.barHighlight, RewardsTokens.gold],
    ),
    this.knobColor = RewardsTokens.gold,
    this.knobBorderColor = RewardsTokens.white,
    this.showHighlight = true,
    this.sheenAnimation,
    this.glowColor = RewardsTokens.crimsonBright,
    this.semanticValue,
    this.animateEffects = false,
    this.active = false,
    this.fillComplete = false,
  });

  final double progress;
  final Color trackColor;
  final double height;
  final double knobSize;
  final String label;
  final Gradient fillGradient;
  final Color knobColor;
  final Color knobBorderColor;
  final bool showHighlight;
  final Animation<double>? sheenAnimation;
  final Color glowColor;
  final String? semanticValue;
  final bool animateEffects;
  final bool active;
  final bool fillComplete;

  @override
  State<RewardsProgressBar> createState() => _RewardsProgressBarState();
}

class _RewardsProgressBarState extends State<RewardsProgressBar>
    with TickerProviderStateMixin {
  static const _effectPeriod = Duration(milliseconds: 3600);
  AnimationController? _effectsController;

  void _ensureEffectsController() {
    _effectsController ??= AnimationController(
      vsync: this,
      duration: _effectPeriod,
    );
  }

  void _syncEffects() {
    if (!widget.animateEffects) return;
    _ensureEffectsController();
    final shouldRun =
        widget.active &&
        widget.fillComplete &&
        !MediaQuery.disableAnimationsOf(context);
    final controller = _effectsController!;
    if (shouldRun && !controller.isAnimating) {
      controller.repeat(period: _effectPeriod);
    } else if (!shouldRun && controller.isAnimating) {
      controller.stop(canceled: false);
    }
  }

  @override
  void initState() {
    super.initState();
    if (widget.animateEffects) _ensureEffectsController();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _syncEffects();
  }

  @override
  void didUpdateWidget(covariant RewardsProgressBar oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.animateEffects) {
      _ensureEffectsController();
      _syncEffects();
    } else if (_effectsController?.isAnimating ?? false) {
      _effectsController!.stop(canceled: false);
    }
  }

  @override
  void dispose() {
    _effectsController?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final value = widget.progress.clamp(0.0, 1.0);
    final reducedMotion = MediaQuery.disableAnimationsOf(context);
    final effectsRunning =
        widget.animateEffects &&
        widget.active &&
        widget.fillComplete &&
        !reducedMotion;
    final sheenAnimation = effectsRunning
        ? _effectsController
        : widget.sheenAnimation;
    return Semantics(
      label: widget.label,
      value: widget.semanticValue ?? '${(value * 100).round()}%',
      child: LayoutBuilder(
        builder: (context, constraints) {
          final width = constraints.maxWidth;
          final size = widget.knobSize.clamp(0.0, width);
          final fill = width * value;
          final center = fill.clamp(size / 2, width - size / 2);
          final radius = BorderRadius.circular(widget.height);
          final bar = SizedBox(
            height: size > widget.height ? size : widget.height,
            child: Stack(
              alignment: AlignmentDirectional.centerStart,
              children: [
                Container(
                  height: widget.height,
                  decoration: BoxDecoration(
                    color: widget.trackColor,
                    borderRadius: radius,
                  ),
                ),
                Container(
                  width: fill,
                  height: widget.height,
                  decoration: BoxDecoration(
                    borderRadius: radius,
                    gradient: widget.fillGradient,
                    boxShadow: sheenAnimation != null
                        ? [
                            BoxShadow(
                              color: widget.glowColor.withValues(alpha: .38),
                              blurRadius: 14,
                            ),
                          ]
                        : null,
                  ),
                  child: sheenAnimation != null && !reducedMotion && fill > 12
                      ? ClipRRect(
                          borderRadius: radius,
                          child: _ProgressSheen(animation: sheenAnimation),
                        )
                      : null,
                ),
                if (widget.showHighlight && fill > 12)
                  PositionedDirectional(
                    start: 6,
                    top:
                        ((size > widget.height ? size : widget.height) -
                                widget.height) /
                            2 +
                        1,
                    child: Container(
                      width: fill - 12,
                      height: 4,
                      decoration: BoxDecoration(
                        color: RewardsTokens.goldPale.withValues(alpha: .5),
                        borderRadius: radius,
                      ),
                    ),
                  ),
                if (size > 0)
                  PositionedDirectional(
                    start: center - size / 2,
                    child: _buildKnob(size, effectsRunning),
                  ),
              ],
            ),
          );
          return widget.animateEffects ? RepaintBoundary(child: bar) : bar;
        },
      ),
    );
  }

  Widget _buildKnob(double size, bool effectsRunning) {
    BoxDecoration decoration(double glow) => BoxDecoration(
      shape: BoxShape.circle,
      color: widget.knobColor,
      border: Border.all(
        color: widget.knobBorderColor,
        width: size < 12 ? 2 : 3,
      ),
      boxShadow: [
        ...RewardsTokens.knobShadow,
        if (glow > 0)
          BoxShadow(
            color: widget.glowColor.withValues(alpha: .16 * glow),
            blurRadius: 5 + 5 * glow,
          ),
      ],
    );

    final controller = _effectsController;
    if (!effectsRunning || controller == null) {
      return Container(width: size, height: size, decoration: decoration(0));
    }

    return AnimatedBuilder(
      animation: controller,
      builder: (context, _) {
        final pulse = .5 + .5 * math.sin(controller.value * math.pi * 4);
        return Container(
          width: size,
          height: size,
          decoration: decoration(pulse),
        );
      },
    );
  }
}

class _ProgressSheen extends StatelessWidget {
  const _ProgressSheen({required this.animation});

  final Animation<double> animation;

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: animation,
    child: const DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment(-1, -.17),
          end: Alignment(1, .17),
          colors: [Colors.transparent, Color(0x99FFFFFF), Colors.transparent],
          stops: [.3, .5, .7],
        ),
      ),
    ),
    builder: (context, child) {
      if (animation.value <= 0 || animation.value >= 1) {
        return const SizedBox.shrink();
      }
      return FractionalTranslation(
        translation: Offset(
          -1.2 + 2.4 * Curves.easeInOut.transform(animation.value),
          0,
        ),
        child: child,
      );
    },
  );
}
