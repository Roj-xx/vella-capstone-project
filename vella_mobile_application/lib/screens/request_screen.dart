import 'dart:async';
import 'dart:ui';
import 'package:flutter/material.dart';

import '../core/theme/theme.dart';
import '../core/utils/responsive.dart';
import '../core/models/blood_request_model.dart';
import '../widgets/request/request_widgets.dart';
import '../widgets/eligibility_sheet.dart';
import '../widgets/donation/donation_drive_card.dart';
import '../core/modals/app_modal.dart';
import '../core/modals/eligibility_details_modal.dart';
import 'edit_profile_screen.dart';
import '../widgets/sidemenu/app_side_menu.dart';
import '../widgets/notification/notification_screen.dart';
import '../services/notification_center.dart';
import '../widgets/profile/donor_status.dart';
import '../services/user_session.dart';
import '../services/api_client.dart';
import '../services/auth_service.dart';

class RequestScreen extends StatefulWidget {
  const RequestScreen({super.key});

  @override
  State<RequestScreen> createState() => _RequestScreenState();
}

class _RequestScreenState extends State<RequestScreen>
    with TickerProviderStateMixin {
  final ApiClient _apiClient = ApiClient();

  final LayerLink _filterLayerLink = LayerLink();
  OverlayEntry? _filterOverlayEntry;
  AnimationController? _animationController;

  late final AnimationController _pageEntranceController;

  // Frontend-only switch. Set to false to preview the profile-lock modal.
  final bool _isProfileCompleteAndVerified = true;

  VellaUser get _user =>
      UserSession().currentUser ?? UserSession().defaultMockUser;

  bool get _isEligibleToDonate =>
      isCurrentlyEligible(UserSession().donorStatus);

  DateTime? get _nextEligibleDate =>
      nextEligibleDateFrom(_user.lastDonationDate);
  final TextEditingController _searchController = TextEditingController();
  String? _selectedFilterBloodType;
  String? _selectedFilterMunicipality;
  String? _selectedFilterUrgency;
  String? _selectedFilterStatus;
  String? _activeFilterPanel; // 'root', 'bloodType', 'location', 'urgency', 'status'
  String _activeTab = 'Active Requests';
  bool _isSearchExpanded = false;

  late PageController _pageController;
  Timer? _carouselTimer;
  int _carouselIndex = 0;

  final Map<String, GlobalKey> _requestCardKeys = {};

  String? _highlightedRequestId;
  Timer? _highlightTimer;

  int _requestsRespondedCount = 0;
  int _requestsFulfilledCount = 0;

  final List<BloodRequestModel> _allRequests = [];

  final List<String> _municipalities = [
    'Boac',
    'Buenavista',
    'Gasan',
    'Mogpog',
    'Santa Cruz',
    'Torrijos',
  ];

  Future<void> _loadRequests() async {
    try {
      final response = await _apiClient.get('/api/v1/blood-requests');

      final List<dynamic> items = response['data'] as List<dynamic>? ?? [];

      final requests = items
          .map((item) {
            final json = item as Map<String, dynamic>;
            final documentId = json['requestId'] as String? ?? json['_id'] as String? ?? json['id'] as String? ?? '';
            return BloodRequestModel.fromJson(json, documentId);
          })
          .map((request) {
            if (request.id != null &&
                UserSession().joinedRequestIds.contains(request.id)) {
              return request.copyWith(status: 'responded');
            }
            return request;
          })
          .toList();

      if (!mounted) return;

      setState(() {
        _allRequests.clear();
        _allRequests.addAll(requests);
      });
    } catch (e) {
      debugPrint('Failed to load blood requests: $e');
      if (!mounted) return;
    }
  }

  Future<void> _loadStats() async {
    try {
      if (!await AuthService.isSignedIn()) return;

      final response = await _apiClient.get('/api/v1/users/me/stats');
      final data = response['data'] as Map<String, dynamic>? ?? {};

      final joined = (data['joinedRequestIds'] as List<dynamic>? ?? [])
          .map((e) => e.toString())
          .toSet();
      UserSession().joinedRequestIds
        ..clear()
        ..addAll(joined);

      if (!mounted) return;
      setState(() {
        _requestsRespondedCount =
            (data['requestsResponded'] as num?)?.toInt() ?? 0;
        _requestsFulfilledCount =
            (data['requestsFulfilled'] as num?)?.toInt() ?? 0;
        for (var i = 0; i < _allRequests.length; i++) {
          final request = _allRequests[i];
          if (request.id != null &&
              joined.contains(request.id) &&
              request.status != 'responded') {
            _allRequests[i] = request.copyWith(status: 'responded');
          }
        }
      });
    } catch (e) {
      debugPrint('Failed to load request activity stats: $e');
    }
  }

  @override
  void initState() {
    super.initState();
    _loadRequests();
    _loadStats();
    _pageController = PageController(initialPage: 0);
    _startCarouselTimer();
    _animationController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 250),
    );
    _pageEntranceController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    )..forward();
  }

  @override
  void dispose() {
    _closeFilterDropdown();
    _animationController?.dispose();
    _pageEntranceController.dispose();
    _searchController.dispose();
    _pageController.dispose();
    _carouselTimer?.cancel();
    _highlightTimer?.cancel();
    super.dispose();
  }

  void _openSideMenu() {
    final session = UserSession();
    final user = session.currentUser ?? session.defaultMockUser;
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

  void _startCarouselTimer() {
    _carouselTimer = Timer.periodic(const Duration(seconds: 4), (timer) {
      final total = _matchedActiveRequests.length;
      if (total <= 1) return;

      _carouselIndex = (_carouselIndex + 1) % total;

      if (_pageController.hasClients) {
        _pageController.animateToPage(
          _carouselIndex,
          duration: const Duration(milliseconds: 350),
          curve: Curves.easeInOut,
        );
      }
    });
  }

  List<BloodRequestModel> get _filteredRequests {
    return _allRequests.where((request) {
      final query = _searchController.text.toLowerCase();
      final matchesSearch =
          request.patientName.toLowerCase().contains(query) ||
          request.hospitalName.toLowerCase().contains(query) ||
          request.bloodType.toLowerCase().contains(query);

      final matchesMunicipality =
          _selectedFilterMunicipality == null ||
          request.hospitalAddress.toLowerCase().contains(
            _selectedFilterMunicipality!.toLowerCase(),
          );
      final matchesBloodType =
          _selectedFilterBloodType == null ||
          request.bloodType.toLowerCase() ==
              _selectedFilterBloodType!.toLowerCase();

      final status = request.status.toLowerCase();
      final isActiveRequest =
          status == 'active' ||
          status == 'responded' ||
          status == 'slots full' ||
          status == 'rescheduled';
      final matchesTab = _activeTab == 'Active Requests'
          ? isActiveRequest
          : !isActiveRequest;
      final matchesUrgency =
          _activeTab != 'Active Requests' ||
          _selectedFilterUrgency == null ||
          request.urgencyLevel.toLowerCase() ==
              _selectedFilterUrgency!.toLowerCase() ||
          (request.urgencyLevel.toLowerCase() == 'high priority' &&
              _selectedFilterUrgency!.toLowerCase() == 'high priority');

      final matchesStatus =
          _activeTab != 'Past Requests' ||
          _selectedFilterStatus == null ||
          status == _selectedFilterStatus!.toLowerCase();

      return matchesSearch &&
          matchesBloodType &&
          matchesMunicipality &&
          matchesUrgency &&
          matchesStatus &&
          matchesTab;
    }).toList();
  }

  bool _isCompatibleWithDonor(String patientBloodType) {
    return canDonateBloodType(
      donorBloodType: _user.bloodType,
      recipientBloodType: patientBloodType,
    );
  }

  List<BloodRequestModel> get _matchedActiveRequests {
    return _allRequests
        .where(
          (request) =>
              request.status.toLowerCase() == 'active' &&
              _isCompatibleWithDonor(request.bloodType),
        )
        .toList();
  }

  int get _safeCarouselIndex {
    final total = _matchedActiveRequests.length;
    if (total == 0) return 0;
    return _carouselIndex >= total ? total - 1 : _carouselIndex;
  }

  bool get _hasActiveDropdownFilter =>
      _selectedFilterBloodType != null ||
      _selectedFilterMunicipality != null ||
      (_activeTab == 'Active Requests'
          ? _selectedFilterUrgency != null
          : _selectedFilterStatus != null);

  List<String> get _bloodTypeOptions =>
      _allRequests.map((request) => request.bloodType).toSet().toList()..sort();

  List<String> get _municipalityOptions => _municipalities;

  List<String> get _urgencyOptions => ['High Priority', 'Normal'];

  List<String> get _statusOptions => ['fulfilled', 'missed', 'cancelled'];

  int get _activeRequestsCount => _allRequests.where((request) {
        final status = request.status.toLowerCase();
        return status == 'active' ||
            status == 'responded' ||
            status == 'slots full' ||
            status == 'rescheduled';
      }).length;

  int get _daysUntilEligible {
    final next = _nextEligibleDate;
    if (next == null) return 0;
    return next.difference(DateTime.now()).inDays.clamp(0, 999).toInt();
  }

  String _statusLabel(String status) {
    switch (status) {
      case 'slots full':
        return 'Full';
      case 'fulfilled':
        return 'Fulfilled';
      case 'missed':
        return 'Missed';
      case 'cancelled':
        return 'Cancelled';
      case 'responded':
        return 'Responded';
      case 'rescheduled':
      case 'postponed':
        return 'Rescheduled';
      default:
        return 'Active';
    }
  }

  String _urgencyLabel(String urgency) {
    final value = urgency.toLowerCase();
    return value == 'urgent' || value == 'high priority' || value == 'high'
        ? 'High Priority'
        : 'Normal';
  }

  void _toggleFilterDropdown() {
    if (_filterOverlayEntry != null) {
      _closeFilterDropdown();
    } else {
      setState(() {
        _activeFilterPanel = 'root';
      });
      _filterOverlayEntry = _createFilterOverlayEntry();
      Overlay.of(context).insert(_filterOverlayEntry!);
      _animationController?.forward();
    }
  }

  void _closeFilterDropdown() async {
    if (_filterOverlayEntry != null) {
      await _animationController?.reverse();
      _filterOverlayEntry?.remove();
      _filterOverlayEntry = null;
      setState(() {
        _activeFilterPanel = null;
      });
    }
  }

  OverlayEntry _createFilterOverlayEntry() {
    final panelWidth = context
        .wp(62)
        .clamp(context.rs(220), context.rs(280))
        .toDouble();
    final anchorButtonSize = context.rs(44);

    return OverlayEntry(
      builder: (context) => Stack(
        children: [
          GestureDetector(
            onTap: _closeFilterDropdown,
            behavior: HitTestBehavior.translucent,
            child: Container(),
          ),
          Positioned(
            width: panelWidth,
            child: CompositedTransformFollower(
              link: _filterLayerLink,
              showWhenUnlinked: false,
              offset: Offset(
                -panelWidth + anchorButtonSize,
                anchorButtonSize + context.rs(8),
              ),
              child: Material(
                elevation: 8,
                borderRadius: BorderRadius.circular(context.rs(16)),
                color: Colors.white,
                child: SizeTransition(
                  sizeFactor: CurvedAnimation(
                    parent: _animationController!,
                    curve: Curves.easeOutCubic,
                  ),
                  alignment: Alignment.topCenter,
                  child: StatefulBuilder(
                    builder: (context, setOverlayState) {
                      if (_activeFilterPanel == 'root') {
                        return Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            _buildFilterHeader(
                              'Filter by',
                              onClose: _closeFilterDropdown,
                            ),
                            _buildMenuRow(
                              icon: Icons.water_drop_outlined,
                              label: 'Blood Type',
                              isActive: _selectedFilterBloodType != null,
                              onTap: () => setOverlayState(
                                () => _activeFilterPanel = 'bloodType',
                              ),
                            ),
                            _buildMenuRow(
                              icon: Icons.location_on_outlined,
                              label: 'Location',
                              isActive: _selectedFilterMunicipality != null,
                              onTap: () => setOverlayState(
                                () => _activeFilterPanel = 'location',
                              ),
                            ),
                            if (_activeTab == 'Active Requests')
                              _buildMenuRow(
                                icon: Icons.priority_high_rounded,
                                label: 'Urgency',
                                isActive: _selectedFilterUrgency != null,
                                onTap: () => setOverlayState(
                                  () => _activeFilterPanel = 'urgency',
                                ),
                              )
                            else
                              _buildMenuRow(
                                icon: Icons.verified_outlined,
                                label: 'Status',
                                isActive: _selectedFilterStatus != null,
                                onTap: () => setOverlayState(
                                  () => _activeFilterPanel = 'status',
                                ),
                              ),
                            if (_hasActiveDropdownFilter)
                              InkWell(
                                onTap: () {
                                  setState(() {
                                    _selectedFilterBloodType = null;
                                    _selectedFilterMunicipality = null;
                                    _selectedFilterUrgency = null;
                                    _selectedFilterStatus = null;
                                  });
                                  _closeFilterDropdown();
                                },
                                child: const Padding(
                                  padding: EdgeInsets.symmetric(vertical: 12),
                                  child: Text(
                                    'Clear Filter',
                                    style: TextStyle(
                                      fontFamily: AppTextStyles.fontFamily,
                                      color: AppColors.accent_color,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        );
                      }

                      if (_activeFilterPanel == 'urgency') {
                        return Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            _buildFilterHeader(
                              'Urgency Level',
                              onBack: () => setOverlayState(
                                () => _activeFilterPanel = 'root',
                              ),
                              onClose: _closeFilterDropdown,
                            ),
                            ..._urgencyOptions.map(
                              (option) => _buildValueRow(
                                label: _urgencyLabel(option),
                                isSelected: _selectedFilterUrgency == option,
                                onTap: () {
                                  setState(
                                    () => _selectedFilterUrgency = option,
                                  );
                                  _closeFilterDropdown();
                                },
                              ),
                            ),
                          ],
                        );
                      }

                      if (_activeFilterPanel == 'status') {
                        return Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            _buildFilterHeader(
                              'Status',
                              onBack: () => setOverlayState(
                                () => _activeFilterPanel = 'root',
                              ),
                              onClose: _closeFilterDropdown,
                            ),
                            ..._statusOptions.map(
                              (option) => _buildValueRow(
                                label: _statusLabel(option),
                                isSelected: _selectedFilterStatus == option,
                                onTap: () {
                                  setState(
                                    () => _selectedFilterStatus = option,
                                  );
                                  _closeFilterDropdown();
                                },
                              ),
                            ),
                          ],
                        );
                      }

                      if (_activeFilterPanel == 'bloodType') {
                        return Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            _buildFilterHeader(
                              'Blood Type',
                              onBack: () => setOverlayState(
                                () => _activeFilterPanel = 'root',
                              ),
                              onClose: _closeFilterDropdown,
                            ),
                            ConstrainedBox(
                              constraints: BoxConstraints(
                                maxHeight: context.hp(42),
                              ),
                              child: ListView(
                                padding: EdgeInsets.zero,
                                shrinkWrap: true,
                                children: [
                                  _buildValueRow(
                                    label: 'All Blood Types',
                                    isSelected:
                                        _selectedFilterBloodType == null,
                                    onTap: () {
                                      setState(
                                        () => _selectedFilterBloodType = null,
                                      );
                                      _closeFilterDropdown();
                                    },
                                  ),
                                  ..._bloodTypeOptions.map(
                                    (option) => _buildValueRow(
                                      label: option,
                                      isSelected:
                                          _selectedFilterBloodType == option,
                                      onTap: () {
                                        setState(
                                          () =>
                                              _selectedFilterBloodType = option,
                                        );
                                        _closeFilterDropdown();
                                      },
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        );
                      }

                      if (_activeFilterPanel == 'location') {
                        return Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            _buildFilterHeader(
                              'Address',
                              onBack: () => setOverlayState(
                                () => _activeFilterPanel = 'root',
                              ),
                              onClose: _closeFilterDropdown,
                            ),
                            ConstrainedBox(
                              constraints: BoxConstraints(
                                maxHeight: context.hp(42),
                              ),
                              child: ListView(
                                padding: EdgeInsets.zero,
                                shrinkWrap: true,
                                children: [
                                  _buildValueRow(
                                    label: 'All Locations',
                                    isSelected:
                                        _selectedFilterMunicipality == null,
                                    onTap: () {
                                      setState(
                                        () =>
                                            _selectedFilterMunicipality = null,
                                      );
                                      _closeFilterDropdown();
                                    },
                                  ),
                                  ..._municipalityOptions.map(
                                    (option) => _buildValueRow(
                                      label: option,
                                      isSelected:
                                          _selectedFilterMunicipality == option,
                                      onTap: () {
                                        setState(
                                          () => _selectedFilterMunicipality =
                                              option,
                                        );
                                        _closeFilterDropdown();
                                      },
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        );
                      }
                      return const SizedBox.shrink();
                    },
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterHeader(
    String title, {
    VoidCallback? onBack,
    required VoidCallback onClose,
  }) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      child: Row(
        children: [
          if (onBack != null)
            GestureDetector(
              onTap: onBack,
              child: const Icon(
                Icons.chevron_left_rounded,
                color: AppColors.textSubtle,
                size: 24,
              ),
            ),
          if (onBack != null) const SizedBox(width: 4),
          Expanded(
            child: Text(
              title,
              style: const TextStyle(
                fontFamily: AppTextStyles.fontFamily,
                fontSize: 16,
                fontWeight: FontWeight.w700,
                color: AppColors.textPrimary,
              ),
            ),
          ),
          GestureDetector(
            onTap: onClose,
            child: const Icon(
              Icons.close_rounded,
              color: AppColors.textSubtle,
              size: 20,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMenuRow({
    required IconData icon,
    required String label,
    required bool isActive,
    required VoidCallback onTap,
  }) {
    final color = isActive ? AppColors.accent_color : AppColors.textSecondary;
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        color: isActive ? const Color(0xFFFFF1F3) : Colors.transparent,
        child: Row(
          children: [
            Icon(icon, color: color, size: 20),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                label,
                style: TextStyle(
                  fontFamily: AppTextStyles.fontFamily,
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: color,
                ),
              ),
            ),
            Icon(
              Icons.chevron_right_rounded,
              color: isActive ? color : AppColors.textSubtle,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildValueRow({
    required String label,
    required bool isSelected,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        color: isSelected ? const Color(0xFFFFF1F3) : Colors.transparent,
        child: Text(
          label,
          style: TextStyle(
            fontFamily: AppTextStyles.fontFamily,
            fontSize: 15,
            fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
            color: isSelected
                ? AppColors.accent_color
                : AppColors.textSecondary,
          ),
        ),
      ),
    );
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

  String _idOf(BloodRequestModel request) =>
      request.id ?? request.hashCode.toString();

  GlobalKey _keyFor(String id) {
    return _requestCardKeys.putIfAbsent(id, () => GlobalKey());
  }

  Widget _buildRequestCardItem(BloodRequestModel request, int i) {
    final id = _idOf(request);
    final isHighlighted = _highlightedRequestId == id;

    return _staggeredListItem(
      i,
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
        child: BloodRequestCard(
          request: request,
          donorBloodType: _user.bloodType,
          currentResponses: request.registeredCount,
          maxResponses: request.unitsNeeded > 0 ? request.unitsNeeded : 40,
          onRespond: () {
            _handleRespondAction(request);
          },
          onIneligible: () => _showBloodTypeMismatchModal(request),
          onCancel: () => _showCancelRegistrationModal(request),
        ),
      ),
    );
  }

  void _handleViewMatchedRequest(BloodRequestModel request) {
    FocusScope.of(context).unfocus();
    _closeFilterDropdown();

    final id = _idOf(request);

    setState(() {
      _activeTab = 'Active Requests';
      _selectedFilterBloodType = null;
      _selectedFilterMunicipality = null;
      _selectedFilterUrgency = null;
      _selectedFilterStatus = null;
      _searchController.clear();
      _isSearchExpanded = false;
      _highlightedRequestId = id;
    });

    _highlightTimer?.cancel();
    _highlightTimer = Timer(const Duration(milliseconds: 1600), () {
      if (!mounted) return;
      setState(() => _highlightedRequestId = null);
    });

    WidgetsBinding.instance.addPostFrameCallback((_) {
      final targetContext = _requestCardKeys[id]?.currentContext;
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Column(
          children: [
            _buildHeader(),
            Expanded(
              child: SingleChildScrollView(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _staggeredSection(
                      0,
                      5,
                      RequestCarousel(
                        controller: _pageController,
                        index: _safeCarouselIndex,
                        requests: _matchedActiveRequests,
                        onPageChanged: (index) =>
                            setState(() => _carouselIndex = index),
                        onViewDetails: _handleViewMatchedRequest,
                      ),
                      slideDistance: 0.15,
                      intervalSpan: 3.2,
                    ),
                    SizedBox(height: context.rs(16)),
                    _staggeredSection(
                      1,
                      5,
                      Padding(
                        padding:
                            EdgeInsets.symmetric(horizontal: context.rs(16)),
                        child: _buildRequestControlsSection(),
                      ),
                    ),
                    SizedBox(height: context.rs(20)),
                    _staggeredSection(
                      2,
                      5,
                      Padding(
                        padding:
                            EdgeInsets.symmetric(horizontal: context.rs(16)),
                        child: Row(
                          children: [
                            RequestMetricCard(
                              iconAsset:
                                  'assets/images/metric_icon/blood_request/active_requests.png',
                              label: 'ACTIVE\nREQUEST',
                              value: _activeRequestsCount,
                              subtitle: 'Available to Join',
                            ),
                            RequestMetricCard(
                              iconAsset:
                                  'assets/images/metric_icon/blood_request/you_responded.png',
                              label: 'YOU\nRESPONDED',
                              value: _requestsRespondedCount,
                              subtitle: 'Active Participation',
                            ),
                            RequestMetricCard(
                              iconAsset:
                                  'assets/images/metric_icon/blood_request/you_fulfilled.png',
                              label: 'YOU\nFULFILLED',
                              value: _requestsFulfilledCount,
                              subtitle: 'Attended Donation Drives',
                            ),
                          ],
                        ),
                      ),
                    ),
                    SizedBox(height: context.rs(24)),
                    _staggeredSection(
                      3,
                      5,
                      const Padding(
                        padding: EdgeInsets.symmetric(horizontal: 16),
                        child: Text(
                          'Respond to Blood Requests',
                          style: TextStyle(
                            fontFamily: AppTextStyles.fontFamily,
                            fontSize: 14,
                            fontWeight: FontWeight.bold,
                            color: AppColors.textPrimary,
                          ),
                        ),
                      ),
                    ),
                    SizedBox(height: context.rs(16)),
                    Padding(
                      padding:
                          EdgeInsets.symmetric(horizontal: context.rs(16)),
                      child: _filteredRequests.isEmpty
                          ? _staggeredSection(4, 5, const RequestEmptyState())
                          : Column(
                              children: _filteredRequests
                                  .asMap()
                                  .entries
                                  .map(
                                    (entry) => _buildRequestCardItem(
                                      entry.value,
                                      entry.key,
                                    ),
                                  )
                                  .toList(),
                            ),
                    ),
                    SizedBox(height: context.rs(32)),
                  ],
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
      child: SizedBox(
        height: 38,
        child: Stack(
          alignment: Alignment.center,
          children: [
            const Center(
              child: Text(
                'Blood Requests',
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

  Widget _buildRequestControlsSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _buildTopControlsRow(),
        _buildExpandableSearchBar(),
      ],
    );
  }

  Widget _buildTopControlsRow() {
    final width = MediaQuery.of(context).size.width;
    final isNarrow = width < 360;

    return Row(
      children: [
        Flexible(
          child: FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: _buildStatusTabsPill(isNarrow: isNarrow),
          ),
        ),
        SizedBox(width: context.rs(10)),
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
        CompositedTransformTarget(
          link: _filterLayerLink,
          child: _circleIconButton(
            icon: Icons.tune_rounded,
            isActive: _hasActiveDropdownFilter,
            onTap: _toggleFilterDropdown,
          ),
        ),
      ],
    );
  }

  Widget _buildStatusTabsPill({required bool isNarrow}) {
    return Container(
      padding: EdgeInsets.all(context.rs(4)),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(context.rs(28)),
        border: Border.all(color: const Color(0xFFE4E7EC)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          _statusTabChip(
            label: isNarrow ? 'Active' : 'Active Requests',
            count: _activeRequestsCount,
            selected: _activeTab == 'Active Requests',
            onTap: () => setState(() {
              _activeTab = 'Active Requests';
              _selectedFilterUrgency = null;
              _selectedFilterStatus = null;
            }),
          ),
          _statusTabChip(
            label: isNarrow ? 'Past' : 'Past Requests',
            count: null,
            selected: _activeTab == 'Past Requests',
            onTap: () => setState(() {
              _activeTab = 'Past Requests';
              _selectedFilterUrgency = null;
              _selectedFilterStatus = null;
            }),
          ),
        ],
      ),
    );
  }

  Widget _statusTabChip({
    required String label,
    int? count,
    required bool selected,
    required VoidCallback onTap,
  }) {
    final text = count != null ? '$label($count)' : label;
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOutCubic,
        padding: EdgeInsets.symmetric(
          horizontal: context.rs(14),
          vertical: context.rs(10),
        ),
        decoration: BoxDecoration(
          color: selected ? AppColors.accent_color : Colors.transparent,
          borderRadius: BorderRadius.circular(context.rs(24)),
        ),
        child: Text(
          text,
          overflow: TextOverflow.ellipsis,
          maxLines: 1,
          style: TextStyle(
            fontFamily: AppTextStyles.fontFamily,
            fontSize: context.rf(13),
            fontWeight: FontWeight.w700,
            color: selected ? Colors.white : AppColors.textSecondary,
          ),
        ),
      ),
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
        width: context.rs(44),
        height: context.rs(44),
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

  Widget _buildExpandableSearchBar() {
    return AnimatedSize(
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
                child: Container(
                  width: double.infinity,
                  height: context.rs(46),
                  padding: EdgeInsets.symmetric(horizontal: context.rs(14)),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF0F0F0),
                    borderRadius: BorderRadius.circular(context.rs(24)),
                  ),
                  child: Row(
                    children: [
                      Icon(
                        Icons.search,
                        color: AppColors.textMuted,
                        size: context.rs(20),
                      ),
                      SizedBox(width: context.rs(8)),
                      Expanded(
                        child: TextField(
                          controller: _searchController,
                          autofocus: true,
                          onChanged: (_) => setState(() {}),
                          style: AppTextStyles.body.copyWith(
                            fontSize: context.rf(13),
                          ),
                          decoration: const InputDecoration(
                            hintText: 'Search blood requests...',
                            hintStyle: TextStyle(
                              color: AppColors.textSubtle,
                              fontSize: 13,
                            ),
                            border: InputBorder.none,
                            isDense: true,
                          ),
                        ),
                      ),
                      if (_searchController.text.isNotEmpty)
                        InkWell(
                          onTap: () {
                            _searchController.clear();
                            setState(() {});
                          },
                          child: Icon(
                            Icons.close,
                            size: context.rs(18),
                            color: AppColors.textMuted,
                          ),
                        ),
                    ],
                  ),
                ),
              ),
      ),
    );
  }

  void _handleRespondAction(BloodRequestModel request) async {
    if (!_isProfileCompleteAndVerified) {
      AppModal.showIncompleteModal(
        context,
        onSetup: () => Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => const EditProfileScreen()),
        ),
      );
      return;
    }

    if (!await AuthService.isSignedIn()) {
      _showErrorSnackBar('Please sign in to respond to blood requests.');
      return;
    }

    if (!mounted) return;

    if (!isVerifiedStatus(UserSession().donorStatus)) {
      _showErrorSnackBar('Only verified donors may join a blood request.');
      return;
    }

    if (!_isEligibleToDonate) {
      _showNotEligibleYetModal();
      return;
    }

    if (!_isCompatibleWithDonor(request.bloodType)) {
      _showBloodTypeMismatchModal(request);
      return;
    }

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      builder: (sheetContext) => RequestConfirmationSheet(
        request: request,
        currentResponses: request.registeredCount,
        maxResponses: request.unitsNeeded,
        onContinue: () {
          Navigator.pop(sheetContext);
          _showScreeningNotice(request);
        },
      ),
    );
  }

  void _showReferDonorComingSoon(BuildContext dialogContext) {
    Navigator.pop(dialogContext);
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Refer Donor — Coming Soon'),
        behavior: SnackBarBehavior.floating,
        backgroundColor: Color.fromARGB(255, 247, 229, 231),
      ),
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
      onReferDonor: () {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Refer Donor — Coming Soon'),
            behavior: SnackBarBehavior.floating,
            backgroundColor: Color.fromARGB(255, 247, 229, 231),
          ),
        );
      },
    );
  }

  void _showBloodTypeMismatchModal(BloodRequestModel request) {
    showGeneralDialog<void>(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'Blood Type Not Match',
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
                padding: const EdgeInsets.fromLTRB(24, 26, 24, 24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Image.asset(
                      'assets/images/sad_blood.png',
                      height: 86,
                      errorBuilder: (_, _, _) => const Icon(
                        Icons.water_drop,
                        size: 58,
                        color: AppColors.accent_color,
                      ),
                    ),
                    const SizedBox(height: 14),
                    const Text(
                      'Blood Type Not Match',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontFamily: AppTextStyles.fontFamily,
                        fontSize: 19,
                        fontWeight: FontWeight.w700,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'You cannot directly respond to this ${request.bloodType} request, but you may refer another donor.',
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontFamily: AppTextStyles.fontFamily,
                        fontSize: 12,
                        height: 1.45,
                        color: AppColors.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 22),
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: FilledButton.icon(
                        onPressed: () => _showReferDonorComingSoon(dialogContext),
                        icon: const Icon(Icons.share_outlined, size: 17),
                        label: const Text('Refer Donor'),
                      ),
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: TextButton(
                        onPressed: () => Navigator.pop(dialogContext),
                        style: TextButton.styleFrom(
                          backgroundColor: const Color(0xFFF0F0F0),
                          foregroundColor: AppColors.textMuted,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        child: const Text(
                          'Not Now',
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

  void _showScreeningNotice(BloodRequestModel request) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      builder: (sheetContext) => RequestNoticeSheet(
        onStart: () {
          Navigator.pop(sheetContext);
          _showEligibilityScreening(request);
        },
      ),
    );
  }

  void _showEligibilityScreening(BloodRequestModel request) {
    final drive = DonationDriveInfo(
      id: request.id ?? 'request',
      title: '${request.bloodType} Blood Request',
      location: request.hospitalName,
      municipality: request.hospitalAddress,
      date:
          '${request.dateNeeded.month}/${request.dateNeeded.day}/${request.dateNeeded.year}',
      time: '9:00 AM - 5:00 PM',
      currentDonors: request.registeredCount,
      maxDonors: request.unitsNeeded,
      imageUrl: '',
      state: DriveState.open,
    );
    showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (dialogContext) => EligibilitySheet(
        drive: drive,
        onBack: () => Navigator.pop(dialogContext),
        onSuccess: () => _respondToRequest(request),
      ),
    );
  }

  Future<void> _respondToRequest(BloodRequestModel request) async {
    try {
      await _apiClient.post(
        '/api/v1/blood-requests/${request.id}/join',
        const <String, dynamic>{},
      );
    } catch (e) {
      if (!mounted) return;
      _showErrorSnackBar(_errorMessageOf(e));
      return;
    }

    if (!mounted) return;

    final requestId = request.id;
    if (requestId != null) {
      UserSession().joinedRequestIds.add(requestId);
    }

    _setRequestStatus(request, 'responded');
    _showRespondSuccess();
    _loadStats();
  }

  void _cancelResponse(BloodRequestModel request) async {
    try {
      await _apiClient.patch(
        '/api/v1/blood-requests/${request.id}/cancel-participation',
        const <String, dynamic>{},
      );
    } catch (e) {
      if (!mounted) return;
      _showErrorSnackBar(_errorMessageOf(e));
      return;
    }

    if (!mounted) return;

    UserSession().joinedRequestIds.remove(request.id);

    _setRequestStatus(request, 'active');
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
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          backgroundColor: const Color(0xFFB42318),
          behavior: SnackBarBehavior.floating,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          content: Text(
            message,
            style: const TextStyle(
              fontFamily: AppTextStyles.fontFamily,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
      );
  }

  void _showCancelRegistrationModal(BloodRequestModel request) {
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
              insetPadding: const EdgeInsets.symmetric(horizontal: 26),
              backgroundColor: Colors.white,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(28),
              ),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(26, 32, 26, 28),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      height: 60,
                      width: 60,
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
                    const SizedBox(height: 22),
                    const Text(
                      'Cancel Registration?',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontFamily: AppTextStyles.fontFamily,
                        fontSize: 20,
                        fontWeight: FontWeight.w700,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 10),
                    const Text(
                      "You're about to cancel your registration. Your slot will be released, but you may register again if registration is still open.",
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontFamily: AppTextStyles.fontFamily,
                        fontSize: 12,
                        height: 1.45,
                        color: AppColors.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 28),
                    SizedBox(
                      width: double.infinity,
                      height: 50,
                      child: FilledButton(
                        onPressed: () => Navigator.pop(dialogContext),
                        child: const Text('Keep Registration'),
                      ),
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      width: double.infinity,
                      height: 50,
                      child: TextButton(
                        onPressed: () {
                          Navigator.pop(dialogContext);
                          _cancelResponse(request);
                        },
                        style: TextButton.styleFrom(
                          backgroundColor: const Color(0xFFF0F0F0),
                          foregroundColor: AppColors.textMuted,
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

  void _setRequestStatus(BloodRequestModel request, String status) {
    final index = _allRequests.indexWhere((item) => item.id == request.id);
    if (index < 0) return;
    setState(() {
      _allRequests[index] = request.copyWith(
        status: status,
        statusMessage: status == 'cancelled'
            ? 'You cancelled your response to this blood request.'
            : request.statusMessage,
      );
    });
  }

  void _showRespondSuccess() {
    showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (dialogContext) => Dialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(28, 26, 28, 28),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Image.asset(
                'assets/images/happy_blood.png',
                height: 110,
                errorBuilder: (_, _, _) => const Icon(
                  Icons.favorite,
                  size: 64,
                  color: AppColors.accent_color,
                ),
              ),
              const SizedBox(height: 16),
              const Text(
                'Successfully Responded',
                style: AppTextStyles.headingMedium,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 10),
              const Text(
                'Your response has been recorded. You are now listed as a potential donor for this blood request.',
                style: AppTextStyles.muted,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                height: 52,
                child: FilledButton(
                  onPressed: () => Navigator.pop(dialogContext),
                  child: const Text('Done'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}