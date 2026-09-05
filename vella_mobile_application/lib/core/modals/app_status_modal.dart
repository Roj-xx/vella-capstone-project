import 'dart:math';
import 'dart:ui';
import 'package:flutter/material.dart';

class AppStatusModal {
  const AppStatusModal._();

  /// 1. INCOMPLETE PROFILE MODAL
  static void showIncomplete(
    BuildContext context, {
    required VoidCallback onSetup,
  }) {
    _showFlipModal(
      context: context,
      iconBgColor: const Color(0xFFFFECEB),
      iconColor: const Color(0xFFE53935),
      iconData: Icons.edit_note_rounded,
      title: 'Complete Your Profile',
      message:
          'Finish setting up your profile details to unlock your digital donor card and access full donation features.',
      primaryButtonText: 'Continue Setup',
      onPrimaryTap: () {
        Navigator.pop(context);
        onSetup();
      },
      showSecondaryButton: true,
      secondaryButtonText: 'Cancel',
      onSecondaryTap: () => Navigator.pop(context),
    );
  }

  /// 2. PENDING VERIFICATION MODAL
  static void showPending(
    BuildContext context, {
    required VoidCallback onViewApplication,
  }) {
    _showFlipModal(
      context: context,
      iconBgColor: const Color(0xFFFFF3D6),
      iconColor: const Color(0xFFF79009),
      iconData: Icons.access_time_rounded,
      title: 'Verification in Progress',
      message:
          'Your donor card will be available once your application is approved.',
      primaryButtonText: 'View Application',
      onPrimaryTap: () {
        Navigator.pop(context);
        onViewApplication();
      },
      showSecondaryButton: true,
      secondaryButtonText: 'Back',
      onSecondaryTap: () => Navigator.pop(context),
    );
  }

  /// 3. ACTION REQUIRED / REJECTED MODAL
  static void showActionRequired(
    BuildContext context, {
    required VoidCallback onEdit,
  }) {
    _showFlipModal(
      context: context,
      iconBgColor: const Color(0xFFFFECEB),
      iconColor: const Color(0xFFE53935),
      iconData: Icons.warning_amber_rounded,
      title: 'Action Required',
      message:
          'Your application needs correction. Please review the remarks and resubmit your details.',
      primaryButtonText: 'Review Application',
      onPrimaryTap: () {
        Navigator.pop(context);
        onEdit();
      },
      showSecondaryButton: true,
      secondaryButtonText: 'Back',
      onSecondaryTap: () => Navigator.pop(context),
    );
  }

  /// General dialog launcher
  static void _showFlipModal({
    required BuildContext context,
    required Color iconBgColor,
    required Color iconColor,
    required IconData iconData,
    required String title,
    required String message,
    required String primaryButtonText,
    required VoidCallback onPrimaryTap,
    bool showSecondaryButton = false,
    String secondaryButtonText = 'Cancel',
    VoidCallback? onSecondaryTap,
  }) {
    showGeneralDialog(
      context: context,
      barrierDismissible: true,
      barrierLabel: title,
      barrierColor: Colors.transparent,
      transitionDuration: Duration.zero,
      pageBuilder: (dialogContext, animation, secondaryAnimation) {
        return _FlipOpenStatusDialog(
          iconBgColor: iconBgColor,
          iconColor: iconColor,
          iconData: iconData,
          title: title,
          message: message,
          primaryButtonText: primaryButtonText,
          onPrimaryTap: onPrimaryTap,
          showSecondaryButton: showSecondaryButton,
          secondaryButtonText: secondaryButtonText,
          onSecondaryTap: onSecondaryTap,
        );
      },
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────
// 3D FLIP-OPEN ANIMATED DIALOG WRAPPER WITH IN-CARD FLOATING BUBBLES
// ─────────────────────────────────────────────────────────────────────────
class _FlipOpenStatusDialog extends StatefulWidget {
  final Color iconBgColor;
  final Color iconColor;
  final IconData iconData;
  final String title;
  final String message;
  final String primaryButtonText;
  final VoidCallback onPrimaryTap;
  final bool showSecondaryButton;
  final String secondaryButtonText;
  final VoidCallback? onSecondaryTap;

  const _FlipOpenStatusDialog({
    required this.iconBgColor,
    required this.iconColor,
    required this.iconData,
    required this.title,
    required this.message,
    required this.primaryButtonText,
    required this.onPrimaryTap,
    this.showSecondaryButton = false,
    this.secondaryButtonText = 'Cancel',
    this.onSecondaryTap,
  });

  @override
  State<_FlipOpenStatusDialog> createState() => _FlipOpenStatusDialogState();
}

class _FlipOpenStatusDialogState extends State<_FlipOpenStatusDialog>
    with SingleTickerProviderStateMixin {
  static const double _quarterTurn = pi / 2;
  static const Duration _openDuration = Duration(milliseconds: 600);
  static const Duration _closeDuration = Duration(milliseconds: 350);

  late final AnimationController _controller;
  late Animation<double> _angle;
  late Animation<double> _cardOpacity;
  late Animation<double> _cardScale;
  late Animation<double> _backdropFade;

  bool _closing = false;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(vsync: this, duration: _openDuration);
    _configureOpenAnimations();
    _controller.forward();
  }

  void _configureOpenAnimations() {
    final curved = CurvedAnimation(
      parent: _controller,
      curve: Curves.easeOutCubic,
    );
    _angle = Tween<double>(begin: _quarterTurn, end: 0).animate(curved);
    _cardOpacity = Tween<double>(begin: 0, end: 1).animate(curved);
    _cardScale = Tween<double>(begin: 0.82, end: 1.0).animate(curved);
    _backdropFade = CurvedAnimation(
      parent: _controller,
      curve: const Interval(0.0, 0.6, curve: Curves.easeOut),
    );
  }

  void _configureCloseAnimations() {
    final curved = CurvedAnimation(
      parent: _controller,
      curve: Curves.easeInCubic,
    );
    _angle = Tween<double>(begin: 0, end: -_quarterTurn).animate(curved);
    _cardOpacity = Tween<double>(begin: 1, end: 0).animate(curved);
    _cardScale = Tween<double>(begin: 1.0, end: 0.82).animate(curved);
    _backdropFade = Tween<double>(begin: 1, end: 0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.35, 1.0, curve: Curves.easeIn),
      ),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _close(VoidCallback? onComplete) async {
    if (_closing) return;
    _closing = true;

    _controller.duration = _closeDuration;
    _configureCloseAnimations();
    _controller.value = 0;

    await _controller.forward();
    if (mounted) {
      if (onComplete != null) {
        onComplete();
      } else {
        Navigator.of(context).pop();
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final double deviceWidth = MediaQuery.of(context).size.width;
    final double scale = (deviceWidth / 375.0).clamp(0.85, 1.0);
    double s(double v) => v * scale;

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _close(null);
      },
      child: Scaffold(
        backgroundColor: Colors.transparent,
        body: Stack(
          children: [
            // 🌫️ Blurred Backdrop Filter
            Positioned.fill(
              child: AnimatedBuilder(
                animation: _backdropFade,
                builder: (context, child) {
                  final fadeValue = _backdropFade.value.clamp(0.0, 1.0);
                  final blur = 8.0 * fadeValue;
                  return BackdropFilter(
                    filter: ImageFilter.blur(sigmaX: blur, sigmaY: blur),
                    child: Container(
                      color: Colors.black.withValues(alpha: 0.50 * fadeValue),
                    ),
                  );
                },
              ),
            ),

            Positioned.fill(
              child: GestureDetector(
                onTap: () => _close(null),
                behavior: HitTestBehavior.translucent,
              ),
            ),

            // 🎴 Animated Modal Card
            Center(
              child: SingleChildScrollView(
                padding: EdgeInsets.symmetric(horizontal: s(24), vertical: s(24)),
                child: AnimatedBuilder(
                  animation: _controller,
                  builder: (context, child) {
                    return Transform(
                      alignment: Alignment.center,
                      transform: Matrix4.identity()
                        ..setEntry(3, 2, 0.0012)
                        ..rotateY(_angle.value)
                        ..scaleByDouble(_cardScale.value, _cardScale.value, _cardScale.value, 1.0),
                      child: Opacity(
                        opacity: _cardOpacity.value.clamp(0.0, 1.0),
                        child: child,
                      ),
                    );
                  },
                  child: Container(
                    width: double.infinity,
                    constraints: BoxConstraints(maxWidth: s(330)),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(s(24)),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.15),
                          blurRadius: s(20),
                          offset: Offset(0, s(10)),
                        ),
                      ],
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(s(24)),
                      child: Stack(
                        children: [
                          // 🫧 FLOATING BUBBLES INSIDE THE CARD ONLY
                          Positioned.fill(
                            child: IgnorePointer(
                              child: _FloatingBubblesOverlay(
                                bubbleColor: widget.iconColor,
                              ),
                            ),
                          ),

                          // Card Contents
                          Padding(
                            padding: EdgeInsets.symmetric(
                              horizontal: s(22),
                              vertical: s(22),
                            ),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                // Icon Circle
                                Container(
                                  width: s(60),
                                  height: s(60),
                                  decoration: BoxDecoration(
                                    color: widget.iconBgColor,
                                    shape: BoxShape.circle,
                                  ),
                                  child: Icon(
                                    widget.iconData,
                                    size: s(30),
                                    color: widget.iconColor,
                                  ),
                                ),
                                SizedBox(height: s(16)),

                                // Title
                                Text(
                                  widget.title,
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    fontFamily: 'GoogleSans',
                                    fontSize: s(17),
                                    fontWeight: FontWeight.w700,
                                    color: const Color(0xFF101828),
                                  ),
                                ),
                                SizedBox(height: s(8)),

                                // Message
                                Text(
                                  widget.message,
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    fontFamily: 'GoogleSans',
                                    fontSize: s(12.5),
                                    height: 1.45,
                                    color: const Color(0xFF667085),
                                  ),
                                ),
                                SizedBox(height: s(20)),

                                // 🔴 Primary Action Button
                                SizedBox(
                                  width: double.infinity,
                                  height: s(40),
                                  child: ElevatedButton(
                                    onPressed: () => _close(widget.onPrimaryTap),
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: const Color(0xFF800000),
                                      elevation: 0,
                                      padding: EdgeInsets.zero,
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(s(12)),
                                      ),
                                    ),
                                    child: Row(
                                      mainAxisAlignment: MainAxisAlignment.center,
                                      children: [
                                        Text(
                                          widget.primaryButtonText,
                                          style: TextStyle(
                                            fontFamily: 'GoogleSans',
                                            fontSize: s(13),
                                            fontWeight: FontWeight.w700,
                                            color: Colors.white,
                                          ),
                                        ),
                                        SizedBox(width: s(6)),
                                        Icon(
                                          Icons.arrow_forward_rounded,
                                          size: s(14),
                                          color: Colors.white,
                                        ),
                                      ],
                                    ),
                                  ),
                                ),

                                // ⚪ Secondary Cancel/Back Button
                                if (widget.showSecondaryButton) ...[
                                  SizedBox(height: s(8)),
                                  SizedBox(
                                    width: double.infinity,
                                    height: s(38),
                                    child: TextButton(
                                      onPressed: () => _close(widget.onSecondaryTap),
                                      style: TextButton.styleFrom(
                                        backgroundColor: const Color(0xFFF2F4F7),
                                        padding: EdgeInsets.zero,
                                        shape: RoundedRectangleBorder(
                                          borderRadius: BorderRadius.circular(s(12)),
                                        ),
                                      ),
                                      child: Text(
                                        widget.secondaryButtonText,
                                        style: TextStyle(
                                          fontFamily: 'GoogleSans',
                                          fontSize: s(12.5),
                                          fontWeight: FontWeight.w700,
                                          color: const Color(0xFF344054),
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────
// FLOATING BUBBLES ANIMATED OVERLAY WIDGET (CONTAINED INSIDE CARD)
// ─────────────────────────────────────────────────────────────────────────
class _FloatingBubblesOverlay extends StatefulWidget {
  final Color bubbleColor;

  const _FloatingBubblesOverlay({required this.bubbleColor});

  @override
  State<_FloatingBubblesOverlay> createState() => _FloatingBubblesOverlayState();
}

class _FloatingBubblesOverlayState extends State<_FloatingBubblesOverlay>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  final List<_BubbleData> _bubbles = [];
  final Random _random = Random();

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 4),
    )..repeat();

    // Lumikha ng 12 random floating bubbles na kasya lang sa laki ng card
    for (int i = 0; i < 12; i++) {
      _bubbles.add(
        _BubbleData(
          xPercent: _random.nextDouble(),
          size: 8 + _random.nextDouble() * 18,
          speed: 0.6 + _random.nextDouble() * 0.8,
          opacity: 0.12 + _random.nextDouble() * 0.20,
          swayAmount: 10 + _random.nextDouble() * 15,
          delay: _random.nextDouble(),
        ),
      );
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        return CustomPaint(
          painter: _BubblesPainter(
            bubbles: _bubbles,
            progress: _controller.value,
            color: widget.bubbleColor,
          ),
        );
      },
    );
  }
}

class _BubbleData {
  final double xPercent;
  final double size;
  final double speed;
  final double opacity;
  final double swayAmount;
  final double delay;

  _BubbleData({
    required this.xPercent,
    required this.size,
    required this.speed,
    required this.opacity,
    required this.swayAmount,
    required this.delay,
  });
}

class _BubblesPainter extends CustomPainter {
  final List<_BubbleData> bubbles;
  final double progress;
  final Color color;

  _BubblesPainter({
    required this.bubbles,
    required this.progress,
    required this.color,
  });

  @override
  void paint(Canvas canvas, Size size) {
    for (final bubble in bubbles) {
      double currentProgress = (progress * bubble.speed + bubble.delay) % 1.0;
      
      // Y Position: Mula sa ilalim ng card pataas sa itaas ng card
      double y = size.height - (currentProgress * (size.height + bubble.size * 2));
      
      // X Position: Swaying motion sa loob ng lapad ng card
      double x = (bubble.xPercent * size.width) +
          (sin(currentProgress * pi * 4) * bubble.swayAmount);

      final paint = Paint()
        ..color = color.withValues(alpha: bubble.opacity * (1.0 - currentProgress * 0.3))
        ..style = PaintingStyle.fill;

      canvas.drawCircle(Offset(x, y), bubble.size / 2, paint);
    }
  }

  @override
  bool shouldRepaint(covariant _BubblesPainter oldDelegate) => true;
}