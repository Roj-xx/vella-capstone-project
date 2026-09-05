import 'dart:math';
import 'package:flutter/material.dart';

import '../core/theme/theme.dart';
import '../services/user_session.dart';
import '../widgets/sidemenu/app_side_menu.dart';
import '../widgets/notification/notification_screen.dart';
import '../services/notification_center.dart';

/// Ang "Learn" tab — kasalukuyang "Coming Soon" placeholder pa lang
/// (wala pang aktwal na lesson content), pero buong-buo na ang disenyo
/// at mga animation nito:
///
///   - May sariling CUSTOM HEADER (logo, "Learn" title, notification
///     bell na may badge, hamburger menu) — kaparehong pattern ng ibang
///     screen sa app (Home/Profile), sa halip na basta generic AppBar.
///
///   - ENTRANCE ANIMATION: fade + bahagyang slide-up, staggered isa-isa
///     (hero illustration -> "COMING SOON" pill -> title -> description
///     -> divider -> footer text).
///
///   - Dalawang TULOY-TULOY (looping) na animation sa loob ng hero
///     illustration:
///       1. "Tibok-tibok" (heartbeat pulse) — ang `learn_blood_icon.png`
///          ay bahagyang lumalaki-liit.
///       2. "Twinkle twinkle" na mga bituin sa paligid ng drop.
class LearnScreen extends StatefulWidget {
  const LearnScreen({super.key});

  @override
  State<LearnScreen> createState() => _LearnScreenState();
}

class _LearnScreenState extends State<LearnScreen>
    with TickerProviderStateMixin {
  late VellaUser _user;

  // Entrance animation (fade + slide-up, staggered)
  late final AnimationController _entranceController;

  // Looping controller para sa "heartbeat" pulse ng drop icon.
  late final AnimationController _heartbeatController;
  late final Animation<double> _heartbeatScale;

  // Looping controller para sa "twinkle" ng mga bituin sa paligid ng drop.
  late final AnimationController _twinkleController;

  static const List<_StarSpec> _stars = [
    _StarSpec(dx: -0.72, dy: -0.6, size: 15, phase: 0.0),
    _StarSpec(dx: 0.7, dy: -0.68, size: 10, phase: 0.35),
    _StarSpec(dx: 0.8, dy: 0.55, size: 12, phase: 0.6),
    _StarSpec(dx: -0.8, dy: 0.62, size: 9, phase: 0.85),
  ];

  @override
  void initState() {
    super.initState();
    final session = UserSession();
    _user = session.currentUser ?? session.defaultMockUser;

    _entranceController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    )..forward();

    _heartbeatController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1800),
    )..repeat();

    // "Lub-dub" na sequence para sa tibok ng puso
    _heartbeatScale = TweenSequence<double>([
      TweenSequenceItem(
        tween: Tween(begin: 1.0, end: 1.14).chain(CurveTween(curve: Curves.easeOut)),
        weight: 8,
      ),
      TweenSequenceItem(
        tween: Tween(begin: 1.14, end: 1.0).chain(CurveTween(curve: Curves.easeIn)),
        weight: 8,
      ),
      TweenSequenceItem(
        tween: Tween(begin: 1.0, end: 1.08).chain(CurveTween(curve: Curves.easeOut)),
        weight: 6,
      ),
      TweenSequenceItem(
        tween: Tween(begin: 1.08, end: 1.0).chain(CurveTween(curve: Curves.easeIn)),
        weight: 8,
      ),
      TweenSequenceItem(tween: ConstantTween(1.0), weight: 70),
    ]).animate(_heartbeatController);

    _twinkleController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2600),
    )..repeat();
  }

  @override
  void dispose() {
    _entranceController.dispose();
    _heartbeatController.dispose();
    _twinkleController.dispose();
    super.dispose();
  }

  double _twinkleOpacity(double t, double phase) {
    final v = (sin(2 * pi * (t + phase)) + 1) / 2;
    return 0.25 + v * 0.75;
  }

  double _twinkleScale(double t, double phase) {
    final v = (sin(2 * pi * (t + phase)) + 1) / 2;
    return 0.7 + v * 0.5;
  }

  /// 🍔 Tamang function call para sa App Side Menu na may kailangang donor values
  void _openSideMenu() {
    showAppSideMenu(
      context: context,
      name: _user.name,
      donorId: _user.displayDonorId,
      bloodType: _user.bloodType,
      donorType: _user.donorType,
      status: UserSession().donorStatus,
      imageUrl: _user.imageUrl,
    );
  }

  void _openNotifications() {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (context) => const NotificationScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Column(
          children: [
            _buildHeader(),
            Expanded(
              child: Center(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 12),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      _FadeSlideIn(
                        controller: _entranceController,
                        interval: const Interval(0.0, 0.55, curve: Curves.easeOutCubic),
                        offsetY: 22,
                        child: _buildHeroIllustration(),
                      ),
                      const SizedBox(height: 28),
                      _FadeSlideIn(
                        controller: _entranceController,
                        interval: const Interval(0.35, 0.65, curve: Curves.easeOut),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFFE3E6),
                            borderRadius: BorderRadius.circular(100),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                width: 6,
                                height: 6,
                                decoration: const BoxDecoration(
                                  color: AppColors.accent_color,
                                  shape: BoxShape.circle,
                                ),
                              ),
                              const SizedBox(width: 6),
                              const Text(
                                'COMING SOON',
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.accent_color,
                                  letterSpacing: 0.4,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 18),
                      _FadeSlideIn(
                        controller: _entranceController,
                        interval: const Interval(0.45, 0.75, curve: Curves.easeOut),
                        child: const Text(
                          'Learn & Discover',
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                            color: Color(0xFF101828),
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),
                      _FadeSlideIn(
                        controller: _entranceController,
                        interval: const Interval(0.5, 0.8, curve: Curves.easeOut),
                        child: const Text(
                          "We're preparing helpful resources and educational "
                          'content to support your blood donation journey.',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: 13,
                            height: 1.5,
                            color: Color(0xFF667085),
                          ),
                        ),
                      ),
                      const SizedBox(height: 22),
                      _FadeSlideIn(
                        controller: _entranceController,
                        interval: const Interval(0.6, 0.9, curve: Curves.easeOut),
                        child: Container(
                          width: 60,
                          height: 1,
                          color: const Color(0xFFEAECF0),
                        ),
                      ),
                      const SizedBox(height: 16),
                      _FadeSlideIn(
                        controller: _entranceController,
                        interval: const Interval(0.7, 1.0, curve: Curves.easeOut),
                        child: const Text(
                          'Stay tuned for something helpful.',
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: 11.5,
                            color: Color(0xFF98A2B3),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 4),
      child: Row(
        children: [
          ClipOval(
            child: Image.asset(
              'assets/images/vella_logo_red.png',
              width: 34,
              height: 34,
              fit: BoxFit.contain,
              errorBuilder: (context, error, stackTrace) => Container(
                width: 34,
                height: 34,
                decoration: const BoxDecoration(
                  color: AppColors.accent_color,
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.favorite, color: Colors.white, size: 18),
              ),
            ),
          ),
          Expanded(
            child: Center(
              child: Text(
                'Learn',
                style: AppTextStyles.headingSmall.copyWith(fontSize: 17),
              ),
            ),
          ),
          ListenableBuilder(
            listenable: NotificationCenter.instance,
            builder: (context, _) => _circleIcon(
              icon: Icons.notifications_none_rounded,
              badgeCount: NotificationCenter.instance.unreadCount,
              onTap: _openNotifications,
            ),
          ),
          const SizedBox(width: 10),
          _circleIcon(
            icon: Icons.menu_rounded,
            onTap: _openSideMenu,
          ),
        ],
      ),
    );
  }

  Widget _circleIcon({
    required IconData icon,
    required VoidCallback onTap,
    int? badgeCount,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
              color: Color(0xFFF2F4F7),
            ),
            child: Icon(icon, color: const Color(0xFF475467), size: 19),
          ),
          if (badgeCount != null && badgeCount > 0)
            Positioned(
              top: -2,
              right: -2,
              child: Container(
                padding: const EdgeInsets.all(4),
                decoration: const BoxDecoration(
                  color: Color(0xFFD92D20),
                  shape: BoxShape.circle,
                ),
                constraints: const BoxConstraints(minWidth: 17, minHeight: 17),
                child: Text(
                  '$badgeCount',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 9.5,
                    fontWeight: FontWeight.w800,
                    color: Colors.white,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildHeroIllustration() {
    return AnimatedBuilder(
      animation: Listenable.merge([_heartbeatController, _twinkleController]),
      builder: (context, _) {
        final t = _twinkleController.value;
        return Container(
          width: 210,
          height: 210,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(48),
            gradient: const LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [Color(0xFFFFF1F1), Color(0xFFFFE6E9)],
            ),
          ),
          child: Stack(
            alignment: Alignment.center,
            clipBehavior: Clip.none,
            children: [
              for (final star in _stars)
                Align(
                  alignment: Alignment(star.dx, star.dy),
                  child: Opacity(
                    opacity: _twinkleOpacity(t, star.phase),
                    child: Transform.scale(
                      scale: _twinkleScale(t, star.phase),
                      child: Icon(
                        Icons.auto_awesome_rounded,
                        size: star.size,
                        color: const Color(0xFFFDB0B8),
                      ),
                    ),
                  ),
                ),
              Transform.scale(
                scale: _heartbeatScale.value,
                child: Image.asset(
                  'assets/images/learn_blood_icon.png',
                  width: 118,
                  height: 118,
                  fit: BoxFit.contain,
                  errorBuilder: (context, error, stackTrace) => Icon(
                    Icons.water_drop_outlined,
                    size: 90,
                    color: AppColors.accent_color,
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _StarSpec {
  final double dx;
  final double dy;
  final double size;
  final double phase;

  const _StarSpec({
    required this.dx,
    required this.dy,
    required this.size,
    required this.phase,
  });
}

class _FadeSlideIn extends StatelessWidget {
  final AnimationController controller;
  final Interval interval;
  final double offsetY;
  final Widget child;

  const _FadeSlideIn({
    required this.controller,
    required this.interval,
    required this.child,
    this.offsetY = 16,
  });

  @override
  Widget build(BuildContext context) {
    final animation = CurvedAnimation(parent: controller, curve: interval);
    return AnimatedBuilder(
      animation: animation,
      builder: (context, _) {
        final v = animation.value.clamp(0.0, 1.0);
        return Opacity(
          opacity: v,
          child: Transform.translate(
            offset: Offset(0, (1 - v) * offsetY),
            child: child,
          ),
        );
      },
    );
  }
}