import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';

class LearnHero extends StatefulWidget {
  const LearnHero({
    super.key,
    required this.onMenu,
    required this.onNotifications,
    this.notificationCount = 0,
  });
  final VoidCallback onMenu, onNotifications;
  final int notificationCount;

  @override
  State<LearnHero> createState() => _LearnHeroState();
}

class _LearnHeroState extends State<LearnHero>
    with SingleTickerProviderStateMixin {
  late final AnimationController _bokehController;

  @override
  void initState() {
    super.initState();
    _bokehController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 8),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _bokehController.stop();
      _bokehController.value = 0;
    } else if (!_bokehController.isAnimating) {
      _bokehController.repeat();
    }
  }

  @override
  void dispose() {
    _bokehController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    padding: const EdgeInsets.fromLTRB(18, 10, 18, 22),
    decoration: const BoxDecoration(
      gradient: AppColors.accentLinearGradient,
      borderRadius: BorderRadius.vertical(bottom: Radius.circular(30)),
    ),
    child: Stack(
      children: [
        Positioned.fill(
          child: IgnorePointer(child: _HeroBokeh(animation: _bokehController)),
        ),
        Column(
          children: [
            Row(
              children: [
                Image.asset(
                  'assets/images/vella_logo.png',
                  width: 34,
                  height: 34,
                  fit: BoxFit.contain,
                  errorBuilder: (_, _, _) =>
                      const Icon(Icons.favorite, color: Colors.white),
                ),
                const Spacer(),
                _HeroAction(
                  icon: Icons.notifications_none_rounded,
                  badge: widget.notificationCount,
                  onTap: widget.onNotifications,
                ),
                const SizedBox(width: 9),
                _HeroAction(icon: Icons.menu_rounded, onTap: widget.onMenu),
              ],
            ),
            const SizedBox(height: 22),
            Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                Expanded(
                  flex: 7,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: .13),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: Colors.white.withValues(alpha: .2),
                          ),
                        ),
                        child: Text(
                          'VELLA LEARNING LAB',
                          style: AppTextStyles.headingSmall.copyWith(
                            color: Colors.white,
                            fontSize: 9,
                            letterSpacing: 1.2,
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                      Text(
                        'Knowledge\nSaves Lives',
                        style: AppTextStyles.headingLarge.copyWith(
                          fontSize: 28,
                          height: 1.04,
                          color: Colors.white,
                        ),
                      ),
                      const SizedBox(height: 9),
                      Text(
                        'Explore blood science, donation, and the care behind every unit.',
                        style: AppTextStyles.body.copyWith(
                          fontSize: 12,
                          color: Colors.white.withValues(alpha: .88),
                          height: 1.45,
                        ),
                      ),
                    ],
                  ),
                ),
                const Expanded(flex: 3, child: SizedBox(height: 150)),
              ],
            ),
            const SizedBox(height: 14),
            const _CommunityImpactBadge(),
          ],
        ),
      ],
    ),
  );
}

class _HeroBokeh extends StatelessWidget {
  const _HeroBokeh({required this.animation});
  final Animation<double> animation;

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: animation,
    builder: (context, _) {
      double progress(double phase) => (animation.value + phase) % 1;
      double verticalPosition(double value) => .8 - value * 1.6;
      double fade(double value) => Curves.easeInOut.transform(
        (value < .12
                ? value / .12
                : value > .88
                ? (1 - value) / .12
                : 1)
            .clamp(0.0, 1.0)
            .toDouble(),
      );
      return Stack(
        clipBehavior: Clip.hardEdge,
        children: [
          _BokehOrb(
            alignment: Alignment(.92, verticalPosition(progress(0))),
            size: 150,
            blur: 24,
            color: const Color(0xFFFFC1C9).withValues(alpha: .15),
            opacity: fade(progress(0)),
          ),
          _BokehOrb(
            alignment: Alignment(.72, verticalPosition(progress(.25))),
            size: 100,
            blur: 19,
            color: const Color(0xFFFFE5E8).withValues(alpha: .13),
            opacity: fade(progress(.25)),
          ),
          _BokehOrb(
            alignment: Alignment(.96, verticalPosition(progress(.5))),
            size: 130,
            blur: 27,
            color: const Color(0xFFFF9DAC).withValues(alpha: .14),
            opacity: fade(progress(.5)),
          ),
          _BokehOrb(
            alignment: Alignment(.54, verticalPosition(progress(.75))),
            size: 68,
            blur: 18,
            color: const Color(0xFFFFE5E8).withValues(alpha: .12),
            opacity: fade(progress(.75)),
          ),
        ],
      );
    },
  );
}

class _BokehOrb extends StatelessWidget {
  const _BokehOrb({
    required this.alignment,
    required this.size,
    required this.blur,
    required this.color,
    required this.opacity,
  });
  final Alignment alignment;
  final double size, blur, opacity;
  final Color color;

  @override
  Widget build(BuildContext context) => Align(
    alignment: alignment,
    child: Opacity(
      opacity: opacity,
      child: ImageFiltered(
        imageFilter: ui.ImageFilter.blur(sigmaX: blur, sigmaY: blur),
        child: Container(
          width: size,
          height: size,
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        ),
      ),
    ),
  );
}

class _CommunityImpactBadge extends StatelessWidget {
  const _CommunityImpactBadge();

  static const int _sampleImpact = 12450;

  String _formatCount(int value) {
    final digits = value.toString();
    final output = StringBuffer();
    for (var i = 0; i < digits.length; i++) {
      if (i > 0 && (digits.length - i) % 3 == 0) output.write(',');
      output.write(digits[i]);
    }
    return output.toString();
  }

  @override
  Widget build(BuildContext context) => Semantics(
    label: '$_sampleImpact lives helped through blood donations',
    child: Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: .16),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Colors.white.withValues(alpha: .3)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF650A20).withValues(alpha: .2),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: .16),
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.bloodtype_rounded,
              color: Colors.white,
              size: 22,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'COMMUNITY IMPACT',
                  style: AppTextStyles.headingSmall.copyWith(
                    color: Colors.white.withValues(alpha: .78),
                    fontSize: 9,
                    letterSpacing: 1.1,
                  ),
                ),
                const SizedBox(height: 3),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    TweenAnimationBuilder<double>(
                      tween: Tween<double>(
                        begin: 0,
                        end: _sampleImpact.toDouble(),
                      ),
                      duration: MediaQuery.disableAnimationsOf(context)
                          ? Duration.zero
                          : const Duration(seconds: 3),
                      curve: Curves.easeOutCubic,
                      builder: (context, value, _) => Text(
                        _formatCount(value.round()),
                        style: AppTextStyles.headingSmall.copyWith(
                          color: Colors.white,
                          fontSize: 23,
                          fontWeight: FontWeight.w800,
                          height: 1,
                        ),
                      ),
                    ),
                    const SizedBox(width: 7),
                    Text(
                      'lives helped',
                      style: AppTextStyles.body.copyWith(
                        color: Colors.white,
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
                Text(
                  'through blood donations',
                  style: AppTextStyles.body.copyWith(
                    color: Colors.white.withValues(alpha: .76),
                    fontSize: 9,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}

class _HeroAction extends StatelessWidget {
  const _HeroAction({required this.icon, required this.onTap, this.badge});
  final IconData icon;
  final VoidCallback onTap;
  final int? badge;
  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    child: InkWell(
      onTap: onTap,
      customBorder: const CircleBorder(),
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: .15),
              shape: BoxShape.circle,
              border: Border.all(color: Colors.white.withValues(alpha: .2)),
            ),
            child: Icon(icon, color: Colors.white, size: 18),
          ),
          if (badge != null && badge! > 0)
            Positioned(
              top: -2,
              right: -2,
              child: Container(
                width: 15,
                height: 15,
                alignment: Alignment.center,
                decoration: const BoxDecoration(
                  color: Colors.white,
                  shape: BoxShape.circle,
                ),
                child: Text(
                  '$badge',
                  style: const TextStyle(
                    color: AppColors.accent_color,
                    fontSize: 8,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ),
        ],
      ),
    ),
  );
}
