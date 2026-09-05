// lib/widgets/history/no_donation_history_screen.dart
//
// Ang "No Donation History Yet" empty-state screen — hiwalay na file na
// ito mula sa `donation_history_screen.dart` (yung may buong year-
// timeline). Ipinapakita ito para sa mga estadong wala pang aktwal na
// naitalang donation:
//   - rejected
//   - incompleteProfile
//   - pendingVerification
//   - verifiedFirstTime
//
// Ang desisyon kung alin sa dalawang screen (ito o ang buong
// `DonationHistoryScreen` na may timeline) ang dapat ipakita ay ginagawa
// sa `donation_history_launcher.dart` — huwag munang tawagin ito
// direkta, gamitin ang `openDonationHistory()` helper na doon.
//
// 🎬 ANIMATION:
//   - "Breathing" na pulse animation sa loob ng malaking rounded-square
//     na icon container (scale 1.0 -> 1.05 -> 1.0, tuloy-tuloy/looping),
//     gamit ang `assets/images/no_donation_history.png`.
//   - Staggered slide-up + fade entrance ng bawat elemento (badge, icon,
//     title, description, buttons) sa sandaling mabuksan ang screen na
//     ito.
//
// 🔗 MGA BUTTON:
//   - "Join a Donation Drive" -> `onJoinDrive` kung ibinigay ng
//     tumatawag; kung wala, i-popped na lang ang screen na ito.
//   - "View Active Requests"  -> `onViewRequests`, parehong fallback.
//   Ang mga tumatawag (DashboardHomeScreen, ProfileScreen) ay dapat
//   magbigay ng callback na: (1) i-pop muna ang screen na ito, tapos
//   (2) tawagin ang `onNavigateToTab` papunta sa tamang tab (2 para sa
//   Donation, 1 para sa Request) — para manatiling buo/nakikita ang
//   bottom navigation bar sa halip na basta mag-push ng bagong screen sa
//   ibabaw nito.

import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';

class NoDonationHistoryScreen extends StatefulWidget {
  /// Tinatawag kapag pinindot ang "Join a Donation Drive". Dapat
  /// i-pop muna ng caller ang screen na ito bago tumawag sa
  /// `onNavigateToTab` (index 2), para manatiling buo ang bottom nav.
  final VoidCallback? onJoinDrive;

  /// Tinatawag kapag pinindot ang "View Active Requests". Parehong
  /// paraan: i-pop muna, tapos `onNavigateToTab` (index 1).
  final VoidCallback? onViewRequests;

  const NoDonationHistoryScreen({
    super.key,
    this.onJoinDrive,
    this.onViewRequests,
  });

  @override
  State<NoDonationHistoryScreen> createState() =>
      _NoDonationHistoryScreenState();
}

class _NoDonationHistoryScreenState extends State<NoDonationHistoryScreen>
    with TickerProviderStateMixin {
  // Entrance animation (isang beses lang tumatakbo pagkabukas ng screen).
  late final AnimationController _entranceController;

  // "Breathing" na pulse animation — tuloy-tuloy/looping habang naka-
  // display ang screen na ito.
  late final AnimationController _breatheController;

  @override
  void initState() {
    super.initState();

    _entranceController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    )..forward();

    _breatheController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1800),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _entranceController.dispose();
    _breatheController.dispose();
    super.dispose();
  }

  void _handleJoinDrive() {
    if (widget.onJoinDrive != null) {
      widget.onJoinDrive!();
    } else {
      Navigator.of(context).pop();
    }
  }

  void _handleViewRequests() {
    if (widget.onViewRequests != null) {
      widget.onViewRequests!();
    } else {
      Navigator.of(context).pop();
    }
  }

  /// Reusable na fade + slide-up wrapper, batay sa `_entranceController`
  /// at ang `Interval` na "window" nito — parehong pattern na ginamit na
  /// sa `_staggeredSection` ng DonationScreen/RequestScreen.
  Widget _staggered({
    required double start,
    required double end,
    double slideDistance = 0.08,
    required Widget child,
  }) {
    final animation = CurvedAnimation(
      parent: _entranceController,
      curve: Interval(start, end, curve: Curves.easeOutCubic),
    );
    return FadeTransition(
      opacity: animation,
      child: SlideTransition(
        position: Tween<Offset>(
          begin: Offset(0, slideDistance),
          end: Offset.zero,
        ).animate(animation),
        child: child,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        foregroundColor: AppColors.textPrimary,
        elevation: 0,
        centerTitle: true,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: Text(
          'Donation History',
          style: AppTextStyles.headingSmall.copyWith(fontSize: 17),
        ),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(24, 12, 24, 32),
          child: Column(
            children: [
              const SizedBox(height: 12),

              // "Breathing" na icon container.
              _staggered(
                start: 0.0,
                end: 0.5,
                slideDistance: 0.05,
                child: AnimatedBuilder(
                  animation: _breatheController,
                  builder: (context, child) {
                    final scale = 1.0 + (_breatheController.value * 0.05);
                    return Transform.scale(scale: scale, child: child);
                  },
                  child: Container(
                    width: 180,
                    height: 180,
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFF1F1),
                      borderRadius: BorderRadius.circular(40),
                    ),
                    padding: const EdgeInsets.all(28),
                    child: Image.asset(
                      'assets/images/no_donation_history.png',
                      fit: BoxFit.contain,
                      errorBuilder: (_, _, _) => const Icon(
                        Icons.assignment_late_outlined,
                        size: 72,
                        color: AppColors.accent_color,
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 24),

              _staggered(
                start: 0.15,
                end: 0.6,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 14, vertical: 6),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFE9E9),
                    borderRadius: BorderRadius.circular(100),
                  ),
                  child: const Text(
                    '• NO HISTORY YET',
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: AppColors.accent_color,
                      letterSpacing: 0.3,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 18),

              _staggered(
                start: 0.25,
                end: 0.7,
                child: const Text(
                  'Your history will\nappear here.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 24,
                    height: 1.25,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF101828),
                  ),
                ),
              ),
              const SizedBox(height: 12),

              _staggered(
                start: 0.32,
                end: 0.75,
                child: const Text(
                  'Once you complete a donation, join a drive, or respond '
                  'to a blood request, your activity will be recorded here.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 13,
                    height: 1.5,
                    color: Color(0xFF667085),
                  ),
                ),
              ),
              const SizedBox(height: 32),

              // "Join a Donation Drive" -> Donation tab.
              _staggered(
                start: 0.45,
                end: 0.85,
                child: SizedBox(
                  width: double.infinity,
                  height: 52,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: AppColors.accentLinearGradient,
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Material(
                      color: Colors.transparent,
                      child: InkWell(
                        borderRadius: BorderRadius.circular(16),
                        onTap: _handleJoinDrive,
                        child: const Center(
                          child: Text(
                            'Join a Donation Drive',
                            style: TextStyle(
                              fontFamily: 'GoogleSans',
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 12),

              // "View Active Requests" -> Request tab.
              _staggered(
                start: 0.52,
                end: 0.9,
                child: SizedBox(
                  width: double.infinity,
                  height: 52,
                  child: OutlinedButton(
                    onPressed: _handleViewRequests,
                    style: OutlinedButton.styleFrom(
                      side: const BorderSide(color: Color(0xFFE4E7EC)),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                    child: const Text(
                      'View Active Requests',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF344054),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}