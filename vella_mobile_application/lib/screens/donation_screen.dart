import 'dart:async';
import 'dart:ui';

import 'package:flutter/material.dart';

import '../core/theme/theme.dart';
import '../core/utils/responsive.dart';
import '../core/utils/app_snackbar.dart';
import '../core/modals/eligibility_details_modal.dart';
import '../widgets/donation/donation_carousel.dart';
import '../widgets/donation/donation_confirmation_sheet.dart';
import '../widgets/donation/donation_drive_card.dart';
import '../widgets/donation/donation_empty_state.dart';
import '../widgets/donation/donation_filter_sheet.dart';
import '../widgets/donation/donation_metric_card.dart';
import '../widgets/donation/donation_notice_sheet.dart';
import '../widgets/donation/donation_search_bar.dart';
import '../widgets/donation/donation_status_tabs.dart';
import '../widgets/donation/donation_success_dialog.dart';
import '../widgets/eligibility_sheet.dart';
import '../widgets/sidemenu/app_side_menu.dart';
import '../widgets/notification/notification_screen.dart';
import '../services/notification_center.dart';
import '../services/live_refresh.dart';
import '../widgets/profile/donor_status.dart';
import '../services/user_session.dart';
import '../services/api_client.dart';
import '../services/auth_service.dart';

class DonationScreen extends StatefulWidget {
  const DonationScreen({
    super.key,
    this.showBackButton = false,
    this.browseOnly = false,
  });

  final bool showBackButton;
  final bool browseOnly;

  @override
  State<DonationScreen> createState() => _DonationScreenState();
}

class _DonationScreenState extends State<DonationScreen>
    with TickerProviderStateMixin {

  final ApiClient _apiClient = ApiClient();

  int _drivesJoinedCount = 0;
  int _drivesCompletedCount = 0;

  late final AnimationController _pageEntranceController;

  final TextEditingController _searchController = TextEditingController();
  String? _selectedFilterMunicipality;
  DriveState? _selectedFilterStatus;
  String _activeTab = 'Active Drives';
  bool _isSearchExpanded = false;

  VellaUser get _user =>
      UserSession().currentUser!;

  bool get _isEligibleToDonate =>
      isCurrentlyEligible(UserSession().donorStatus);

  DateTime? get _nextEligibleDate =>
      nextEligibleDateFrom(_user.lastDonationDate);

  final Map<String, GlobalKey> _driveCardKeys = {};

  String? _highlightedDriveId;
  Timer? _highlightTimer;

  final List<String> _municipalities = const [
    'Boac',
    'Buenavista',
    'Gasan',
    'Mogpog',
    'Santa Cruz',
    'Torrijos',
  ];

  List<DonationDriveInfo> _allDrives = [];
  
  bool _loadingDrives = false;

  // Silent: walang spinner; nananatili ang kasalukuyang list habang nagre-refetch.
  void _onLiveTick() {
    _loadDrives();
    _loadStats();
  }

  Future<void> _loadDrives() async {
    if (_loadingDrives) return;
    _loadingDrives = true;
    try {
      final response = await _apiClient.get('/donation-drives');

      final List<dynamic> items = response['data'] as List<dynamic>? ?? [];

      final drives = withoutProcessing(items)
          .map(DonationDriveInfo.fromJson)
          .toList();

      for (final drive in drives) {
        if ((drive.state == DriveState.open ||
                drive.state == DriveState.postponed) &&
            UserSession().joinedDriveIds.contains(drive.id)) {
          drive.state = DriveState.joined;
        }
      }

      if (!mounted) return;

      setState(() {
        _allDrives = drives;
      });
    } catch (e) {
      debugPrint('Failed to load donation drives: $e');
    } finally {
      _loadingDrives = false;
    }
  }

  @override
  void initState() {
    super.initState();

    _loadDrives();
    _loadStats();
    LiveRefresh.tick.addListener(_onLiveTick);

    _pageEntranceController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    )..forward();
  }

  @override
  void dispose() {
    LiveRefresh.tick.removeListener(_onLiveTick);
    _pageEntranceController.dispose();
    _searchController.dispose();
    _highlightTimer?.cancel();
    super.dispose();
  }

  Future<void> _loadStats() async {
    try {
      if (!await AuthService.isSignedIn()) return;

      final response = await _apiClient.get('/users/me/stats');
      final data = response['data'] as Map<String, dynamic>? ?? {};

      final joined = (data['joinedDriveIds'] as List<dynamic>? ?? [])
          .map((e) => e.toString())
          .toSet();
      UserSession().joinedDriveIds
        ..clear()
        ..addAll(joined);

      if (!mounted) return;
      setState(() {
        _drivesJoinedCount = (data['drivesJoined'] as num?)?.toInt() ?? 0;
        _drivesCompletedCount = (data['drivesCompleted'] as num?)?.toInt() ?? 0;
        for (final drive in _allDrives) {
          if ((drive.state == DriveState.open ||
                  drive.state == DriveState.postponed) &&
              joined.contains(drive.id)) {
            drive.state = DriveState.joined;
          }
        }
      });
    } catch (e) {
      debugPrint('Failed to load drive activity stats: $e');
    }
  }

  List<DonationDriveInfo> get _filteredDrives {
    final String query = _searchController.text.trim().toLowerCase();
    return _allDrives.where((drive) {
      final bool matchesSearch =
          drive.title.toLowerCase().contains(query) ||
          drive.location.toLowerCase().contains(query);

      final bool matchesMunicipality =
          _selectedFilterMunicipality == null ||
          drive.municipality.toLowerCase() ==
              _selectedFilterMunicipality!.toLowerCase();

      final isActiveDrive =
          drive.state == DriveState.open ||
          drive.state == DriveState.joined ||
          drive.state == DriveState.full ||
          drive.state == DriveState.postponed;
      final bool matchesTab =
          _activeTab == 'Active Drives' ? isActiveDrive : !isActiveDrive;
      final bool matchesStatus =
          _selectedFilterStatus == null || drive.state == _selectedFilterStatus;

      return matchesSearch && matchesMunicipality && matchesStatus && matchesTab;
    }).toList();
  }

  List<DonationDriveInfo> get _openDrives =>
      _allDrives.where((d) => d.state == DriveState.open).toList();

  int get _activeDrivesCount => _allDrives.where((d) {
        return d.state == DriveState.open ||
            d.state == DriveState.joined ||
            d.state == DriveState.full ||
            d.state == DriveState.postponed;
      }).length;

  int get _pastDrivesCount => _allDrives.length - _activeDrivesCount;

  int get _daysUntilEligible {
    final next = _nextEligibleDate;
    if (next == null) return 0;
    return next.difference(DateTime.now()).inDays.clamp(0, 999).toInt();
  }

  bool get _hasActiveDropdownFilter =>
      _selectedFilterMunicipality != null || _selectedFilterStatus != null;

  List<String> get _municipalityOptions => _municipalities;

  List<DriveState> get _statusOptions => _activeTab == 'Past Drives'
      ? const [DriveState.completed, DriveState.missed, DriveState.cancelled]
      : const [DriveState.open, DriveState.joined, DriveState.full];

  void _showComingSoon(String featureName) {
    showAppSnackBar(context, message: '$featureName feature coming soon!');
  }

  void _openSideMenu() {
    final session = UserSession();
    final user = session.currentUser!;
    showAppSideMenu(
      context: context,
      name: user.name,
      donorId: user.displayDonorId,
      bloodType: user.bloodType,
      donorType: user.donorType,
      status: session.donorStatus,
      imageUrl: user.imageUrl,
    );
  }

  void _openNotifications() {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (context) => const NotificationScreen()),
    );
  }

  void _onJoinSuccess(DonationDriveInfo drive) async {
    try {
      await _apiClient.post(
        '/donation-drives/${drive.id}/join',
        const <String, dynamic>{},
      );
    } catch (e) {
      if (!mounted) return;
      _showErrorSnackBar(_errorMessageOf(e));
      return;
    }

    if (!mounted) return;

    UserSession().joinedDriveIds.add(drive.id);

    setState(() {
      drive.state = DriveState.joined;
      drive.currentDonors += 1;
    });

    showDonationSuccessDialog(context: context);
    _loadStats();
  }

  String? _cancellingDriveId;

  Future<void> _cancelRegistration(DonationDriveInfo drive) async {
    if (_cancellingDriveId == drive.id) return;
    _cancellingDriveId = drive.id;

    try {
      await _apiClient.patch(
        '/donation-drives/${drive.id}/cancel-participation',
        const <String, dynamic>{},
      );
    } catch (e) {
      if (!mounted) return;
      _cancellingDriveId = null;
      _showErrorSnackBar(_errorMessageOf(e));
      return;
    }

    _cancellingDriveId = null;

    if (!mounted) return;

    UserSession().joinedDriveIds.remove(drive.id);

    setState(() {
      drive.state = DriveState.open;
      if (drive.currentDonors > 0) drive.currentDonors -= 1;
    });
    _loadStats();
  }

  String _errorMessageOf(Object error) {
    if (error is Exception) {
      const prefix = 'Exception: ';
      final message = error.toString();
      if (message.startsWith(prefix)) {
        return message.substring(prefix.length);
      }
      return message;
    }
    return 'Something went wrong. Please try again.';
  }

  void _showErrorSnackBar(String message) {
    showAppSnackBar(
      context,
      message: message,
      icon: Icons.error_outline_rounded,
      iconColor: AppColors.error,
    );
  }

  void _showCancelRegistrationModal(DonationDriveInfo drive) {
    showGeneralDialog<void>(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'Cancel Registration',
      barrierColor: const Color(0x59000000),
      transitionDuration: const Duration(milliseconds: 180),
      pageBuilder: (dialogContext, animation, secondaryAnimation) {
        return BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 6, sigmaY: 6),
          child: Center(
            child: Dialog(
              insetPadding: const EdgeInsets.symmetric(horizontal: 28),
              backgroundColor: Colors.white,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(28),
              ),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 30, 24, 24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      height: 58,
                      width: 58,
                      decoration: BoxDecoration(
                        color: const Color(0xFFFFE8EC),
                        shape: BoxShape.circle,
                        border: Border.all(color: const Color(0xFFFFCCD5)),
                      ),
                      child: const Icon(
                        Icons.close_rounded,
                        color: AppColors.accent_color,
                        size: 28,
                      ),
                    ),
                    const SizedBox(height: 20),
                    const Text(
                      'Cancel Registration?',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: 19,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF101828),
                      ),
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      "You're about to cancel your registration. Your slot will be released, but you may register again if registration is still open.",
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: 12,
                        height: 1.45,
                        color: Color(0xFF667085),
                      ),
                    ),
                    const SizedBox(height: 24),
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: FilledButton(
                        onPressed: () => Navigator.pop(dialogContext),
                        child: const Text('Keep Registration'),
                      ),
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: TextButton(
                        onPressed: () {
                          Navigator.pop(dialogContext);
                          _cancelRegistration(drive);
                        },
                        style: TextButton.styleFrom(
                          backgroundColor: const Color(0xFFF0F0F0),
                          foregroundColor: const Color(0xFF98A2B3),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        child: const Text(
                          'Cancel Registration',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
      transitionBuilder: (context, animation, secondaryAnimation, child) {
        return FadeTransition(
          opacity: CurvedAnimation(parent: animation, curve: Curves.easeOut),
          child: ScaleTransition(
            scale: Tween<double>(begin: 0.96, end: 1).animate(
              CurvedAnimation(parent: animation, curve: Curves.easeOutCubic),
            ),
            child: child,
          ),
        );
      },
    );
  }

  void _openConfirmationSheet(DonationDriveInfo drive) async {
    if (widget.browseOnly) return;
    if (!await AuthService.isSignedIn()) {
      _showErrorSnackBar('Please sign in to join donation drives.');
      return;
    }

    if (!mounted) return;

    final donorStatus = UserSession().donorStatus;

    if (!canJoinDonationDrive(donorStatus)) {
      _showErrorSnackBar('Only verified donors may join a donation drive.');
      return;
    }

    if (isVerifiedStatus(donorStatus) && !_isEligibleToDonate) {
      _showNotEligibleYetModal();
      return;
    }

    if (!mounted) return;

    showDonationConfirmationSheet(
      context: context,
      drive: drive,
      onContinue: () => _openScreeningNotice(drive),
    );
  }

  void _showNotEligibleYetModal() {
    showEligibilityDetailsModal(
      context,
      nextEligibleDate: _nextEligibleDate ?? DateTime.now(),
      daysUntilEligible: _daysUntilEligible,
      title: 'Not Eligible to Donate Yet',
      description:
          "Your required donation interval hasn't passed yet. Please wait until your next eligible date before donating again.",
      onReferDonor: () => _showComingSoon('Refer Donor'),
    );
  }

  void _openScreeningNotice(DonationDriveInfo drive) {
    showDonationNoticeSheet(
      context: context,
      onStartScreening: () => _showChecklistBottomSheet(drive),
      onCancel: () {},
    );
  }

  void _showChecklistBottomSheet(DonationDriveInfo drive) {
    EligibilitySheet.open(
      context: context,
      drive: drive,
      kind: 'drive',
      eventId: drive.id,
      birthdate: UserSession().currentUser?.eligibilityBirthdate,
      onSuccess: () => _onJoinSuccess(drive),
    );
  }

  String _idOf(DonationDriveInfo drive) => drive.id;

  GlobalKey _keyFor(String id) {
    return _driveCardKeys.putIfAbsent(id, () => GlobalKey());
  }

  void _handleViewMatchedDrive(DonationDriveInfo drive) {
    FocusScope.of(context).unfocus();

    final id = _idOf(drive);

    setState(() {
      _activeTab = 'Active Drives';
      _selectedFilterMunicipality = null;
      _selectedFilterStatus = null;
      _searchController.clear();
      _isSearchExpanded = false;
      _highlightedDriveId = id;
    });

    _highlightTimer?.cancel();
    _highlightTimer = Timer(const Duration(milliseconds: 1600), () {
      if (!mounted) return;
      setState(() => _highlightedDriveId = null);
    });

    WidgetsBinding.instance.addPostFrameCallback((_) {
      final targetContext = _driveCardKeys[id]?.currentContext;
      if (targetContext != null) {
        Scrollable.ensureVisible(
          targetContext,
          duration: const Duration(milliseconds: 500),
          curve: Curves.easeInOutCubic,
          alignment: 0.1,
        );
      }
    });
  }

  Widget _staggeredSection(
    int index,
    int totalSections,
    Widget child, {
    double slideDistance = 0.06,
    double intervalSpan = 1.6,
  }) {
    final start = (index / totalSections).clamp(0.0, 1.0);
    final end = ((index + intervalSpan) / totalSections).clamp(0.0, 1.0);
    final animation = CurvedAnimation(
      parent: _pageEntranceController,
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

  Widget _staggeredListItem(int index, Widget child) {
    const base = 0.55;
    const perItemDelay = 0.05;
    final start = (base + index * perItemDelay).clamp(0.0, 0.9);
    final end = (start + 0.35).clamp(0.0, 1.0);
    final animation = CurvedAnimation(
      parent: _pageEntranceController,
      curve: Interval(start, end, curve: Curves.easeOutCubic),
    );
    return FadeTransition(
      opacity: animation,
      child: SlideTransition(
        position: Tween<Offset>(
          begin: const Offset(0, 0.08),
          end: Offset.zero,
        ).animate(animation),
        child: child,
      ),
    );
  }

  Widget _buildDriveCardItem(DonationDriveInfo drive, int index) {
    final id = _idOf(drive);
    final isHighlighted = _highlightedDriveId == id;

    return _staggeredListItem(
      index,
      AnimatedContainer(
        key: _keyFor(id),
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeOut,
        margin: const EdgeInsets.symmetric(vertical: 2),
        padding: const EdgeInsets.all(2),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: isHighlighted ? AppColors.accent_color : Colors.transparent,
            width: 2,
          ),
        ),
        child: DonationDriveCard(
          drive: drive,
          browseOnly: widget.browseOnly,
          onJoinTap: () => _openConfirmationSheet(drive),
          onCancelTap: () => _showCancelRegistrationModal(drive),
        ),
      ),
    );
  }

  Widget _buildControlsSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: DonationStatusTabs(
                activeTab: _activeTab,
                activeCount: _activeDrivesCount,
                pastCount: _pastDrivesCount,
                onTabSelected: (tab) => setState(() {
                  _activeTab = tab;
                  _selectedFilterStatus = null;
                }),
              ),
            ),
            SizedBox(width: context.rs(8)),
            _circleIconButton(
              icon: Icons.search,
              isActive: _isSearchExpanded,
              onTap: () {
                setState(() {
                  _isSearchExpanded = !_isSearchExpanded;
                  if (!_isSearchExpanded) {
                    _searchController.clear();
                  }
                });
              },
            ),
            SizedBox(width: context.rs(8)),
            DonationFilterSheet(
              municipalityOptions: _municipalityOptions,
              selectedMunicipality: _selectedFilterMunicipality,
              statusOptions: _statusOptions,
              selectedStatus: _selectedFilterStatus,
              onMunicipalitySelected: (value) =>
                  setState(() => _selectedFilterMunicipality = value),
              onStatusSelected: (value) =>
                  setState(() => _selectedFilterStatus = value),
            ),
          ],
        ),
        AnimatedSize(
          duration: const Duration(milliseconds: 260),
          curve: Curves.easeOutCubic,
          alignment: Alignment.topCenter,
          child: AnimatedOpacity(
            duration: const Duration(milliseconds: 200),
            opacity: _isSearchExpanded ? 1 : 0,
            child: !_isSearchExpanded
                ? const SizedBox.shrink()
                : Padding(
                    padding: EdgeInsets.only(top: context.rs(12)),
                    child: DonationSearchBar(
                      controller: _searchController,
                      isExpanded: true,
                      fullWidth: true,
                      onChanged: (_) => setState(() {}),
                      onExpand: () {},
                      onCollapse: () => setState(() {
                        _isSearchExpanded = false;
                        _searchController.clear();
                      }),
                    ),
                  ),
          ),
        ),
      ],
    );
  }

  Widget _circleIconButton({
    required IconData icon,
    required bool isActive,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(context.rs(24)),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        width: context.rs(46),
        height: context.rs(46),
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: isActive ? const Color(0xFFFFF1F3) : const Color(0xFFF0F0F0),
          border: isActive
              ? Border.all(color: AppColors.accent_color, width: 1.2)
              : null,
        ),
        child: Icon(
          icon,
          size: context.rs(20),
          color: isActive ? AppColors.accent_color : AppColors.textMuted,
        ),
      ),
    );
  }

  Widget _buildHeader() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 4),
      child: SizedBox(
        height: 38,
        child: Stack(
          alignment: Alignment.center,
          children: [
            const Center(
              child: Text(
                'Donation Drives',
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF101828),
                ),
              ),
            ),
            Row(
              children: [
                if (widget.showBackButton)
                  IconButton(
                    tooltip: 'Back',
                    icon: const Icon(Icons.arrow_back_rounded, size: 20),
                    onPressed: () => Navigator.maybePop(context),
                  )
                else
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
                        child: const Icon(
                          Icons.favorite,
                          color: Colors.white,
                          size: 18,
                        ),
                      ),
                    ),
                  ),
                const Spacer(),
                ListenableBuilder(
                  listenable: NotificationCenter.instance,
                  builder: (context, _) => _circleIcon(
                    icon: Icons.notifications_none_rounded,
                    badgeCount: NotificationCenter.instance.unreadCount,
                    onTap: _openNotifications,
                  ),
                ),
                const SizedBox(width: 10),
                if (UserSession().currentUser != null)
                  _circleIcon(
                    icon: Icons.menu_rounded,
                    onTap: _openSideMenu,
                  ),
              ],
            ),
          ],
        ),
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      body: SafeArea(
        child: Column(
          children: [
            _buildHeader(),
            Expanded(
              child: SingleChildScrollView(
                child: Padding(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _staggeredSection(
                        0,
                        6,
                        DonationCarousel(
                          drives: _openDrives,
                          onViewDetails: _handleViewMatchedDrive,
                        ),
                        slideDistance: 0.15,
                        intervalSpan: 3.2,
                      ),
                      const SizedBox(height: 20),

                      _staggeredSection(1, 6, _buildControlsSection()),
                      const SizedBox(height: 20),

                      _staggeredSection(
                        2,
                        6,
                        DonationMetricsRow(
                          activeCount: _activeDrivesCount,
                          joinedCount: _drivesJoinedCount,
                          completedCount: _drivesCompletedCount,
                        ),
                      ),
                      const SizedBox(height: 24),

                      _staggeredSection(
                        3,
                        6,
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text(
                              'Join Upcoming Donation Drives',
                              style: TextStyle(
                                fontFamily: 'GoogleSans',
                                fontSize: 16,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFF344054),
                              ),
                            ),
                            if (_hasActiveDropdownFilter)
                              TextButton(
                                onPressed: () => setState(() {
                                  _selectedFilterMunicipality = null;
                                  _selectedFilterStatus = null;
                                }),
                                child: const Text(
                                  'Clear Filter',
                                  style: TextStyle(
                                    fontFamily: 'GoogleSans',
                                    color: AppColors.accent_color,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 16),

                      _filteredDrives.isEmpty
                          ? _staggeredSection(5, 6, const DonationEmptyState())
                          : ListView.builder(
                              shrinkWrap: true,
                              physics: const NeverScrollableScrollPhysics(),
                              itemCount: _filteredDrives.length,
                              itemBuilder: (context, index) {
                                final drive = _filteredDrives[index];
                                return _buildDriveCardItem(drive, index);
                              },
                            ),
                      const SizedBox(height: 40),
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
}
