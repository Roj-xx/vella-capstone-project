import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import 'learn_shared.dart';

Future<bool?> showLearnCompletionCelebration(
  BuildContext context, {
  required String title,
}) {
  final reducedMotion = MediaQuery.disableAnimationsOf(context);
  return showGeneralDialog<bool>(
    context: context,
    barrierDismissible: true,
    barrierLabel: 'Close lesson celebration',
    barrierColor: const Color(0x990F0710),
    transitionDuration: reducedMotion
        ? Duration.zero
        : const Duration(milliseconds: 360),
    pageBuilder: (context, animation, secondaryAnimation) =>
        _LearnCompletionDialog(title: title, reducedMotion: reducedMotion),
    transitionBuilder: (context, animation, secondaryAnimation, child) {
      final curved = CurvedAnimation(
        parent: animation,
        curve: Curves.easeOutBack,
        reverseCurve: Curves.easeInCubic,
      );
      return FadeTransition(
        opacity: animation,
        child: ScaleTransition(scale: curved, child: child),
      );
    },
  );
}

class _LearnCompletionDialog extends StatefulWidget {
  const _LearnCompletionDialog({
    required this.title,
    required this.reducedMotion,
  });

  final String title;
  final bool reducedMotion;

  @override
  State<_LearnCompletionDialog> createState() => _LearnCompletionDialogState();
}

class _LearnCompletionDialogState extends State<_LearnCompletionDialog>
    with SingleTickerProviderStateMixin {
  late final AnimationController _confetti;

  @override
  void initState() {
    super.initState();
    _confetti = AnimationController(
      vsync: this,
      duration: widget.reducedMotion
          ? Duration.zero
          : const Duration(milliseconds: 1250),
    )..forward();
  }

  @override
  void dispose() {
    _confetti.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Dialog(
    backgroundColor: Colors.transparent,
    insetPadding: const EdgeInsets.symmetric(horizontal: 28),
    child: Stack(
      clipBehavior: Clip.none,
      alignment: Alignment.topCenter,
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.fromLTRB(24, 36, 24, 22),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(28),
            boxShadow: const [
              BoxShadow(
                color: Color(0x440B0710),
                blurRadius: 28,
                offset: Offset(0, 14),
              ),
            ],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 68,
                height: 68,
                decoration: const BoxDecoration(
                  gradient: AppColors.accentLinearGradient,
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.check_rounded,
                  color: Colors.white,
                  size: 36,
                ),
              ),
              const SizedBox(height: 18),
              Text(
                'Lesson complete!',
                textAlign: TextAlign.center,
                style: AppTextStyles.headingMedium.copyWith(fontSize: 23),
              ),
              const SizedBox(height: 7),
              Text(
                widget.title,
                textAlign: TextAlign.center,
                style: AppTextStyles.headingSmall.copyWith(
                  color: AppColors.accent_color,
                  fontSize: 14,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Pass a quick quiz to earn 10 XP, or keep learning.',
                textAlign: TextAlign.center,
                style: AppTextStyles.muted.copyWith(fontSize: 12, height: 1.4),
              ),
              const SizedBox(height: 21),
              SizedBox(
                width: double.infinity,
                child: LearnGradientButton(
                  label: 'Take a quick quiz',
                  icon: Icons.quiz_rounded,
                  onTap: () => Navigator.of(context).pop(true),
                ),
              ),
              const SizedBox(height: 7),
              TextButton(
                onPressed: () => Navigator.of(context).pop(false),
                child: Text(
                  'Maybe later',
                  style: AppTextStyles.headingSmall.copyWith(
                    color: AppColors.textSecondary,
                    fontSize: 12,
                  ),
                ),
              ),
            ],
          ),
        ),
        Positioned(
          top: -52,
          left: 0,
          right: 0,
          height: 150,
          child: IgnorePointer(
            child: AnimatedBuilder(
              animation: _confetti,
              builder: (context, _) =>
                  CustomPaint(painter: _LearnConfettiPainter(_confetti.value)),
            ),
          ),
        ),
      ],
    ),
  );
}

class _LearnConfettiPainter extends CustomPainter {
  const _LearnConfettiPainter(this.progress);
  final double progress;

  static const _colors = [
    Color(0xFFE63950),
    Color(0xFFFFC857),
    Color(0xFF52B788),
    Color(0xFF7B61A8),
    Color(0xFFFF8A65),
    Color(0xFF5DADE2),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    if (progress <= 0) return;
    final paint = Paint()..style = PaintingStyle.fill;
    const count = 42;
    for (var i = 0; i < count; i++) {
      final angle = (i / count) * math.pi * 2;
      final drift = .38 + ((i * 17) % 63) / 100;
      final distance = progress * size.width * drift;
      final x = size.width / 2 + math.cos(angle) * distance;
      final y =
          76 + math.sin(angle) * distance * .55 + progress * progress * 78;
      final opacity = (1 - progress * .8).clamp(0.0, 1.0).toDouble();
      final width = 4.0 + (i % 3) * 1.5;
      final height = 7.0 + (i % 4) * 1.3;
      paint.color = _colors[i % _colors.length].withValues(alpha: opacity);
      canvas.save();
      canvas.translate(x, y);
      canvas.rotate(angle + progress * 5);
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromCenter(center: Offset.zero, width: width, height: height),
          const Radius.circular(1.5),
        ),
        paint,
      );
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(covariant _LearnConfettiPainter oldDelegate) =>
      oldDelegate.progress != progress;
}
