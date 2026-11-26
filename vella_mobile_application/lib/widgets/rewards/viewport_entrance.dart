import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

class ViewportEntrance extends StatefulWidget {
  const ViewportEntrance({
    super.key,
    required this.duration,
    required this.builder,
    this.startWhenPartiallyVisible = false,
  });

  final Duration duration;
  final bool startWhenPartiallyVisible;
  final Widget Function(BuildContext context, Animation<double> animation)
  builder;

  @override
  State<ViewportEntrance> createState() => _ViewportEntranceState();
}

class _ViewportEntranceState extends State<ViewportEntrance>
    with SingleTickerProviderStateMixin {
  late final _controller = AnimationController(
    vsync: this,
    duration: widget.duration,
  );
  ScrollPosition? _scrollPosition;
  bool _visibilityCheckScheduled = false;
  bool _canAnimate = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final reducedMotion = MediaQuery.of(context).disableAnimations;
    _canAnimate = !reducedMotion;
    if (!_canAnimate) {
      _watchScroll(null);
      _controller.value = 1;
    } else if (_controller.isDismissed && !_controller.isAnimating) {
      _watchScroll(Scrollable.maybeOf(context)?.position);
      _scheduleVisibilityCheck();
    }
  }

  void _watchScroll(ScrollPosition? position) {
    if (_scrollPosition == position) return;
    _scrollPosition?.removeListener(_scheduleVisibilityCheck);
    _scrollPosition = position;
    position?.addListener(_scheduleVisibilityCheck);
  }

  void _scheduleVisibilityCheck() {
    if (_visibilityCheckScheduled) return;
    _visibilityCheckScheduled = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _visibilityCheckScheduled = false;
      if (!mounted ||
          !_canAnimate ||
          !_controller.isDismissed ||
          _controller.isAnimating) {
        return;
      }

      final position = _scrollPosition;
      if (position != null) {
        final render = context.findRenderObject();
        final viewport = RenderAbstractViewport.maybeOf(render);
        if (render == null ||
            viewport == null ||
            !position.hasContentDimensions) {
          return;
        }
        final centered = viewport.getOffsetToReveal(render, .5).offset;
        final artworkExtent = position.axis == Axis.vertical
            ? render.paintBounds.height
            : render.paintBounds.width;
        final visibleRange =
            (position.viewportDimension +
                (widget.startWhenPartiallyVisible ? artworkExtent : 0)) /
            2;
        if ((centered - position.pixels).abs() >= visibleRange) {
          return;
        }
      }

      _watchScroll(null);
      _controller.forward();
    });
  }

  @override
  void dispose() {
    _watchScroll(null);
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.builder(context, _controller);
}
