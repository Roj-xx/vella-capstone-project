import 'dart:async';
import 'dart:ui';
import 'package:flutter/material.dart';

// Global Theme and Shared Widgets Imports
import 'package:vella_mobileapp/core/theme/theme.dart';
import 'package:vella_mobileapp/core/models/rewards_models.dart';
import 'package:vella_mobileapp/core/modals/eligibility_details_modal.dart';
import 'package:vella_mobileapp/core/utils/app_snackbar.dart';
import 'package:vella_mobileapp/services/rewards_service.dart';

// Explicit package imports to prevent compilation path analyzer errors
import 'package:vella_mobileapp/screens/confirm_birthdate_screen.dart';
import 'package:vella_mobileapp/screens/donation_screen.dart';
import 'package:vella_mobileapp/screens/profile_screen.dart';
import 'package:vella_mobileapp/screens/request_screen.dart';
import 'package:vella_mobileapp/screens/learn_screen.dart';
import 'package:vella_mobileapp/screens/rewards_screen.dart';
import 'package:vella_mobileapp/screens/levels_screen.dart';
import 'package:vella_mobileapp/widgets/notification/notification_screen.dart';
import 'package:vella_mobileapp/services/notification_center.dart';
import 'package:vella_mobileapp/services/user_session.dart';
import 'package:vella_mobileapp/widgets/history/donation_history_launcher.dart';
import 'package:vella_mobileapp/widgets/profile/donor_card_launcher.dart';
import 'package:vella_mobileapp/widgets/profile/donor_status.dart';
import 'package:vella_mobileapp/widgets/view_application/view_application.dart';
import 'package:vella_mobileapp/screens/edit_profile_screen.dart';
import 'package:vella_mobileapp/services/api_client.dart';
import 'package:vella_mobileapp/services/auth_service.dart';
import 'package:vella_mobileapp/widgets/rewards/rewards_snapshot_card.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:vella_mobileapp/services/level_seen_store.dart';
import 'package:vella_mobileapp/widgets/levels/level_up_dialog.dart';
import 'package:vella_mobileapp/widgets/rewards/points_history_section.dart';
import 'package:vella_mobileapp/widgets/rewards/rewards_preview_data.dart';
import 'package:vella_mobileapp/widgets/rewards/rewards_level_timeline.dart';
import 'package:vella_mobileapp/widgets/home/home_learn_overview.dart';

// Liquid glass navbar import
import 'package:vella_mobileapp/widgets/navigation/liquid_glass_navbar.dart';

class DashboardNavBar {
  const DashboardNavBar._();

  static const double extraBreathingRoom = 20;

  static double clearance(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);
    final navHeight = LiquidGlassNavBar.heightForWidth(mediaQuery.size.width);
    final safeAreaBottom = mediaQuery.viewPadding.bottom;
    final obstruction = navHeight > safeAreaBottom ? navHeight : safeAreaBottom;
    return obstruction + extraBreathingRoom;
  }
}

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  int _selectedIndex = 0;

  late final List<Widget> _pages;

  @override
  void initState() {
    super.initState();
    _pages = [
      DashboardHomeScreen(onNavigateToTab: _onTap),
      const RequestScreen(),
      const DonationScreen(),
      const LearnScreen(),
      ProfileScreen(onNavigateToTab: _onTap),
    ];
    // Imported donors with a placeholder birthdate must confirm it (covers
    // right after linking and any later login).
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) ConfirmBirthdateScreen.showIfNeeded(context);
    });
  }

  void _onTap(int index) {
    setState(() {
      _selectedIndex = index;
    });
  }

  Widget _buildBody() {
    return KeyedSubtree(
      key: ValueKey<int>(_selectedIndex),
      child: _pages[_selectedIndex],
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      extendBody: true,
      body: AnimatedSwitcher(
        duration: const Duration(milliseconds: 280),
        switchInCurve: Curves.easeIn,
        switchOutCurve: Curves.easeOut,
        transitionBuilder: (child, animation) {
          return FadeTransition(opacity: animation, child: child);
        },
        child: _buildBody(),
      ),
      bottomNavigationBar: LiquidGlassNavBar(
        selectedIndex: _selectedIndex,
        onTap: _onTap,
      ),
    );
  }
}

const LinearGradient _dashboardHeaderGradient = LinearGradient(
  begin: Alignment.topLeft,
  end: Alignment.bottomRight,
  colors: [
    Color(0xFF1E0000),
    Color(0xFF5A000C),
    Color(0xFFA8001A),
    Color(0xFFC80017),
    Color(0xFFD4102A),
  ],
  stops: [0.0, 0.30, 0.62, 0.85, 1.0],
);

class DashboardHomeScreen extends StatefulWidget {
  final ValueChanged<int>? onNavigateToTab;

  const DashboardHomeScreen({super.key, this.onNavigateToTab});

  @override
  State<DashboardHomeScreen> createState() => _DashboardHomeScreenState();
}

class _DashboardHomeScreenState extends State<DashboardHomeScreen>
    with TickerProviderStateMixin {
  late VellaUser _user;
  double _scale = 1.0;

  double _s(double value) => value * _scale;

  static bool _hasShownInitialLoad = false;

  bool _isLoading = true;
  Timer? _loadingTimer;
  late final AnimationController _shimmerController;
  late final AnimationController _circlesController;

  late final AnimationController _entranceController;

  bool _showMoreActions = false;

  final GlobalKey _searchAnchorKey = GlobalKey();
  OverlayEntry? _searchOverlayEntry;

  late DonorStatus _donorStatus;

  String get _displayDonorType => _donorStatus == DonorStatus.verifiedFirstTime
      ? 'First-Time'
      : _user.donorType;

  final ApiClient _apiClient = ApiClient();

  int _totalDonations = 0;
  int _drivesJoinedCount = 0;
  int _requestsRespondedCount = 0;

  /// Petsa kung kailan muling magiging eligible — 3 buwan pagkatapos ng
  /// huling donasyon (kinukwenta sa lastDonationDate, walang field sa DB).
  DateTime? get _nextEligibleDate =>
      nextEligibleDateFrom(_user.lastDonationDate);

  int get _daysUntilEligible {
    final next = _nextEligibleDate;
    if (next == null) return 0;
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final diff = next.difference(today).inDays;
    return diff < 0 ? 0 : diff;
  }

  @override
  void initState() {
    super.initState();
    final session = UserSession();
    _user = session.currentUser!;
    _donorStatus = session.donorStatus;

    _shimmerController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat();

    _circlesController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 8600),
    )..repeat();

    _entranceController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    );

    // On revisits the content renders instantly from the cached session —
    // never re-show the loading skeleton / shimmer.
    if (_hasShownInitialLoad) {
      _isLoading = false;
    }

    _loadStats();
    _loadRewards();
    RewardsService.current.addListener(_checkLevelUp);
    _checkLevelUp(); // Rewards may already be loaded from an earlier screen.

    // Safety net: if the stats request stalls (slow/hung network), never
    // strand the user on the loading skeleton forever.
    _loadingTimer = Timer(const Duration(seconds: 12), () {
      _finishLoading();
    });
  }

  /// Ends the loading state once the actual data has arrived and plays the
  /// entrance animation (from scratch only on the first cold load).
  void _finishLoading() {
    if (!mounted) return;

    setState(() {
      _isLoading = false;
    });

    if (_hasShownInitialLoad) {
      _entranceController.forward();
    } else {
      _hasShownInitialLoad = true;
      _entranceController.forward(from: 0);
    }
  }

  bool _levelUpBusy = false;

  // Shows the level-up pop-up once per new level, even when the donor leveled
  // up while away. The first run only records the current level.
  Future<void> _checkLevelUp() async {
    final me = RewardsService.current.value;
    final owner = FirebaseAuth.instance.currentUser?.uid;
    if (me == null || owner == null || _levelUpBusy) return;
    _levelUpBusy = true;
    try {
      final level = me.overview.currentLevel;
      final seen = await LevelSeenStore.lastSeen(owner);
      if (seen != null && level <= seen) return;
      // Only on top of this screen; otherwise it shows on the next visit.
      if (seen != null && (!mounted || !(ModalRoute.of(context)?.isCurrent ?? false))) {
        return;
      }
      await LevelSeenStore.markSeen(owner, level);
      if (seen == null || !mounted) return;
      final viewLevels = await showLevelUpDialog(context, level: level);
      if (viewLevels == true && mounted) _openLevels(me.snapshot);
    } finally {
      _levelUpBusy = false;
    }
  }

  @override
  void dispose() {
    RewardsService.current.removeListener(_checkLevelUp);
    _loadingTimer?.cancel();
    _shimmerController.dispose();
    _circlesController.dispose();
    _entranceController.dispose();
    _searchOverlayEntry?.remove();
    super.dispose();
  }

  Future<void> _loadRewards() async {
    try {
      if (!await AuthService.isSignedIn()) return;
      await RewardsService().load();
      if (mounted) setState(() {});
    } catch (e) {
      debugPrint('Failed to load rewards: $e');
    }
  }

  // Shown until the donor's rewards load (no sample numbers).
  static const RewardsSnapshotData _noRewardsYet = (
    level: 1,
    xp: 0,
    levelStartXp: 0,
    nextLevelXp: 100,
    xpToNextLevel: 100,
    milestone: (name: 'Gallooner', verifiedDonations: 0, targetDonations: 8),
  );

  Future<void> _loadStats() async {
    try {
      if (!await AuthService.isSignedIn()) return;

      final response = await _apiClient.get('/users/me/stats');
      final data = response['data'] as Map<String, dynamic>? ?? {};

      if (!mounted) return;
      setState(() {
        _totalDonations = (data['totalDonations'] as num?)?.toInt() ?? 0;
        _drivesJoinedCount = (data['drivesJoined'] as num?)?.toInt() ?? 0;
        _requestsRespondedCount =
            (data['requestsResponded'] as num?)?.toInt() ?? 0;
      });
    } catch (e) {
      debugPrint('Failed to load activity stats: $e');
    } finally {
      _finishLoading();
    }
  }

  // The Rewards screen loads the donor's live rewards itself.
  void _openRewards() {
    Navigator.of(context).push<void>(
      MaterialPageRoute(
        builder: (_) => const RewardsScreen(),
      ),
    );
  }

  // Straight to the Rewards referral page (code, share and progress).
  Future<void> _openReferral() async {
    if (RewardsService.current.value == null) {
      try {
        await RewardsService().load();
      } catch (_) {
        // Falls back to the empty referral page; Rewards reloads it later.
      }
    }
    if (!mounted) return;
    final entry = RewardsPreviewData.points.firstWhere(
      (item) => item.art == PreviewArtwork.referral,
    );
    Navigator.of(context).push<void>(
      MaterialPageRoute(builder: (_) => PointsHistorySection(entry: entry)),
    );
  }

  void _openLevels(RewardsSnapshotData overview) {
    Navigator.of(context).push<void>(
      MaterialPageRoute(builder: (_) => LevelsScreen(totalXp: overview.xp)),
    );
  }

  String _monthName(int month) {
    const names = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];
    return names[month - 1];
  }

  Widget _staggerFade(int index, Widget child) {
    if (MediaQuery.disableAnimationsOf(context)) return child;
    final double start = (index * 0.11).clamp(0.0, 0.66);
    final double end = (start + 0.65).clamp(0.0, 1.0);
    final CurvedAnimation animation = CurvedAnimation(
      parent: _entranceController,
      curve: Interval(start, end, curve: Curves.easeOutCubic),
    );
    return AnimatedBuilder(
      animation: animation,
      child: child,
      builder: (context, cachedChild) {
        return Opacity(
          opacity: animation.value.clamp(0.0, 1.0),
          child: Transform.translate(
            offset: Offset(0, 26 * (1 - animation.value)),
            child: cachedChild,
          ),
        );
      },
    );
  }

  Widget _headerSlideDown(Widget child) {
    final CurvedAnimation animation = CurvedAnimation(
      parent: _entranceController,
      curve: const Interval(0.0, 0.8, curve: Curves.easeOutQuint),
    );
    return AnimatedBuilder(
      animation: animation,
      child: child,
      builder: (context, cachedChild) {
        return Opacity(
          opacity: animation.value.clamp(0.0, 1.0),
          child: Transform.translate(
            offset: Offset(0, -70 * (1 - animation.value)),
            child: cachedChild,
          ),
        );
      },
    );
  }

  void _showComingSoon(String featureName) {
    showAppSnackBar(context, message: '$featureName feature coming soon!');
  }

  void _openNotifications() {
    Navigator.of(context).push(
      PageRouteBuilder(
        pageBuilder: (context, animation, secondaryAnimation) =>
            NotificationScreen(
              onNotificationAction: (route, notificationId) {
                if (route == '/donation-drives') {
                  widget.onNavigateToTab?.call(2);
                } else if (route == '/blood-requests') {
                  widget.onNavigateToTab?.call(1);
                } else if (route == '/profile') {
                  widget.onNavigateToTab?.call(4);
                } else if (route == '/appointments') {
                  widget.onNavigateToTab?.call(2);
                } else if (route == '/rewards') {
                  _openRewards();
                } else if (route == '/learn') {
                  widget.onNavigateToTab?.call(3);
                }
              },
            ),
        transitionsBuilder: (context, animation, secondaryAnimation, child) {
          const begin = Offset(1.0, 0.0);
          const end = Offset.zero;
          const curve = Curves.easeOutCubic;
          final tween = Tween(
            begin: begin,
            end: end,
          ).chain(CurveTween(curve: curve));
          return SlideTransition(
            position: animation.drive(tween),
            child: child,
          );
        },
      ),
    );
  }

  void _onViewHistory() {
    openDonationHistory(
      context,
      status: _donorStatus,
      onJoinDrive: () {
        Navigator.of(context).pop();
        widget.onNavigateToTab?.call(2);
      },
      onViewRequests: () {
        Navigator.of(context).pop();
        widget.onNavigateToTab?.call(1);
      },
    );
  }

  void _showEligibilityDetailsModal() {
    final nextEligibleDate = _nextEligibleDate ?? DateTime.now();
    showEligibilityDetailsModal(
      context,
      nextEligibleDate: nextEligibleDate,
      daysUntilEligible: _daysUntilEligible,
      onReferDonor: () => _showComingSoon('Refer Donor'),
    );
  }

  void _toggleSearchDropdown() {
    if (_searchOverlayEntry != null) {
      final entry = _searchOverlayEntry;
      _searchOverlayEntry = null;
      entry?.remove();
      return;
    }

    final renderBox =
        _searchAnchorKey.currentContext?.findRenderObject() as RenderBox?;
    if (renderBox == null) return;
    final position = renderBox.localToGlobal(Offset.zero);
    final anchorTop = position.dy + renderBox.size.height + _s(10);

    late final OverlayEntry entry;
    entry = OverlayEntry(
      builder: (overlayContext) {
        return _SearchDropdownOverlay(
          anchorTop: anchorTop,
          onRemove: () {
            if (_searchOverlayEntry == entry) {
              _searchOverlayEntry = null;
            }
            entry.remove();
          },
          onFindDrives: () => widget.onNavigateToTab?.call(2),
          onActiveRequests: () => widget.onNavigateToTab?.call(1),
          onDonationHistory: _onViewHistory,
          onDonorCard: () => showDonorCardForStatus(
            context,
            status: _donorStatus,
            user: _user,
            displayDonorType: _displayDonorType,
            onEditProfile: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => EditProfileScreen()),
            ),
            onResubmit: () => Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => EditProfileScreen(isCorrection: true),
              ),
            ),
          ),
          onEligibility: _showEligibilityDetailsModal,
        );
      },
    );
    _searchOverlayEntry = entry;
    Overlay.of(context).insert(entry);
  }

  @override
  Widget build(BuildContext context) {
    final screenWidth = MediaQuery.of(context).size.width;
    _scale = (screenWidth / 375.0).clamp(0.80, 1.12);

    return Scaffold(
      backgroundColor: Colors.white,
      body: AnimatedSwitcher(
        duration: const Duration(milliseconds: 420),
        switchInCurve: Curves.easeOut,
        switchOutCurve: Curves.easeIn,
        transitionBuilder: (child, animation) =>
            FadeTransition(opacity: animation, child: child),
        child: _isLoading
            ? _buildSkeleton(key: const ValueKey('home_skeleton'))
            : _buildContent(key: const ValueKey('home_content')),
      ),
    );
  }

  Widget _buildContent({Key? key}) {
    final double bottomClearance = DashboardNavBar.clearance(context);
    final double bannerOverlap = _s(32);
    final rewards = RewardsService.current.value?.snapshot ?? _noRewardsYet;
    final sectionTitleStyle = TextStyle(
      fontFamily: 'GoogleSans',
      fontSize: _s(16),
      fontWeight: FontWeight.w700,
      color: const Color(0xFF101828),
    );

    return SingleChildScrollView(
      key: key,
      physics: const BouncingScrollPhysics(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Stack(
            clipBehavior: Clip.none,
            children: [
              _headerSlideDown(_buildHeader()),
              Positioned(
                left: 20,
                right: 20,
                bottom: -bannerOverlap,
                child: _headerSlideDown(_buildEligibilityBanner()),
              ),
            ],
          ),
          Padding(
            padding: EdgeInsets.fromLTRB(
              20,
              20 + bannerOverlap,
              20,
              bottomClearance,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _staggerFade(
                  2,
                  Text('My Contributions', style: sectionTitleStyle),
                ),
                const SizedBox(height: 12),
                _staggerFade(
                  3,
                  isDonationHistoryEmpty(_donorStatus)
                      ? const _ContributionsEmptyState()
                      : _buildContributionsRow(),
                ),
                const SizedBox(height: 16),
                _staggerFade(
                  4,
                  Row(
                    children: [
                      Expanded(
                        child: Text('My Rewards', style: sectionTitleStyle),
                      ),
                      Semantics(
                        label: 'See all rewards',
                        button: true,
                        onTap: () => _openRewards(),
                        child: ExcludeSemantics(
                          child: TextButton(
                            onPressed: () => _openRewards(),
                            style: TextButton.styleFrom(
                              minimumSize: const Size(44, 44),
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                              ),
                              foregroundColor: AppColors.accent_color,
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(
                                  'See all',
                                  style: AppTextStyles.headingSmall.copyWith(
                                    fontSize: 12,
                                    color: AppColors.accent_color,
                                  ),
                                ),
                                const SizedBox(width: 2),
                                const Icon(
                                  Icons.chevron_right_rounded,
                                  size: 18,
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                _staggerFade(
                  5,
                  RewardsSnapshotCard(
                    overview: rewards,
                    onOpen: () => _openRewards(),
                    animateHomeEffects: true,
                    showGallooner: false,
                  ),
                ),
                const SizedBox(height: 16),
                _staggerFade(
                  6,
                  RewardsLevelTimeline(
                    overview: rewards.toOverview(),
                    showSectionHeader: false,
                    onTap: () => _openLevels(rewards),
                  ),
                ),
                const SizedBox(height: 16),
                _staggerFade(
                  7,
                  HomeLearnOverview(
                    onOpenLearn: () => widget.onNavigateToTab?.call(3),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: _dashboardHeaderGradient,
        boxShadow: [
          BoxShadow(
            color: Color(0x29000000),
            blurRadius: 12,
            offset: Offset(0, 4),
          ),
        ],
      ),
      child: ClipRect(
        child: Stack(
          children: [
            Positioned.fill(
              child: Align(
                alignment: const Alignment(2.5, 1.5),
                child: _buildRippleCircles(),
              ),
            ),
            SafeArea(
              bottom: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 12, 20, 56),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        GestureDetector(
                          onTap: () => widget.onNavigateToTab?.call(4),
                          child: Stack(
                            children: [
                              Container(
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  border: Border.all(
                                    color: Colors.white,
                                    width: 2,
                                  ),
                                ),
                                child: ClipOval(
                                  child: Image.network(
                                    _user.imageUrl,
                                    width: _s(46),
                                    height: _s(46),
                                    fit: BoxFit.cover,
                                    errorBuilder: (_, _, _) => Container(
                                      width: _s(46),
                                      height: _s(46),
                                      color: Colors.white24,
                                      child: Icon(
                                        Icons.person,
                                        color: Colors.white,
                                        size: _s(24),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                              if (_user.isVerified)
                                Positioned(
                                  bottom: 0,
                                  right: 0,
                                  child: Container(
                                    width: _s(16),
                                    height: _s(16),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFF12B76A),
                                      shape: BoxShape.circle,
                                      border: Border.all(
                                        color: Colors.white,
                                        width: 1.5,
                                      ),
                                    ),
                                    child: Icon(
                                      Icons.check,
                                      size: _s(10),
                                      color: Colors.white,
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Welcome Back,',
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: _s(12.5),
                                  color: Colors.white70,
                                ),
                              ),
                              Text(
                                '${_user.name.split(' ').first}!',
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: _s(16),
                                  fontWeight: FontWeight.w700,
                                  color: Colors.white,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Container(
                          key: _searchAnchorKey,
                          child: _circleHeaderIcon(
                            icon: Icons.search,
                            onTap: _toggleSearchDropdown,
                          ),
                        ),
                        const SizedBox(width: 10),
                        ListenableBuilder(
                          listenable: NotificationCenter.instance,
                          builder: (context, _) => _circleHeaderIcon(
                            icon: Icons.notifications_none_rounded,
                            badgeCount: NotificationCenter.instance.unreadCount,
                            onTap: _openNotifications,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 22),
                    _staggerFade(
                      0,
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            "Be Someone's\nLifeline.",
                            style: TextStyle(
                              fontFamily: 'GoogleSans',
                              fontSize: _s(28),
                              height: 1.2,
                              fontWeight: FontWeight.w800,
                              color: Colors.white,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            'Your next donation could make a difference.',
                            style: TextStyle(
                              fontFamily: 'GoogleSans',
                              fontSize: _s(13),
                              color: Colors.white70,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 22),
                    _staggerFade(1, _buildQuickActionsRow()),
                    AnimatedSize(
                      duration: const Duration(milliseconds: 320),
                      curve: Curves.easeOutCubic,
                      alignment: Alignment.topCenter,
                      child: !_showMoreActions
                          ? const SizedBox.shrink()
                          : AnimatedSlide(
                              duration: const Duration(milliseconds: 320),
                              curve: Curves.easeOutCubic,
                              offset: _showMoreActions
                                  ? Offset.zero
                                  : const Offset(0, -0.3),
                              child: AnimatedOpacity(
                                duration: const Duration(milliseconds: 260),
                                opacity: _showMoreActions ? 1 : 0,
                                child: Padding(
                                  padding: const EdgeInsets.only(top: 14),
                                  child: _buildExtendedActionsRow(),
                                ),
                              ),
                            ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRippleCircles() {
    const double maxSize = 260;
    return SizedBox(
      width: maxSize,
      height: maxSize,
      child: Stack(
        alignment: Alignment.center,
        children: [
          _rippleRing(maxSize: maxSize, delay: 0.0),
          _rippleRing(maxSize: maxSize, delay: 0.25),
          _rippleRing(maxSize: maxSize, delay: 0.5),
          _rippleRing(maxSize: maxSize, delay: 0.75),
        ],
      ),
    );
  }

  Widget _rippleRing({required double maxSize, required double delay}) {
    return AnimatedBuilder(
      animation: _circlesController,
      builder: (context, child) {
        final t = (_circlesController.value + delay) % 1.0;
        final eased = Curves.easeOut.transform(t);
        final size = 24 + (maxSize - 24) * eased;
        final fadeIn = (t / 0.12).clamp(0.0, 1.0);
        final fadeOut = (1.0 - t).clamp(0.0, 1.0);
        final opacity = (fadeIn * fadeOut) * 0.16;
        return Container(
          width: size,
          height: size,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: Colors.white.withValues(alpha: opacity),
          ),
        );
      },
    );
  }

  Widget _circleHeaderIcon({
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
            width: _s(40),
            height: _s(40),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: RadialGradient(
                center: const Alignment(-0.3, -0.3),
                radius: 1.0,
                colors: [
                  Colors.white.withValues(alpha: 0.30),
                  Colors.white.withValues(alpha: 0.14),
                ],
              ),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.12),
                  blurRadius: 8,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Icon(icon, color: Colors.white, size: _s(20)),
          ),
          if (badgeCount != null && badgeCount > 0)
            Positioned(
              top: -2,
              right: -2,
              child: Container(
                padding: EdgeInsets.all(_s(4)),
                decoration: const BoxDecoration(
                  color: Color(0xFFFFC53D),
                  shape: BoxShape.circle,
                ),
                constraints: BoxConstraints(
                  minWidth: _s(18),
                  minHeight: _s(18),
                ),
                child: Text(
                  '$badgeCount',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: _s(10),
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF7A4B00),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildQuickActionsRow() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        _quickAction(
          icon: Icons.water_drop_outlined,
          label: 'Donate',
          onTap: () => widget.onNavigateToTab?.call(2),
        ),
        _quickAction(
          icon: Icons.notifications_outlined,
          label: 'Respond',
          onTap: () => widget.onNavigateToTab?.call(1),
        ),
        _quickAction(
          icon: Icons.school_outlined,
          label: 'Learn',
          onTap: () => widget.onNavigateToTab?.call(3),
        ),
        _quickAction(
          icon: Icons.emoji_events_outlined,
          label: 'Rewards',
          onTap: () => _openRewards(),
        ),
        _quickAction(
          icon: _showMoreActions
              ? Icons.keyboard_arrow_up_rounded
              : Icons.more_horiz_rounded,
          label: _showMoreActions ? 'Less' : 'More',
          onTap: () => setState(() => _showMoreActions = !_showMoreActions),
        ),
      ],
    );
  }

  Widget _buildExtendedActionsRow() {
    return Row(
      children: [
        _quickAction(
          icon: Icons.person_add_alt_1_outlined,
          label: 'Referral',
          onTap: _openReferral,
        ),
        const SizedBox(width: 24),
        _quickAction(
          icon: Icons.history_outlined,
          label: 'History',
          onTap: _onViewHistory,
        ),
        const SizedBox(width: 24),
        _quickAction(
          icon: Icons.badge_outlined,
          label: 'Donor Card',
          onTap: () => showDonorCardForStatus(
            context,
            status: _donorStatus,
            user: _user,
            displayDonorType: _displayDonorType,
            onEditProfile: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => EditProfileScreen()),
            ),
            onResubmit: () => Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => EditProfileScreen(isCorrection: true),
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _quickAction({
    required IconData icon,
    required String label,
    String? badgeLabel,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Column(
        children: [
          Stack(
            clipBehavior: Clip.none,
            children: [
              Container(
                width: _s(54),
                height: _s(54),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    center: const Alignment(-0.35, -0.4),
                    radius: 1.1,
                    colors: [
                      Colors.white.withValues(alpha: 0.34),
                      Colors.white.withValues(alpha: 0.12),
                    ],
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.16),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Icon(icon, color: Colors.white, size: _s(24)),
              ),
              if (badgeLabel != null)
                Positioned(
                  top: -6,
                  right: -6,
                  child: Container(
                    padding: EdgeInsets.symmetric(
                      horizontal: _s(6),
                      vertical: _s(2),
                    ),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(100),
                    ),
                    child: Text(
                      badgeLabel,
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: _s(8.5),
                        fontWeight: FontWeight.w800,
                        color: AppColors.accent_color,
                      ),
                    ),
                  ),
                ),
            ],
          ),
          SizedBox(height: _s(6)),
          Text(
            label,
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: _s(11),
              fontWeight: FontWeight.w600,
              color: Colors.white,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildEligibilityBanner() {
    late final IconData icon;
    late final Color iconColor;
    late final Color iconBg;
    late final Color borderColor;
    late final String title;
    late final Color titleColor;
    late final String buttonLabel;
    late final VoidCallback onButtonTap;
    String? plainSubtitle;
    String? formattedDate;

    switch (_donorStatus) {
      case DonorStatus.incompleteProfile:
        icon = Icons.person_outline_rounded;
        iconColor = const Color(0xFFB54708);
        iconBg = const Color(0xFFFFF3D6);
        borderColor = const Color(0xFFFED8A8);
        title = 'Complete Your Profile';
        titleColor = const Color(0xFFB54708);
        plainSubtitle = 'Complete your donor information to continue';
        buttonLabel = 'Complete Profile';
        onButtonTap = () => Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => EditProfileScreen()),
        );
        break;

      case DonorStatus.pendingVerification:
        icon = Icons.access_time_rounded;
        iconColor = const Color(0xFFB54708);
        iconBg = const Color(0xFFFFF3D6);
        borderColor = const Color(0xFFFED8A8);
        title = 'Application Under Review';
        titleColor = const Color(0xFFB54708);
        plainSubtitle = 'Your donor application is being reviewed.';
        buttonLabel = 'View Application';
        onButtonTap = () => Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => ViewApplicationScreen(user: _user)),
        );
        break;

      case DonorStatus.rejected:
        icon = Icons.warning_amber_rounded;
        iconColor = const Color(0xFFD92D20);
        iconBg = const Color(0xFFFFE0E0);
        borderColor = const Color(0xFFFFB4B4);
        title = 'Action Required';
        titleColor = const Color(0xFFD92D20);
        plainSubtitle = 'Some information needs to be corrected';
        buttonLabel = 'Review & Edit';
        onButtonTap = () => Navigator.push(
          context,
          MaterialPageRoute(
            builder: (_) => EditProfileScreen(isCorrection: true),
          ),
        );
        break;

      case DonorStatus.verifiedIneligible:
        final nextEligibleDate = _nextEligibleDate ?? DateTime.now();
        formattedDate =
            '${_monthName(nextEligibleDate.month)} ${nextEligibleDate.day}, ${nextEligibleDate.year}';
        icon = Icons.access_time_rounded;
        iconColor = const Color(0xFFB54708);
        iconBg = const Color(0xFFFFF3D6);
        borderColor = const Color(0xFFFED8A8);
        title = 'Not Yet Eligible';
        titleColor = const Color(0xFFB54708);
        buttonLabel = 'View Details';
        onButtonTap = _showEligibilityDetailsModal;
        break;

      case DonorStatus.verifiedEligible:
      case DonorStatus.verifiedFirstTime:
        icon = Icons.check_circle_outline;
        iconColor = const Color(0xFF12B76A);
        iconBg = const Color(0xFFD1FADF);
        borderColor = const Color(0xFFD1FADF);
        title = 'Eligible to Donate';
        titleColor = const Color(0xFF027A48);
        plainSubtitle = 'You are eligible to donate today.';
        buttonLabel = 'Find Drives';
        onButtonTap = () => widget.onNavigateToTab?.call(2);
        break;
    }

    return Container(
      width: double.infinity,
      height: _s(62),
      alignment: Alignment.center,
      padding: EdgeInsets.symmetric(horizontal: _s(14)),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(100),
        border: Border.all(color: borderColor),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 14,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: _s(30),
            height: _s(30),
            decoration: BoxDecoration(color: iconBg, shape: BoxShape.circle),
            child: Icon(icon, size: _s(16), color: iconColor),
          ),
          SizedBox(width: _s(10)),
          Expanded(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Text(
                    title,
                    maxLines: 1,
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: _s(13.5),
                      fontWeight: FontWeight.w700,
                      color: titleColor,
                    ),
                  ),
                ),
                SizedBox(height: _s(1)),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: formattedDate != null
                      ? Text.rich(
                          TextSpan(
                            text: 'You can donate again on ',
                            style: TextStyle(
                              fontFamily: 'GoogleSans',
                              fontSize: _s(11),
                              color: const Color(0xFF667085),
                            ),
                            children: [
                              TextSpan(
                                text: formattedDate,
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: _s(11),
                                  fontWeight: FontWeight.w800,
                                  color: const Color(0xFF344054),
                                ),
                              ),
                            ],
                          ),
                          maxLines: 1,
                        )
                      : Text(
                          plainSubtitle ?? '',
                          maxLines: 1,
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: _s(11),
                            color: const Color(0xFF667085),
                          ),
                        ),
                ),
              ],
            ),
          ),
          SizedBox(width: _s(8)),
          GestureDetector(
            onTap: onButtonTap,
            child: Container(
              padding: EdgeInsets.symmetric(
                horizontal: _s(14),
                vertical: _s(7),
              ),
              decoration: BoxDecoration(
                gradient: AppColors.accentLinearGradient,
                borderRadius: BorderRadius.circular(100),
              ),
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(
                  buttonLabel,
                  maxLines: 1,
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: _s(11.5),
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildContributionsRow() {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          flex: 5,
          child: GestureDetector(
            onTap: _onViewHistory,
            child: Container(
              height: _s(176),
              padding: EdgeInsets.all(_s(18)),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [
                    Color(0xFF690118),
                    Color(0xFF780014),
                    Color(0xFF3A000C),
                  ],
                  stops: [0.0, 0.4, 1.0],
                ),
                borderRadius: BorderRadius.circular(20),
                boxShadow: [
                  BoxShadow(
                    color: const Color(0xFF690118).withValues(alpha: 0.35),
                    blurRadius: 20,
                    offset: const Offset(0, 10),
                  ),
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.10),
                    blurRadius: 8,
                    offset: const Offset(0, 3),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Expanded(
                    child: Center(
                      child: Text(
                        '$_totalDonations',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: _s(46),
                          height: 1.0,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ),
                  SizedBox(height: _s(6)),
                  Text(
                    'Total Donations',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: _s(12.5),
                      fontWeight: FontWeight.w700,
                      color: Colors.white,
                    ),
                  ),
                  SizedBox(height: _s(4)),
                  Text(
                    'Made from Drives and Requests',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: _s(10),
                      color: Colors.white70,
                    ),
                  ),
                  SizedBox(height: _s(14)),
                  const Divider(color: Colors.white24, height: 1),
                  SizedBox(height: _s(10)),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        'View history',
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: _s(11.5),
                          fontWeight: FontWeight.w700,
                          color: Colors.white,
                        ),
                      ),
                      SizedBox(width: _s(4)),
                      Icon(
                        Icons.arrow_forward_rounded,
                        size: _s(13),
                        color: Colors.white,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          flex: 4,
          child: Column(
            children: [
              _miniStatCard(
                value: '$_drivesJoinedCount',
                label: 'Donation Drives\nJoined',
                onTap: () => widget.onNavigateToTab?.call(2),
              ),
              const SizedBox(height: 12),
              _miniStatCard(
                value: '$_requestsRespondedCount',
                label: 'Requests\nResponded',
                onTap: () => widget.onNavigateToTab?.call(1),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _miniStatCard({
    required String value,
    required String label,
    required VoidCallback onTap,
  }) {
    return Container(
      width: double.infinity,
      height: _s(82),
      padding: EdgeInsets.symmetric(horizontal: _s(14), vertical: _s(10)),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 14,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  value,
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: _s(20),
                    height: 1.05,
                    fontWeight: FontWeight.w800,
                    color: AppColors.accent_color,
                  ),
                ),
                SizedBox(height: _s(1)),
                Text(
                  label,
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: _s(10),
                    height: 1.15,
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFF667085),
                  ),
                ),
              ],
            ),
          ),
          GestureDetector(
            onTap: onTap,
            child: Container(
              width: _s(28),
              height: _s(28),
              decoration: const BoxDecoration(
                color: Color(0xFFFFEBEC),
                shape: BoxShape.circle,
              ),
              child: Icon(
                Icons.arrow_forward_rounded,
                size: _s(14),
                color: AppColors.accent_color,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSkeleton({Key? key}) {
    return SafeArea(
      key: key,
      child: SingleChildScrollView(
        physics: const NeverScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                _ShimmerBox(
                  width: 46,
                  height: 46,
                  radius: 23,
                  shimmer: _shimmerController,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _ShimmerBox(
                        width: 100,
                        height: 10,
                        radius: 4,
                        shimmer: _shimmerController,
                      ),
                      const SizedBox(height: 6),
                      _ShimmerBox(
                        width: 130,
                        height: 14,
                        radius: 4,
                        shimmer: _shimmerController,
                      ),
                    ],
                  ),
                ),
                _ShimmerBox(
                  width: 40,
                  height: 40,
                  radius: 20,
                  shimmer: _shimmerController,
                ),
                const SizedBox(width: 10),
                _ShimmerBox(
                  width: 40,
                  height: 40,
                  radius: 20,
                  shimmer: _shimmerController,
                ),
              ],
            ),
            const SizedBox(height: 22),
            _ShimmerBox(
              width: 220,
              height: 26,
              radius: 6,
              shimmer: _shimmerController,
            ),
            const SizedBox(height: 8),
            _ShimmerBox(
              width: double.infinity,
              height: 14,
              radius: 4,
              shimmer: _shimmerController,
            ),
            const SizedBox(height: 22),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: List.generate(
                5,
                (_) => Column(
                  children: [
                    _ShimmerBox(
                      width: 54,
                      height: 54,
                      radius: 27,
                      shimmer: _shimmerController,
                    ),
                    const SizedBox(height: 8),
                    _ShimmerBox(
                      width: 34,
                      height: 8,
                      radius: 4,
                      shimmer: _shimmerController,
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 26),
            _ShimmerBox(
              width: double.infinity,
              height: 60,
              radius: 100,
              shimmer: _shimmerController,
            ),
            const SizedBox(height: 24),
            _ShimmerBox(
              width: 140,
              height: 14,
              radius: 4,
              shimmer: _shimmerController,
            ),
            const SizedBox(height: 12),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  flex: 5,
                  child: _ShimmerBox(
                    width: double.infinity,
                    height: 176,
                    radius: 20,
                    shimmer: _shimmerController,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  flex: 4,
                  child: Column(
                    children: [
                      _ShimmerBox(
                        width: double.infinity,
                        height: 82,
                        radius: 18,
                        shimmer: _shimmerController,
                      ),
                      const SizedBox(height: 12),
                      _ShimmerBox(
                        width: double.infinity,
                        height: 82,
                        radius: 18,
                        shimmer: _shimmerController,
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            _ShimmerBox(
              width: double.infinity,
              height: 92,
              radius: 18,
              shimmer: _shimmerController,
            ),
            const SizedBox(height: 16),
            _ShimmerBox(
              width: double.infinity,
              height: 92,
              radius: 18,
              shimmer: _shimmerController,
            ),
          ],
        ),
      ),
    );
  }
}

class _ContributionsEmptyState extends StatefulWidget {
  const _ContributionsEmptyState();

  @override
  State<_ContributionsEmptyState> createState() =>
      _ContributionsEmptyStateState();
}

class _ContributionsEmptyStateState extends State<_ContributionsEmptyState>
    with TickerProviderStateMixin {
  late final AnimationController _breatheController;
  late final AnimationController _rippleController;

  @override
  void initState() {
    super.initState();
    _breatheController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1800),
    )..repeat(reverse: true);

    _rippleController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2600),
    )..repeat();
  }

  @override
  void dispose() {
    _breatheController.dispose();
    _rippleController.dispose();
    super.dispose();
  }

  Widget _rippleRing({required double maxSize, required double delay}) {
    return AnimatedBuilder(
      animation: _rippleController,
      builder: (context, child) {
        final t = (_rippleController.value + delay) % 1.0;
        final eased = Curves.easeOut.transform(t);
        final size = 60 + (maxSize - 60) * eased;
        final fadeIn = (t / 0.15).clamp(0.0, 1.0);
        final fadeOut = (1.0 - t).clamp(0.0, 1.0);
        final opacity = (fadeIn * fadeOut) * 0.5;
        return Container(
          width: size,
          height: size,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: const Color(0xFFFFE0E0).withValues(alpha: opacity),
          ),
        );
      },
    );
  }

  Widget _dot(int index) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 3),
      child: Container(
        width: 6,
        height: 6,
        decoration: const BoxDecoration(
          color: Color(0xFFFFC9C9),
          shape: BoxShape.circle,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(20, 28, 20, 20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFFFE0E0), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: AppColors.accent_color.withValues(alpha: 0.14),
            blurRadius: 26,
            offset: const Offset(0, 12),
          ),
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        children: [
          SizedBox(
            width: 130,
            height: 130,
            child: Stack(
              alignment: Alignment.center,
              children: [
                _rippleRing(maxSize: 130, delay: 0.0),
                _rippleRing(maxSize: 130, delay: 0.5),
                AnimatedBuilder(
                  animation: _breatheController,
                  builder: (context, child) {
                    final scale = 1.0 + (_breatheController.value * 0.06);
                    return Transform.scale(scale: scale, child: child);
                  },
                  child: Container(
                    width: 76,
                    height: 76,
                    decoration: const BoxDecoration(
                      color: Color(0xFFFFF1F1),
                      shape: BoxShape.circle,
                    ),
                    padding: const EdgeInsets.all(18),
                    child: Image.asset(
                      'assets/images/blood_icon.png',
                      fit: BoxFit.contain,
                      errorBuilder: (_, _, _) => const Icon(
                        Icons.water_drop_outlined,
                        color: AppColors.accent_color,
                        size: 32,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          const Text(
            'Your contribution activity will\nappear here.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 16,
              height: 1.3,
              fontWeight: FontWeight.w800,
              color: Color(0xFF101828),
            ),
          ),
          const SizedBox(height: 10),
          Row(mainAxisSize: MainAxisSize.min, children: List.generate(3, _dot)),
          const SizedBox(height: 10),
          const Text(
            'Your activity will be available once your\ndonor account is ready.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 12,
              height: 1.5,
              color: Color(0xFF667085),
            ),
          ),
          const SizedBox(height: 20),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: const Color(0xFFFFF7F7),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 28,
                  height: 28,
                  decoration: const BoxDecoration(
                    color: Color(0xFFFFE0E0),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.verified_user_outlined,
                    size: 14,
                    color: AppColors.accent_color,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: const [
                      Text(
                        'Your donor journey starts here.',
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: AppColors.accent_color,
                        ),
                      ),
                      SizedBox(height: 2),
                      Text(
                        'Track your donations, drive participation, and '
                        'responses all in one place.',
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: 10.5,
                          height: 1.4,
                          color: Color(0xFF667085),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _SearchDropdownOverlay extends StatefulWidget {
  final double anchorTop;
  final VoidCallback onRemove;
  final VoidCallback onFindDrives;
  final VoidCallback onActiveRequests;
  final VoidCallback onDonationHistory;
  final VoidCallback onDonorCard;
  final VoidCallback onEligibility;

  const _SearchDropdownOverlay({
    required this.anchorTop,
    required this.onRemove,
    required this.onFindDrives,
    required this.onActiveRequests,
    required this.onDonationHistory,
    required this.onDonorCard,
    required this.onEligibility,
  });

  @override
  State<_SearchDropdownOverlay> createState() => _SearchDropdownOverlayState();
}

class _SearchDropdownOverlayState extends State<_SearchDropdownOverlay>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final Animation<double> _expand;
  late final TextEditingController _searchController;
  late final List<_QuickSearchItem> _allItems;
  String _query = '';
  bool _closing = false;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 800),
      reverseDuration: const Duration(milliseconds: 600),
    );
    _expand = CurvedAnimation(
      parent: _controller,
      curve: Curves.easeOutCubic,
      reverseCurve: Curves.easeInCubic,
    );
    _controller.forward();

    _searchController = TextEditingController();
    _allItems = [
      _QuickSearchItem(
        icon: Icons.water_drop_outlined,
        label: 'Find donation drives near me',
        keywords: const ['donate', 'donation', 'drive', 'drives', 'blood'],
        onTap: widget.onFindDrives,
      ),
      _QuickSearchItem(
        icon: Icons.notifications_none_rounded,
        label: 'Active blood requests',
        keywords: const ['request', 'requests', 'active', 'blood', 'respond'],
        onTap: widget.onActiveRequests,
      ),
      _QuickSearchItem(
        icon: Icons.history_rounded,
        label: 'My donation history',
        keywords: const ['history', 'past', 'donations', 'record'],
        onTap: widget.onDonationHistory,
      ),
      _QuickSearchItem(
        icon: Icons.badge_outlined,
        label: 'View my donor card',
        keywords: const ['donor', 'card', 'id', 'profile'],
        onTap: widget.onDonorCard,
      ),
      _QuickSearchItem(
        icon: Icons.event_available_rounded,
        label: 'Eligibility & next donation date',
        keywords: const [
          'eligibility',
          'eligible',
          'requirements',
          'next',
          'schedule',
        ],
        onTap: widget.onEligibility,
      ),
    ];
  }

  @override
  void dispose() {
    _controller.dispose();
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _close() async {
    if (_closing) return;
    _closing = true;
    await _controller.reverse();
    widget.onRemove();
  }

  void _selectItem(VoidCallback action) {
    action();
    _close();
  }

  List<_QuickSearchItem> get _filteredItems {
    final q = _query.trim().toLowerCase();
    if (q.isEmpty) return _allItems;
    return _allItems.where((item) {
      if (item.label.toLowerCase().contains(q)) return true;
      return item.keywords.any((k) => k.contains(q));
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final results = _filteredItems;
    final screenHeight = MediaQuery.of(context).size.height;

    return Stack(
      children: [
        Positioned.fill(
          child: AnimatedBuilder(
            animation: _expand,
            builder: (context, child) {
              final blur = 6.0 * _expand.value;
              return BackdropFilter(
                filter: ImageFilter.blur(sigmaX: blur, sigmaY: blur),
                child: Container(
                  color: Colors.black.withValues(alpha: 0.5 * _expand.value),
                ),
              );
            },
          ),
        ),
        Positioned.fill(
          child: GestureDetector(
            onTap: _close,
            behavior: HitTestBehavior.translucent,
          ),
        ),
        Positioned(
          top: widget.anchorTop,
          left: 20,
          right: 20,
          child: Material(
            type: MaterialType.transparency,
            child: Align(
              alignment: Alignment.topCenter,
              child: FadeTransition(
                opacity: _expand,
                child: SizeTransition(
                  sizeFactor: _expand,
                  alignment: Alignment.topCenter,
                  child: GestureDetector(
                    onTap: () {},
                    child: Container(
                      constraints: BoxConstraints(
                        maxHeight: screenHeight * 0.55,
                      ),
                      padding: const EdgeInsets.fromLTRB(16, 14, 16, 8),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(20),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.18),
                            blurRadius: 26,
                            offset: const Offset(0, 14),
                          ),
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.06),
                            blurRadius: 6,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            height: 46,
                            padding: const EdgeInsets.symmetric(horizontal: 14),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF5F5F6),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: Row(
                              children: [
                                const Icon(
                                  Icons.search,
                                  color: AppColors.accent_color,
                                  size: 20,
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: TextField(
                                    controller: _searchController,
                                    autofocus: true,
                                    onChanged: (v) =>
                                        setState(() => _query = v),
                                    style: const TextStyle(
                                      fontFamily: 'GoogleSans',
                                      fontSize: 14,
                                      color: Color(0xFF101828),
                                    ),
                                    decoration: const InputDecoration(
                                      hintText: 'Search VELLA...',
                                      hintStyle: TextStyle(
                                        fontFamily: 'GoogleSans',
                                        color: Color(0xFF98A2B3),
                                      ),
                                      border: InputBorder.none,
                                      isDense: true,
                                    ),
                                  ),
                                ),
                                if (_query.isNotEmpty)
                                  GestureDetector(
                                    onTap: () {
                                      _searchController.clear();
                                      setState(() => _query = '');
                                    },
                                    child: const Icon(
                                      Icons.close_rounded,
                                      size: 18,
                                      color: Color(0xFF98A2B3),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 14),
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 4),
                            child: Text(
                              'QUICK SEARCH',
                              style: TextStyle(
                                fontFamily: 'GoogleSans',
                                fontSize: 11,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 0.6,
                                color: const Color(0xFF98A2B3),
                              ),
                            ),
                          ),
                          const SizedBox(height: 4),
                          Flexible(
                            child: results.isEmpty
                                ? const Padding(
                                    padding: EdgeInsets.symmetric(vertical: 20),
                                    child: Text(
                                      'No matching results.',
                                      style: TextStyle(
                                        fontFamily: 'GoogleSans',
                                        fontSize: 13,
                                        color: Color(0xFF98A2B3),
                                      ),
                                    ),
                                  )
                                : ListView.separated(
                                    shrinkWrap: true,
                                    padding: const EdgeInsets.only(bottom: 4),
                                    itemCount: results.length,
                                    separatorBuilder: (_, _) => const Divider(
                                      height: 1,
                                      color: Color(0xFFF0F0F0),
                                    ),
                                    itemBuilder: (context, index) {
                                      final item = results[index];
                                      return InkWell(
                                        onTap: () => _selectItem(item.onTap),
                                        borderRadius: BorderRadius.circular(12),
                                        child: Padding(
                                          padding: const EdgeInsets.symmetric(
                                            vertical: 11,
                                            horizontal: 4,
                                          ),
                                          child: Row(
                                            children: [
                                              Container(
                                                width: 34,
                                                height: 34,
                                                decoration: const BoxDecoration(
                                                  color: Color(0xFFFFEBEC),
                                                  shape: BoxShape.circle,
                                                ),
                                                child: Icon(
                                                  item.icon,
                                                  size: 17,
                                                  color: AppColors.accent_color,
                                                ),
                                              ),
                                              const SizedBox(width: 12),
                                              Expanded(
                                                child: Text(
                                                  item.label,
                                                  style: const TextStyle(
                                                    fontFamily: 'GoogleSans',
                                                    fontSize: 13.5,
                                                    fontWeight: FontWeight.w600,
                                                    color: Color(0xFF101828),
                                                  ),
                                                ),
                                              ),
                                              const Icon(
                                                Icons.chevron_right_rounded,
                                                color: Color(0xFF98A2B3),
                                              ),
                                            ],
                                          ),
                                        ),
                                      );
                                    },
                                  ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _QuickSearchItem {
  final IconData icon;
  final String label;
  final List<String> keywords;
  final VoidCallback onTap;

  const _QuickSearchItem({
    required this.icon,
    required this.label,
    required this.keywords,
    required this.onTap,
  });
}

class _ShimmerBox extends StatelessWidget {
  final double width;
  final double height;
  final double radius;
  final Animation<double> shimmer;

  const _ShimmerBox({
    required this.width,
    required this.height,
    required this.shimmer,
    this.radius = 12,
  });

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: SizedBox(
        width: width,
        height: height,
        child: Stack(
          children: [
            Container(color: const Color(0xFFE9EAEC)),
            AnimatedBuilder(
              animation: shimmer,
              builder: (context, _) {
                final t = shimmer.value;
                return Positioned.fill(
                  child: FractionalTranslation(
                    translation: Offset(-1.5 + 3.0 * t, 0),
                    child: Container(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.centerLeft,
                          end: Alignment.centerRight,
                          colors: [
                            Colors.white.withValues(alpha: 0),
                            Colors.white.withValues(alpha: 0.55),
                            Colors.white.withValues(alpha: 0),
                          ],
                          stops: const [0.35, 0.5, 0.65],
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}
