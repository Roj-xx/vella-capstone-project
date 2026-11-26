import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';

class LearnTextFade extends StatelessWidget {
  const LearnTextFade({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
    tween: Tween(begin: 0, end: 1),
    duration: MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(milliseconds: 280),
    curve: Curves.easeOut,
    builder: (context, opacity, child) =>
        Opacity(opacity: opacity, child: child),
    child: child,
  );
}

/// Draws a short, rotating progress outline while a Learn tab is being read,
/// then gives the completed tab a brief sparkle.
class LearnTabReadFeedback extends StatefulWidget {
  const LearnTabReadFeedback({
    super.key,
    required this.child,
    required this.reading,
    required this.visited,
    this.radius = 14,
    this.progressColor = Colors.white,
    this.trackColor,
  });

  final Widget child;
  final bool reading;
  final bool visited;
  final double radius;
  final Color progressColor;
  final Color? trackColor;

  @override
  State<LearnTabReadFeedback> createState() => _LearnTabReadFeedbackState();
}

class _LearnTabReadFeedbackState extends State<LearnTabReadFeedback>
    with TickerProviderStateMixin {
  late final AnimationController _outline;
  late final AnimationController _sparkle;
  bool _reduceMotion = false;

  @override
  void initState() {
    super.initState();
    _outline = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 4),
    );
    _sparkle = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 620),
    )..value = 1;
    if (widget.reading) _startOutline();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduceMotion = MediaQuery.disableAnimationsOf(context);
    _outline.duration = _reduceMotion
        ? Duration.zero
        : const Duration(seconds: 4);
    _sparkle.duration = _reduceMotion
        ? Duration.zero
        : const Duration(milliseconds: 620);
  }

  void _startOutline() {
    _sparkle.value = 1;
    if (_reduceMotion) {
      _outline.value = 1;
    } else {
      _outline.forward(from: 0);
    }
  }

  @override
  void didUpdateWidget(covariant LearnTabReadFeedback oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!oldWidget.reading && widget.reading) _startOutline();
    if (oldWidget.reading &&
        !widget.reading &&
        widget.visited &&
        !_reduceMotion) {
      _sparkle.forward(from: 0);
    }
  }

  @override
  void dispose() {
    _outline.dispose();
    _sparkle.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Stack(
    fit: StackFit.passthrough,
    children: [
      widget.child,
      if (widget.reading)
        Positioned.fill(
          child: IgnorePointer(
            child: AnimatedBuilder(
              animation: _outline,
              builder: (context, _) => CustomPaint(
                painter: _RotatingTabOutlinePainter(
                  progress: _outline.value,
                  radius: widget.radius,
                  progressColor: widget.progressColor,
                  trackColor: widget.trackColor,
                ),
              ),
            ),
          ),
        ),
      if (widget.visited && !_reduceMotion)
        Positioned.fill(
          child: IgnorePointer(
            child: AnimatedBuilder(
              animation: _sparkle,
              builder: (context, _) =>
                  CustomPaint(painter: _TabSparklePainter(_sparkle.value)),
            ),
          ),
        ),
    ],
  );
}

class _RotatingTabOutlinePainter extends CustomPainter {
  const _RotatingTabOutlinePainter({
    required this.progress,
    required this.radius,
    required this.progressColor,
    required this.trackColor,
  });
  final double progress;
  final double radius;
  final Color progressColor;
  final Color? trackColor;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty || progress <= 0) return;
    final rect = Offset.zero & size;
    final path = Path()
      ..addRRect(
        RRect.fromRectAndRadius(rect.deflate(.7), Radius.circular(radius - .7)),
      );
    final metric = path.computeMetrics().first;
    final segment = metric.length * .28;
    final start = (progress * metric.length) % metric.length;
    final end = start + segment;
    final outline = Path();
    if (end <= metric.length) {
      outline.addPath(metric.extractPath(start, end), Offset.zero);
    } else {
      outline.addPath(metric.extractPath(start, metric.length), Offset.zero);
      outline.addPath(metric.extractPath(0, end - metric.length), Offset.zero);
    }
    // Some tabs already have a visible red border; only the dark filled blood
    // type pills need a brighter track behind their white progress segment.
    Paint? track;
    if (trackColor != null) {
      track = Paint()
        ..color = trackColor!
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.2
        ..strokeCap = StrokeCap.round;
    }
    final progressGlow = Paint()
      ..color = progressColor.withValues(alpha: .35)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5
      ..strokeCap = StrokeCap.round;
    progressGlow.maskFilter = const MaskFilter.blur(BlurStyle.normal, .8);
    final progressPaint = Paint()
      ..color = progressColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.6
      ..strokeCap = StrokeCap.round;
    if (track != null) canvas.drawPath(path, track);
    canvas.drawPath(outline, progressGlow);
    canvas.drawPath(outline, progressPaint);
  }

  @override
  bool shouldRepaint(covariant _RotatingTabOutlinePainter oldDelegate) =>
      oldDelegate.progress != progress ||
      oldDelegate.radius != radius ||
      oldDelegate.progressColor != progressColor ||
      oldDelegate.trackColor != trackColor;
}

class _TabSparklePainter extends CustomPainter {
  const _TabSparklePainter(this.progress);
  final double progress;

  @override
  void paint(Canvas canvas, Size size) {
    if (progress >= 1 || size.isEmpty) return;
    final fade = (1 - progress).clamp(0.0, 1.0);
    final points = [
      Offset(size.width * .12, size.height * .16),
      Offset(size.width * .82, size.height * .13),
      Offset(size.width * .88, size.height * .78),
      Offset(size.width * .2, size.height * .82),
    ];
    for (var i = 0; i < points.length; i++) {
      final pulse = (1 + (i.isEven ? progress : 1 - progress)) * 1.8;
      final paint = Paint()
        ..color = (i.isEven ? const Color(0xFFE8B747) : AppColors.accent_color)
            .withValues(alpha: fade * .85);
      final center = points[i];
      final path = Path()
        ..moveTo(center.dx, center.dy - pulse)
        ..lineTo(center.dx + pulse * .38, center.dy)
        ..lineTo(center.dx, center.dy + pulse)
        ..lineTo(center.dx - pulse * .38, center.dy)
        ..close();
      canvas.drawPath(path, paint);
    }
  }

  @override
  bool shouldRepaint(covariant _TabSparklePainter oldDelegate) =>
      oldDelegate.progress != progress;
}

class LearnAnimatedTabCheck extends StatelessWidget {
  const LearnAnimatedTabCheck({
    super.key,
    required this.visible,
    this.color = AppColors.success,
    this.size = 12,
  });
  final bool visible;
  final Color color;
  final double size;

  @override
  Widget build(BuildContext context) => AnimatedSwitcher(
    duration: MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(milliseconds: 420),
    switchInCurve: Curves.easeOutCubic,
    transitionBuilder: (child, animation) => FadeTransition(
      opacity: animation,
      child: ScaleTransition(scale: animation, child: child),
    ),
    child: visible
        ? Icon(
            Icons.check_rounded,
            key: const ValueKey(true),
            size: size,
            color: color,
          )
        : SizedBox(key: const ValueKey(false), width: 0, height: size),
  );
}

/// Automatically starts the first tab's read animation when its lesson card
/// first enters the scroll viewport.
class LearnAutoReadOnVisible extends StatefulWidget {
  const LearnAutoReadOnVisible({
    super.key,
    required this.scrollController,
    required this.onVisible,
    required this.child,
  });

  final ScrollController scrollController;
  final VoidCallback onVisible;
  final Widget child;

  @override
  State<LearnAutoReadOnVisible> createState() => _LearnAutoReadOnVisibleState();
}

class _LearnAutoReadOnVisibleState extends State<LearnAutoReadOnVisible> {
  final GlobalKey _sectionKey = GlobalKey();
  bool _started = false;

  @override
  void initState() {
    super.initState();
    widget.scrollController.addListener(_checkVisibility);
    WidgetsBinding.instance.addPostFrameCallback((_) => _checkVisibility());
  }

  @override
  void didUpdateWidget(covariant LearnAutoReadOnVisible oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.scrollController != widget.scrollController) {
      oldWidget.scrollController.removeListener(_checkVisibility);
      widget.scrollController.addListener(_checkVisibility);
      WidgetsBinding.instance.addPostFrameCallback((_) => _checkVisibility());
    }
  }

  void _checkVisibility() {
    if (_started || !mounted || !widget.scrollController.hasClients) return;
    final section = _sectionKey.currentContext?.findRenderObject();
    final viewport = Scrollable.maybeOf(context)?.context.findRenderObject();
    if (section is! RenderBox ||
        viewport is! RenderBox ||
        !section.hasSize ||
        !viewport.hasSize) {
      return;
    }

    final sectionTop = section.localToGlobal(Offset.zero).dy;
    final sectionBottom = sectionTop + section.size.height;
    final viewportTop = viewport.localToGlobal(Offset.zero).dy;
    final viewportBottom = viewportTop + viewport.size.height;
    if (sectionBottom > viewportTop && sectionTop < viewportBottom) {
      _started = true;
      widget.onVisible();
    }
  }

  @override
  void dispose() {
    widget.scrollController.removeListener(_checkVisibility);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) =>
      KeyedSubtree(key: _sectionKey, child: widget.child);
}

class LearnCard extends StatelessWidget {
  const LearnCard({super.key, required this.child, this.margin});
  final Widget child;
  final EdgeInsetsGeometry? margin;
  @override
  Widget build(BuildContext context) => Container(
    margin: margin ?? const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
    padding: const EdgeInsets.all(16),
    decoration: BoxDecoration(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(22),
      border: Border.all(color: AppColors.alertBorder.withValues(alpha: .8)),
      boxShadow: const [
        BoxShadow(
          color: Color(0x10000000),
          blurRadius: 15,
          offset: Offset(0, 5),
        ),
      ],
    ),
    child: child,
  );
}

class LearnSectionTitle extends StatelessWidget {
  const LearnSectionTitle({
    super.key,
    required this.icon,
    required this.title,
    this.subtitle,
  });
  final IconData icon;
  final String title;
  final String? subtitle;
  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Container(
        width: 38,
        height: 38,
        decoration: const BoxDecoration(
          color: AppColors.alertBackground,
          shape: BoxShape.circle,
        ),
        child: Icon(icon, size: 20, color: AppColors.accent_color),
      ),
      const SizedBox(width: 11),
      Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: AppTextStyles.headingSmall.copyWith(
                color: AppColors.accent_color,
              ),
            ),
            if (subtitle != null) ...[
              const SizedBox(height: 3),
              Text(
                subtitle!,
                style: AppTextStyles.muted.copyWith(fontSize: 12),
              ),
            ],
          ],
        ),
      ),
    ],
  );
}

class LearnSectionLabel extends StatelessWidget {
  const LearnSectionLabel({super.key, required this.title, this.action});
  final String title;
  final Widget? action;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(20, 18, 20, 10),
    child: Row(
      children: [
        Expanded(
          child: Text(
            title,
            style: AppTextStyles.headingSmall.copyWith(fontSize: 17),
          ),
        ),
        ?action,
      ],
    ),
  );
}

class LearnGradientButton extends StatelessWidget {
  const LearnGradientButton({
    super.key,
    required this.label,
    required this.onTap,
    this.icon,
  });
  final String label;
  final VoidCallback onTap;
  final IconData? icon;
  @override
  Widget build(BuildContext context) => Material(
    color: Colors.transparent,
    child: InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(28),
      child: Ink(
        decoration: BoxDecoration(
          gradient: AppColors.accentLinearGradient,
          borderRadius: BorderRadius.circular(28),
          boxShadow: const [
            BoxShadow(
              color: Color(0x33870013),
              blurRadius: 11,
              offset: Offset(0, 4),
            ),
          ],
        ),
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 14),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            if (icon != null) ...[
              Icon(icon, color: Colors.white, size: 16),
              const SizedBox(width: 6),
            ],
            Flexible(
              child: Text(
                label,
                textAlign: TextAlign.center,
                maxLines: 1,
                softWrap: false,
                overflow: TextOverflow.ellipsis,
                style: AppTextStyles.button.copyWith(
                  color: Colors.white,
                  fontSize: 12,
                ),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

/// A lesson completion control that unlocks only after its full button is
/// reached inside the Learn screen's scroll viewport.
class LearnCompletionButton extends StatefulWidget {
  const LearnCompletionButton({
    super.key,
    required this.label,
    required this.onTap,
    required this.completed,
    this.scrollController,
    this.prerequisiteComplete = true,
    this.lockedLabel = 'Complete the section to unlock',
  });

  final String label;
  final VoidCallback onTap;
  final bool completed;
  final ScrollController? scrollController;
  final bool prerequisiteComplete;
  final String lockedLabel;

  @override
  State<LearnCompletionButton> createState() => _LearnCompletionButtonState();
}

class _LearnCompletionButtonState extends State<LearnCompletionButton> {
  final GlobalKey _buttonKey = GlobalKey();
  bool _unlocked = false;

  @override
  void initState() {
    super.initState();
    widget.scrollController?.addListener(_checkReachedEnd);
    WidgetsBinding.instance.addPostFrameCallback((_) => _checkReachedEnd());
  }

  @override
  void didUpdateWidget(covariant LearnCompletionButton oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.scrollController != widget.scrollController) {
      oldWidget.scrollController?.removeListener(_checkReachedEnd);
      widget.scrollController?.addListener(_checkReachedEnd);
      WidgetsBinding.instance.addPostFrameCallback((_) => _checkReachedEnd());
    }
  }

  @override
  void dispose() {
    widget.scrollController?.removeListener(_checkReachedEnd);
    super.dispose();
  }

  void _checkReachedEnd() {
    if (_unlocked || widget.scrollController == null) return;
    final button = _buttonKey.currentContext?.findRenderObject();
    final viewport = Scrollable.maybeOf(context)?.context.findRenderObject();
    if (button is! RenderBox ||
        viewport is! RenderBox ||
        !button.hasSize ||
        !viewport.hasSize) {
      return;
    }

    final buttonTop = button.localToGlobal(Offset.zero).dy;
    final buttonBottom = button.localToGlobal(Offset(0, button.size.height)).dy;
    final viewportTop = viewport.localToGlobal(Offset.zero).dy;
    final viewportBottom = viewport
        .localToGlobal(Offset(0, viewport.size.height))
        .dy;
    if (buttonTop >= viewportTop - 2 && buttonBottom <= viewportBottom + 2) {
      setState(() => _unlocked = true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isComplete = widget.completed;
    final isEnabled =
        widget.prerequisiteComplete &&
        (widget.scrollController == null || _unlocked);
    final label = isComplete
        ? 'Completed'
        : !widget.prerequisiteComplete
        ? widget.lockedLabel
        : isEnabled
        ? widget.label
        : 'Read to the end to unlock';

    return AnimatedContainer(
      key: _buttonKey,
      duration: const Duration(milliseconds: 300),
      curve: Curves.easeOutCubic,
      decoration: BoxDecoration(
        gradient: isEnabled && !isComplete
            ? AppColors.accentLinearGradient
            : null,
        color: isComplete
            ? const Color(0xFFE8F7EE)
            : isEnabled
            ? null
            : const Color(0xFFF0EEF0),
        borderRadius: BorderRadius.circular(28),
        boxShadow: isEnabled && !isComplete
            ? const [
                BoxShadow(
                  color: Color(0x33870013),
                  blurRadius: 11,
                  offset: Offset(0, 4),
                ),
              ]
            : const [],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: isEnabled && !isComplete ? widget.onTap : null,
          borderRadius: BorderRadius.circular(28),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 14),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                AnimatedSwitcher(
                  duration: const Duration(milliseconds: 220),
                  transitionBuilder: (child, animation) =>
                      ScaleTransition(scale: animation, child: child),
                  child: Icon(
                    isComplete
                        ? Icons.check_circle_rounded
                        : isEnabled
                        ? Icons.check_rounded
                        : Icons.lock_outline_rounded,
                    key: ValueKey((isEnabled, isComplete)),
                    color: isComplete
                        ? const Color(0xFF268454)
                        : isEnabled
                        ? Colors.white
                        : AppColors.textSecondary,
                    size: 16,
                  ),
                ),
                const SizedBox(width: 6),
                Flexible(
                  child: AnimatedSwitcher(
                    duration: const Duration(milliseconds: 220),
                    child: Text(
                      label,
                      key: ValueKey(label),
                      textAlign: TextAlign.center,
                      maxLines: 1,
                      softWrap: false,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.button.copyWith(
                        color: isComplete
                            ? const Color(0xFF267B50)
                            : isEnabled
                            ? Colors.white
                            : AppColors.textSecondary,
                        fontSize: 12,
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

Future<void> showLearnStory(
  BuildContext context, {
  required String title,
  required String body,
  required IconData icon,
}) => showModalBottomSheet<void>(
  context: context,
  isScrollControlled: true,
  backgroundColor: Colors.transparent,
  builder: (context) => Padding(
    padding: const EdgeInsets.only(top: 60),
    child: Container(
      padding: const EdgeInsets.fromLTRB(22, 16, 22, 30),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Center(
            child: Container(
              width: 38,
              height: 4,
              decoration: BoxDecoration(
                color: AppColors.divider,
                borderRadius: BorderRadius.circular(4),
              ),
            ),
          ),
          const SizedBox(height: 22),
          Icon(icon, color: AppColors.accent_color, size: 30),
          const SizedBox(height: 12),
          Text(title, style: AppTextStyles.headingMedium),
          const SizedBox(height: 8),
          Text(
            body,
            style: AppTextStyles.body.copyWith(fontSize: 14, height: 1.5),
          ),
          const SizedBox(height: 18),
          Text(
            'Stories are educational examples. Patient care and transfusion decisions are made by clinical teams.',
            style: AppTextStyles.muted.copyWith(fontSize: 11, height: 1.4),
          ),
        ],
      ),
    ),
  ),
);
