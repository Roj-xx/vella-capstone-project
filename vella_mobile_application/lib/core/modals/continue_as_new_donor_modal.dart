import 'dart:ui';

import 'package:flutter/material.dart';

import '../theme/theme.dart';

/// Bottom-sheet na lumalabas kapag pinindot ng user ang "This Isn't My
/// Record" sa Donor Record Found screen[cite: 3].
Future<bool?> showContinueAsNewDonorModal(BuildContext context) {
  return showGeneralDialog<bool>(
    context: context,
    barrierLabel: 'Continue as New Donor',
    barrierDismissible: true,
    barrierColor: Colors.black.withValues(alpha: 0.01),
    transitionDuration: const Duration(milliseconds: 380),
    pageBuilder: (context, animation, secondaryAnimation) {
      return const SizedBox.shrink();
    },
    transitionBuilder: (context, animation, secondaryAnimation, child) {
      final curved = CurvedAnimation(
        parent: animation,
        curve: Curves.easeOutCubic,
      );
      return Stack(
        children: [
          Positioned.fill(
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () => Navigator.of(context).pop(),
              child: AnimatedBuilder(
                animation: curved,
                builder: (context, _) {
                  return BackdropFilter(
                    filter: ImageFilter.blur(
                      sigmaX: 6 * curved.value,
                      sigmaY: 6 * curved.value,
                    ),
                    child: Container(
                      color: Colors.black.withValues(alpha: 0.28 * curved.value),
                    ),
                  );
                },
              ),
            ),
          ),
          Align(
            alignment: Alignment.bottomCenter,
            child: SlideTransition(
              position: Tween<Offset>(
                begin: const Offset(0, 1),
                end: Offset.zero,
              ).animate(curved),
              child: _ContinueAsNewDonorModalContent(entrance: curved),
            ),
          ),
        ],
      );
    },
  );
}

TextStyle _baseTextStyle({
  double fontSize = 12,
  FontWeight fontWeight = FontWeight.w400,
  Color color = AppColors.textMuted,
  double? height,
}) {
  return TextStyle(
    fontFamily: AppTextStyles.fontFamily,
    fontSize: fontSize,
    fontWeight: fontWeight,
    color: color,
    height: height,
    decoration: TextDecoration.none,
    decorationColor: Colors.transparent,
  );
}

class _ContinueAsNewDonorModalContent extends StatelessWidget {
  final Animation<double> entrance;

  const _ContinueAsNewDonorModalContent({required this.entrance});

  Widget _staggered(int index, int total, Widget child) {
    final start = (index / total).clamp(0.0, 1.0);
    final end = ((index + 1.6) / total).clamp(0.0, 1.0);
    final anim = CurvedAnimation(
      parent: entrance,
      curve: Interval(start, end, curve: Curves.easeOutCubic),
    );
    return FadeTransition(
      opacity: anim,
      child: SlideTransition(
        position: Tween<Offset>(
          begin: const Offset(0, 0.08),
          end: Offset.zero,
        ).animate(anim),
        child: child,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final screenWidth = MediaQuery.of(context).size.width;
    final scale = (screenWidth / 375.0).clamp(0.85, 1.10);
    double s(double value) => value * scale;

    return DefaultTextStyle.merge(
      style: const TextStyle(decoration: TextDecoration.none),
      child: SafeArea(
        top: false,
        child: Container(
          width: double.infinity,
          padding: EdgeInsets.fromLTRB(s(20), s(12), s(20), s(20)),
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Drag handle
              Center(
                child: Container(
                  width: s(36),
                  height: s(4),
                  margin: EdgeInsets.only(bottom: s(16)),
                  decoration: BoxDecoration(
                    color: const Color(0xFFEAECF0),
                    borderRadius: BorderRadius.circular(100),
                  ),
                ),
              ),
              _staggered(
                0,
                4,
                Text(
                  'Continue as a New Donor?',
                  style: _baseTextStyle(
                    fontSize: s(17),
                    fontWeight: FontWeight.w800,
                    color: AppColors.textPrimary,
                  ),
                ),
              ),
              SizedBox(height: s(8)),
              _staggered(
                1,
                4,
                Text(
                  'The matched donor record will not be linked to your '
                  "account. You'll continue registration by creating a new "
                  'donor profile.',
                  style: _baseTextStyle(
                    fontSize: s(12.5),
                    color: AppColors.textMuted,
                    height: 1.45,
                  ),
                ),
              ),
              SizedBox(height: s(16)),
              _staggered(2, 4, _buildInfoBanner(s)),
              SizedBox(height: s(18)),
              _staggered(3, 4, _buildButtons(context, s)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildInfoBanner(double Function(double) s) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(s(12)),
      decoration: BoxDecoration(
        color: const Color(0xFFEFF6FF),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.info_outline_rounded,
              color: const Color(0xFF1D6FE0), size: s(18)),
          SizedBox(width: s(8)),
          Expanded(
            child: Text(
              'You can still register as a new donor if this record does '
              'not belong to you.',
              style: _baseTextStyle(
                fontSize: s(11.5),
                color: const Color(0xFF1D6FE0),
                height: 1.4,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildButtons(BuildContext context, double Function(double) s) {
    return Column(
      children: [
        SizedBox(
          width: double.infinity,
          height: s(48),
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: AppColors.accentLinearGradient,
              borderRadius: BorderRadius.circular(14),
            ),
            child: ElevatedButton(
              onPressed: () => Navigator.of(context).pop(true),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.transparent,
                shadowColor: Colors.transparent,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      'Continue as New Donor',
                      style: _baseTextStyle(
                        fontSize: s(13.5),
                        fontWeight: FontWeight.w700,
                        color: Colors.white,
                      ),
                    ),
                    SizedBox(width: s(8)),
                    Icon(
                      Icons.arrow_forward_rounded,
                      color: Colors.white,
                      size: s(17),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        SizedBox(height: s(10)),
        SizedBox(
          width: double.infinity,
          height: s(48),
          child: TextButton(
            onPressed: () => Navigator.of(context).pop(),
            style: TextButton.styleFrom(
              backgroundColor: const Color(0xFFF2F4F7),
              foregroundColor: const Color(0xFF475467),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
            child: Text(
              'Go Back',
              style: _baseTextStyle(
                fontSize: s(13.5),
                fontWeight: FontWeight.w700,
                color: const Color(0xFF475467),
              ),
            ),
          ),
        ),
      ],
    );
  }
}