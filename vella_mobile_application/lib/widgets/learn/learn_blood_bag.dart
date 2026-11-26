import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';

class LearnBloodBag extends StatelessWidget {
  const LearnBloodBag({super.key, required this.type, required this.animation});
  final String type;
  final Animation<double> animation;

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: animation,
    builder: (context, _) => Transform.translate(
      offset: Offset(0, -3 * animation.value),
      child: Transform.scale(
        scale: 1 + .04 * animation.value,
        child: SizedBox(
          width: 94,
          height: 132,
          child: Stack(
            alignment: Alignment.center,
            children: [
              Image.asset(
                'assets/images/blood_bag.png',
                width: 94,
                height: 132,
                cacheWidth: 300,
                cacheHeight: 420,
                fit: BoxFit.contain,
                filterQuality: FilterQuality.medium,
                semanticLabel: 'Blood bag containing red blood cells',
                errorBuilder: (_, _, _) => const Icon(
                  Icons.water_drop_rounded,
                  size: 110,
                  color: AppColors.accent_color,
                ),
              ),
              Align(
                alignment: const Alignment(0, .22),
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 300),
                  switchInCurve: Curves.easeOutBack,
                  switchOutCurve: Curves.easeIn,
                  transitionBuilder: (child, animation) => FadeTransition(
                    opacity: animation,
                    child: ScaleTransition(scale: animation, child: child),
                  ),
                  child: Text(
                    type,
                    key: ValueKey(type),
                    style: AppTextStyles.headingSmall.copyWith(
                      fontSize: 18,
                      color: Colors.white,
                      shadows: const [
                        Shadow(color: Color(0x66000000), blurRadius: 3),
                      ],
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
