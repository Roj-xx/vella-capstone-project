import 'package:flutter/material.dart';

import 'rewards_tokens.dart';

Future<bool?> showBadgeUnlockDialog(
  BuildContext context, {
  required String heading,
  required String title,
  required String detail,
  required Widget artwork,
}) {
  final reduceMotion = MediaQuery.disableAnimationsOf(context);
  return showGeneralDialog<bool>(
    context: context,
    barrierDismissible: true,
    barrierLabel: MaterialLocalizations.of(context).modalBarrierDismissLabel,
    barrierColor: const Color(0x8F2A1418),
    transitionDuration: reduceMotion
        ? Duration.zero
        : const Duration(milliseconds: 260),
    pageBuilder: (context, animation, secondaryAnimation) => SafeArea(
      child: _BadgeUnlockDialog(
        heading: heading,
        title: title,
        detail: detail,
        artwork: artwork,
        reduceMotion: reduceMotion,
      ),
    ),
    transitionBuilder: (context, animation, secondaryAnimation, child) {
      final entrance = animation.drive(CurveTween(curve: Curves.easeOutCubic));
      return FadeTransition(
        opacity: entrance,
        child: ScaleTransition(
          scale: entrance.drive(Tween(begin: .94, end: 1.0)),
          child: child,
        ),
      );
    },
  );
}

class _BadgeUnlockDialog extends StatelessWidget {
  const _BadgeUnlockDialog({
    required this.heading,
    required this.title,
    required this.detail,
    required this.artwork,
    required this.reduceMotion,
  });

  final String heading;
  final String title;
  final String detail;
  final Widget artwork;
  final bool reduceMotion;

  @override
  Widget build(BuildContext context) {
    const maroon = Color(0xFF8E1B2E);
    final paddedArtwork = Padding(
      padding: const EdgeInsets.all(8),
      child: artwork,
    );
    final buttonStyle = RewardsTokens.text(14, weight: FontWeight.w500);

    return Dialog(
      backgroundColor: RewardsTokens.white,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      insetPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
      constraints: const BoxConstraints(maxWidth: 350),
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 22, 20, 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: SizedBox.square(
                dimension: 156,
                child: reduceMotion
                    ? paddedArtwork
                    : TweenAnimationBuilder<double>(
                        tween: Tween(begin: 0.0, end: 1.0),
                        duration: const Duration(milliseconds: 580),
                        curve: const Interval(
                          .12,
                          1,
                          curve: Curves.easeOutBack,
                        ),
                        builder: (context, value, child) => Transform.scale(
                          scale: .68 + .32 * value,
                          child: Transform.rotate(
                            angle: -.18 * (1 - value),
                            child: child,
                          ),
                        ),
                        child: paddedArtwork,
                      ),
              ),
            ),
            Semantics(
              header: true,
              child: Text(
                heading,
                textAlign: TextAlign.center,
                style: RewardsTokens.text(
                  20,
                  height: 1.375,
                  weight: FontWeight.w600,
                ),
              ),
            ),
            const SizedBox(height: 2),
            Text(
              title,
              textAlign: TextAlign.center,
              style: RewardsTokens.text(
                16,
                color: maroon,
                weight: FontWeight.w500,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              detail,
              textAlign: TextAlign.center,
              style: RewardsTokens.text(14, color: const Color(0xFF796765)),
            ),
            const SizedBox(height: 20),
            FilledButton(
              onPressed: () => Navigator.of(context).pop(true),
              style: FilledButton.styleFrom(
                backgroundColor: maroon,
                foregroundColor: RewardsTokens.white,
                minimumSize: const Size.fromHeight(44),
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                shape: const StadiumBorder(),
                textStyle: buttonStyle,
              ),
              child: const Text('View badge'),
            ),
            const SizedBox(height: 8),
            TextButton(
              onPressed: () => Navigator.of(context).pop(false),
              style: TextButton.styleFrom(
                foregroundColor: maroon,
                minimumSize: const Size.fromHeight(44),
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                textStyle: buttonStyle,
              ),
              child: const Text('Continue'),
            ),
          ],
        ),
      ),
    );
  }
}
