import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';

class LearnBloodHumanNode extends StatelessWidget {
  const LearnBloodHumanNode({
    super.key,
    required this.type,
    required this.compatible,
  });
  final String type;
  final bool compatible;

  @override
  Widget build(BuildContext context) {
    final asset = compatible
        ? 'assets/images/red_human_blood.png'
        : 'assets/images/white_human_blood.png';
    return Semantics(
      label:
          '$type recipient — ${compatible ? 'compatible' : 'not compatible'} with selected donor red blood cells',
      child: SizedBox(
        width: 62,
        height: 74,
        child: Stack(
          clipBehavior: Clip.none,
          alignment: Alignment.center,
          children: [
            AnimatedSwitcher(
              duration: const Duration(milliseconds: 360),
              switchInCurve: Curves.easeOutCubic,
              switchOutCurve: Curves.easeIn,
              transitionBuilder: (child, animation) => FadeTransition(
                opacity: animation,
                child: ScaleTransition(
                  scale: Tween(begin: .94, end: 1.0).animate(animation),
                  child: child,
                ),
              ),
              child: Image.asset(
                asset,
                key: ValueKey(asset),
                width: 51,
                height: 65,
                cacheWidth: 180,
                cacheHeight: 228,
                fit: BoxFit.contain,
                errorBuilder: (context, error, stack) => Icon(
                  Icons.person_rounded,
                  key: ValueKey('fallback-$asset'),
                  size: 50,
                  color: compatible
                      ? AppColors.accent_color
                      : AppColors.textSubtle,
                ),
              ),
            ),
            Positioned(
              top: 0,
              right: -3,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 320),
                curve: Curves.easeInOut,
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                decoration: BoxDecoration(
                  color: compatible ? AppColors.accent_color : Colors.white,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(
                    color: compatible ? Colors.white : AppColors.divider,
                    width: .8,
                  ),
                  boxShadow: const [
                    BoxShadow(color: Color(0x22000000), blurRadius: 4),
                  ],
                ),
                child: AnimatedDefaultTextStyle(
                  duration: const Duration(milliseconds: 320),
                  curve: Curves.easeInOut,
                  style: TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontWeight: FontWeight.w700,
                    fontSize: 9,
                    height: 1,
                    color: compatible ? Colors.white : AppColors.textSecondary,
                  ),
                  child: Text(type),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
