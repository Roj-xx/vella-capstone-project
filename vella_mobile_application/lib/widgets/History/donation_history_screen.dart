import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../../services/api_client.dart';
import '../../services/auth_service.dart';
import '../../services/user_session.dart';
import '../profile/donor_status.dart';

enum _SortOrder { newestFirst, oldestFirst }

class _HistoryEntry {
  final String month; // e.g. "JUNE"
  final String day; // e.g. "20"
  final String category;
  final String title;
  final String location;
  final String status; // e.g. "Completed" / "Fulfilled"

  const _HistoryEntry({
    required this.month,
    required this.day,
    required this.category,
    required this.title,
    required this.location,
    required this.status,
  });
}

class _HistoryYearGroup {
  final int year;
  final int ageMarker;
  final List<_HistoryEntry> entries;

  const _HistoryYearGroup({
    required this.year,
    required this.ageMarker,
    required this.entries,
  });

  int get completedDonations =>
      entries.where((e) => e.category == 'DONATION DRIVE').length;

  int get fulfilledRequests =>
      entries.where((e) => e.category == 'BLOOD REQUEST').length;
}

final List<_HistoryYearGroup> _mockDonationHistory = [
  _HistoryYearGroup(
    year: 2026,
    ageMarker: 26,
    entries: const [
      _HistoryEntry(
        month: 'JUNE',
        day: '20',
        category: 'DONATION DRIVE',
        title: 'National Blood Donor Month',
        location: 'MarSU Gymnasium · Boac',
        status: 'Completed',
      ),
      _HistoryEntry(
        month: 'AUGUST',
        day: '10',
        category: 'BLOOD REQUEST',
        title: 'B+ Needed',
        location: 'Torrijos Hospital · Torrijos',
        status: 'Fulfilled',
      ),
      _HistoryEntry(
        month: 'NOVEMBER',
        day: '10',
        category: 'BLOOD REQUEST',
        title: 'B+ Needed',
        location: 'Torrijos Hospital · Torrijos',
        status: 'Fulfilled',
      ),
    ],
  ),
  _HistoryYearGroup(
    year: 2025,
    ageMarker: 25,
    entries: const [
      _HistoryEntry(
        month: 'MARCH',
        day: '14',
        category: 'DONATION DRIVE',
        title: 'Summer Blood Drive',
        location: 'Boac Covered Court · Boac',
        status: 'Completed',
      ),
      _HistoryEntry(
        month: 'JULY',
        day: '02',
        category: 'DONATION DRIVE',
        title: 'Bakas ng Bayani Drive',
        location: 'Gasan Municipal Hall · Gasan',
        status: 'Completed',
      ),
      _HistoryEntry(
        month: 'OCTOBER',
        day: '21',
        category: 'BLOOD REQUEST',
        title: 'O- Needed',
        location: 'Marinduque Provincial Hospital · Boac',
        status: 'Fulfilled',
      ),
    ],
  ),
  _HistoryYearGroup(
    year: 2024,
    ageMarker: 24,
    entries: const [
      _HistoryEntry(
        month: 'FEBRUARY',
        day: '09',
        category: 'DONATION DRIVE',
        title: 'Love Month Blood Drive',
        location: 'Sta. Cruz Gymnasium · Sta. Cruz',
        status: 'Completed',
      ),
      _HistoryEntry(
        month: 'JUNE',
        day: '17',
        category: 'DONATION DRIVE',
        title: 'National Blood Donor Month',
        location: 'MarSU Gymnasium · Boac',
        status: 'Completed',
      ),
      _HistoryEntry(
        month: 'SEPTEMBER',
        day: '05',
        category: 'BLOOD REQUEST',
        title: 'A+ Needed',
        location: 'Torrijos Hospital · Torrijos',
        status: 'Fulfilled',
      ),
    ],
  ),
  _HistoryYearGroup(
    year: 2023,
    ageMarker: 23,
    entries: const [
      _HistoryEntry(
        month: 'APRIL',
        day: '11',
        category: 'DONATION DRIVE',
        title: 'Buwan ng Dugo Drive',
        location: 'Mogpog Plaza · Mogpog',
        status: 'Completed',
      ),
      _HistoryEntry(
        month: 'AUGUST',
        day: '28',
        category: 'DONATION DRIVE',
        title: 'Kadayawan Blood Drive',
        location: 'Buenavista Gymnasium · Buenavista',
        status: 'Completed',
      ),
      _HistoryEntry(
        month: 'DECEMBER',
        day: '03',
        category: 'BLOOD REQUEST',
        title: 'B+ Needed',
        location: 'Torrijos Hospital · Torrijos',
        status: 'Fulfilled',
      ),
    ],
  ),
  _HistoryYearGroup(
    year: 2022,
    ageMarker: 22,
    entries: const [
      _HistoryEntry(
        month: 'MAY',
        day: '19',
        category: 'DONATION DRIVE',
        title: 'First-Time Donor Drive',
        location: 'Boac Covered Court · Boac',
        status: 'Completed',
      ),
      _HistoryEntry(
        month: 'SEPTEMBER',
        day: '30',
        category: 'DONATION DRIVE',
        title: 'Harvest Season Drive',
        location: 'Sta. Cruz Gymnasium · Sta. Cruz',
        status: 'Completed',
      ),
      _HistoryEntry(
        month: 'NOVEMBER',
        day: '15',
        category: 'BLOOD REQUEST',
        title: 'O+ Needed',
        location: 'Marinduque Provincial Hospital · Boac',
        status: 'Fulfilled',
      ),
    ],
  ),
];

const List<String> _monthNames = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
  'OCTOBER',
  'NOVEMBER',
  'DECEMBER',
];

DateTime? _parseDonationDate(dynamic value) {
  if (value == null) return null;
  if (value is String) {
    final parsed = DateTime.tryParse(value);
    if (parsed != null) return parsed;
    final m = RegExp(r'(\d{1,2})[/-](\d{1,2})[/-](\d{4})').firstMatch(value);
    if (m != null) {
      return DateTime(
        int.parse(m.group(3)!),
        int.parse(m.group(1)!),
        int.parse(m.group(2)!),
      );
    }
    return null;
  }
  if (value is num) {
    return DateTime.fromMillisecondsSinceEpoch(
      (value.toDouble() * (value > 1e12 ? 1 : 1000)).round(),
    );
  }
  if (value is Map && value['_seconds'] != null) {
    try {
      return DateTime.fromMillisecondsSinceEpoch(
        (value['_seconds'] as num).toInt() * 1000,
      );
    } catch (_) {
      return null;
    }
  }
  return null;
}

String _formatMonthDay(DateTime date) {
  return '${_monthNames[date.month - 1]} ${date.day.toString().padLeft(2, '0')}';
}

String _statusLabelFor(String donationType, String rawStatus) {
  final status = rawStatus.toLowerCase();
  final isDrive = donationType == 'drive';
  switch (status) {
    case 'completed':
      return isDrive ? 'Completed' : 'Fulfilled';
    case 'cancelled':
      return 'Cancelled';
    case 'rescheduled':
      return 'Rescheduled';
    case 'postponed':
      return 'Rescheduled';
    case 'upcoming':
      return 'Upcoming';
    case 'ongoing':
      return 'Ongoing';
    case 'fulfilled':
      return 'Fulfilled';
    default:
      if (status.isEmpty) return '';
      return status[0].toUpperCase() + status.substring(1);
  }
}

List<_HistoryYearGroup> _groupsFromApiRecords(List<dynamic> records) {
  final Map<int, List<_HistoryEntry>> byYear = {};
  for (final raw in records) {
    if (raw is! Map<String, dynamic>) continue;
    final date = _parseDonationDate(raw['donationDate']);
    if (date == null) continue;
    final isDrive = raw['donationType'] == 'drive';
    final monthDay = _formatMonthDay(date);
    final parts = monthDay.split(' ');
    byYear.putIfAbsent(date.year, () => []).add(
          _HistoryEntry(
            month: parts[0],
            day: parts[1],
            category: isDrive ? 'DONATION DRIVE' : 'BLOOD REQUEST',
            title: (raw['title'] ?? '').toString(),
            location: (raw['location'] ?? '').toString(),
            status: _statusLabelFor(
              (raw['donationType'] ?? '').toString(),
              (raw['eventStatus'] ?? '').toString(),
            ),
          ),
        );
  }

  final years = byYear.keys.toList()..sort((a, b) => b.compareTo(a));
  return years
      .map(
        (year) => _HistoryYearGroup(
          year: year,
          ageMarker: year,
          entries: byYear[year]!,
        ),
      )
      .toList();
}

String _formatLastDonationDate(DateTime date) {
  const abbreviated = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return '${abbreviated[date.month - 1]} ${date.day}, ${date.year}';
}

class DonationHistoryScreen extends StatefulWidget {
  const DonationHistoryScreen({super.key});

  @override
  State<DonationHistoryScreen> createState() => _DonationHistoryScreenState();
}

class _DonationHistoryScreenState extends State<DonationHistoryScreen>
    with SingleTickerProviderStateMixin {
  _SortOrder _sortOrder = _SortOrder.newestFirst;

  final ApiClient _apiClient = ApiClient();

  VellaUser get _user =>
      UserSession().currentUser ?? UserSession().defaultMockUser;

  List<_HistoryYearGroup> _groups = List.of(_mockDonationHistory);
  int _totalDonations = _mockDonationHistory
      .fold<int>(0, (sum, g) => sum + g.entries.length);
  String _lastDonationDate = '';

  final Set<int> _expandedYears = {};

  final TextEditingController _searchController = TextEditingController();
  final GlobalKey _sortButtonKey = GlobalKey();
  String _query = '';

  late final AnimationController _entranceController;

  @override
  void initState() {
    super.initState();
    _entranceController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 700),
    );
    _loadHistory();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _entranceController.forward();
    });
  }

  Future<void> _loadHistory() async {
    List<_HistoryYearGroup> loaded = List.of(_mockDonationHistory);
    int totalDonations = _mockDonationHistory
        .fold<int>(0, (sum, g) => sum + g.entries.length);
    String lastDate = '';

    try {
      if (await AuthService.isSignedIn()) {
        final response = await _apiClient
            .get('/api/v1/users/me/donation-history');
        final items = response['data'] as List<dynamic>? ?? [];
        loaded = _groupsFromApiRecords(items);
        totalDonations = loaded.fold<int>(0, (sum, g) => sum + g.entries.length);
        if (loaded.isNotEmpty && loaded.first.entries.isNotEmpty) {
          final entry = loaded.first.entries.first;
          final date = _parseDonationDateFromEntry(loaded.first.year, entry);
          if (date != null) {
            lastDate = _formatLastDonationDate(date);
          }
        }
      }
    } catch (e) {
      debugPrint('Failed to load donation history: $e');
    }

    if (!mounted) return;
    setState(() {
      _groups = loaded;
      _totalDonations = totalDonations;
      if (lastDate.isNotEmpty) {
        _lastDonationDate = lastDate;
      } else if (_user.lastDonationDate.isNotEmpty) {
        _lastDonationDate = _user.lastDonationDate;
      }
      if (loaded.isNotEmpty) {
        final latest = loaded.map((g) => g.year).reduce((a, b) => a > b ? a : b);
        _expandedYears
          ..clear()
          ..add(latest);
      }
    });
  }

  DateTime? _parseDonationDateFromEntry(int year, _HistoryEntry entry) {
    final monthIndex = _monthNames.indexOf(entry.month);
    if (monthIndex < 0) return null;
    final day = int.tryParse(entry.day);
    if (day == null) return null;
    return DateTime(year, monthIndex + 1, day);
  }

  @override
  void dispose() {
    _searchController.dispose();
    _entranceController.dispose();
    super.dispose();
  }

  List<_HistoryYearGroup> get _visibleGroups {
    final groups = List<_HistoryYearGroup>.from(_groups)
      ..sort((a, b) => _sortOrder == _SortOrder.newestFirst
          ? b.year.compareTo(a.year)
          : a.year.compareTo(b.year));

    if (_query.isEmpty) return groups;

    final q = _query.toLowerCase();
    return groups
        .map((g) {
          final filtered = g.entries
              .where((e) =>
                  e.title.toLowerCase().contains(q) ||
                  e.location.toLowerCase().contains(q) ||
                  e.category.toLowerCase().contains(q))
              .toList();
          return _HistoryYearGroup(
            year: g.year,
            ageMarker: g.ageMarker,
            entries: filtered,
          );
        })
        .where((g) => g.entries.isNotEmpty)
        .toList();
  }

  void _toggleYear(int year) {
    setState(() {
      if (_expandedYears.contains(year)) {
        _expandedYears.remove(year);
      } else {
        _expandedYears.add(year);
      }
    });
  }

  Future<void> _openSortMenu() async {
    final RenderBox button =
        _sortButtonKey.currentContext!.findRenderObject() as RenderBox;
    final RenderBox overlay =
        Overlay.of(context).context.findRenderObject() as RenderBox;

    final position = RelativeRect.fromRect(
      Rect.fromPoints(
        button.localToGlobal(
          Offset(0, button.size.height + 6),
          ancestor: overlay,
        ),
        button.localToGlobal(
          button.size.bottomRight(Offset.zero) + const Offset(0, 6),
          ancestor: overlay,
        ),
      ),
      Offset.zero & overlay.size,
    );

    final selected = await showMenu<_SortOrder>(
      context: context,
      position: position,
      color: Colors.white,
      elevation: 8,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      items: [
        PopupMenuItem<_SortOrder>(
          enabled: false,
          height: 32,
          child: Row(
            children: const [
              Icon(Icons.swap_vert_rounded, size: 14, color: Color(0xFF101828)),
              SizedBox(width: 6),
              Text(
                'Sort by',
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF101828),
                ),
              ),
            ],
          ),
        ),
        const PopupMenuDivider(height: 1),
        _sortMenuItem(_SortOrder.newestFirst, 'Newest First'),
        _sortMenuItem(_SortOrder.oldestFirst, 'Oldest First'),
      ],
    );

    if (selected != null && selected != _sortOrder) {
      setState(() => _sortOrder = selected);
    }
  }

  PopupMenuItem<_SortOrder> _sortMenuItem(_SortOrder order, String label) {
    final bool isActive = order == _sortOrder;
    return PopupMenuItem<_SortOrder>(
      value: order,
      height: 34,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
        decoration: BoxDecoration(
          color: isActive ? const Color(0xFFFFF1F1) : Colors.transparent,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Row(
          children: [
            Expanded(
              child: Text(
                label,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: isActive
                      ? AppColors.accent_color
                      : const Color(0xFF344054),
                ),
              ),
            ),
            if (isActive)
              const Icon(Icons.check_rounded,
                  size: 13, color: AppColors.accent_color),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final groups = _visibleGroups;
    final int totalSections = groups.isEmpty ? 3 : groups.length + 2;

    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildHeader(context),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _EntranceItem(
                      controller: _entranceController,
                      index: 0,
                      total: totalSections,
                      child: _buildStatsCard(),
                    ),
                    const SizedBox(height: 14),
                    _EntranceItem(
                      controller: _entranceController,
                      index: 1,
                      total: totalSections,
                      child: _buildSearchAndSortRow(),
                    ),
                    const SizedBox(height: 18),
                    if (groups.isEmpty)
                      _EntranceItem(
                        controller: _entranceController,
                        index: 2,
                        total: totalSections,
                        child: _buildNoResults(),
                      )
                    else
                      ...List.generate(groups.length, (index) {
                        final group = groups[index];
                        final isLast = index == groups.length - 1;
                        return _EntranceItem(
                          controller: _entranceController,
                          index: index + 2,
                          total: totalSections,
                          child: _YearTimelineGroup(
                            key: ValueKey(group.year),
                            group: group,
                            isExpanded: _query.isNotEmpty ||
                                _expandedYears.contains(group.year),
                            isLast: isLast,
                            onToggle: () => _toggleYear(group.year),
                          ),
                        );
                      }),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(8, 4, 16, 4),
      child: Row(
        children: [
          IconButton(
            onPressed: () => Navigator.of(context).maybePop(),
            icon: const Icon(Icons.arrow_back_rounded,
                color: Color(0xFF101828), size: 20),
            constraints: const BoxConstraints(),
            padding: const EdgeInsets.all(8),
          ),
          const SizedBox(width: 2),
          Text(
            'Donation History',
            style: AppTextStyles.headingSmall.copyWith(
              fontSize: 15,
              color: const Color(0xFF101828),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStatsCard() {
    final totalVerifiedDonations = _totalDonations;
    final lastDonationDate =
        _lastDonationDate.isNotEmpty ? _lastDonationDate : '—';
    final eligibleNow = isCurrentlyEligibleFrom(_user.lastDonationDate);
    final nextEligible = nextEligibleDateFrom(_user.lastDonationDate);
    final daysRemaining =
        nextEligible == null ? 0 : nextEligible.difference(DateTime.now()).inDays;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: _statColumn(
                  icon: Icons.water_drop_outlined,
                  label: 'TOTAL VERIFIED\nDONATIONS',
                  value: '$totalVerifiedDonations',
                ),
              ),
              const SizedBox(
                height: 38,
                child: VerticalDivider(color: Color(0xFFEAECF0), width: 1),
              ),
              Expanded(
                child: _statColumn(
                  icon: Icons.calendar_today_outlined,
                  label: 'LAST DONATION\nDATE',
                  value: lastDonationDate,
                  isDate: true,
                ),
              ),
              const SizedBox(
                height: 38,
                child: VerticalDivider(color: Color(0xFFEAECF0), width: 1),
              ),
              Expanded(
                child: _statColumn(
                  icon: Icons.history_rounded,
                  label: 'NEXT\nELIGIBLE',
                  value: '',
                  trailing: Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: eligibleNow
                          ? const Color(0xFFD1FADF)
                          : const Color(0xFFFFF3D6),
                      borderRadius: BorderRadius.circular(100),
                    ),
                    child: Text(
                      eligibleNow ? 'Eligible Now' : '$daysRemaining days Remaining',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: 8.5,
                        fontWeight: FontWeight.w700,
                        color: eligibleNow
                            ? const Color(0xFF027A48)
                            : const Color(0xFFB54708),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: const Color(0xFFFFF7F7),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Recent Summary',
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF101828),
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        eligibleNow
                            ? "You're ready for your next blood donation."
                            : 'Your next eligible donation date is $lastDonationDate.',
                        style: const TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: 9.5,
                          color: Color(0xFF667085),
                        ),
                      ),
                    ],
                  ),
                ),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: const [
                    Text(
                      'View Complete History',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: 9.5,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFFB42318),
                      ),
                    ),
                    SizedBox(width: 2),
                    Icon(Icons.arrow_forward_rounded,
                        size: 10, color: Color(0xFFB42318)),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _statColumn({
    required IconData icon,
    required String label,
    required String value,
    Widget? trailing,
    bool isDate = false,
  }) {
    return Column(
      children: [
        Container(
          width: 28,
          height: 28,
          decoration: const BoxDecoration(
            color: Color(0xFFFFF1F1),
            shape: BoxShape.circle,
          ),
          child: Icon(icon, size: 13, color: const Color(0xFFB42318)),
        ),
        const SizedBox(height: 6),
        Text(
          label,
          textAlign: TextAlign.center,
          style: const TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: 7.5,
            fontWeight: FontWeight.w600,
            color: Color(0xFF98A2B3),
            letterSpacing: 0.2,
          ),
        ),
        const SizedBox(height: 4),
        trailing ??
            Text(
              value,
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: isDate ? 11 : 16,
                fontWeight: FontWeight.w700,
                color: const Color(0xFF101828),
              ),
            ),
      ],
    );
  }

  Widget _buildSearchAndSortRow() {
    return Row(
      children: [
        Expanded(
          child: Container(
            height: 38,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(100),
              border: Border.all(color: const Color(0xFFEAECF0)),
            ),
            child: Row(
              children: [
                const Icon(Icons.search_rounded,
                    size: 16, color: Color(0xFF98A2B3)),
                const SizedBox(width: 6),
                Expanded(
                  child: TextField(
                    controller: _searchController,
                    onChanged: (value) =>
                        setState(() => _query = value.trim()),
                    style: const TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: 11.5,
                      color: Color(0xFF344054),
                    ),
                    decoration: const InputDecoration(
                      isCollapsed: true,
                      border: InputBorder.none,
                      hintText: 'Search donation history...',
                      hintStyle: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: 11.5,
                        color: Color(0xFF98A2B3),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(width: 8),
        GestureDetector(
          key: _sortButtonKey,
          onTap: _openSortMenu,
          child: Container(
            height: 38,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(100),
              border: Border.all(color: const Color(0xFFEAECF0)),
            ),
            child: const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.swap_vert_rounded,
                    size: 15, color: Color(0xFF344054)),
                SizedBox(width: 4),
                Text(
                  'Sort by',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF344054),
                  ),
                ),
                SizedBox(width: 2),
                Icon(Icons.keyboard_arrow_down_rounded,
                    size: 15, color: Color(0xFF344054)),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildNoResults() {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 32),
      child: Center(
        child: Column(
          children: [
            const Icon(Icons.search_off_rounded,
                size: 28, color: Color(0xFF98A2B3)),
            const SizedBox(height: 8),
            Text(
              'No records match "$_query"',
              style: const TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 11,
                color: Color(0xFF667085),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _EntranceItem extends StatelessWidget {
  final AnimationController controller;
  final int index;
  final int total;
  final Widget child;

  const _EntranceItem({
    required this.controller,
    required this.index,
    required this.total,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    final double start = total <= 1 ? 0.0 : (index / total) * 0.55;
    final double end = (start + 0.55).clamp(0.0, 1.0);

    final Animation<double> anim = CurvedAnimation(
      parent: controller,
      curve: Interval(start, end, curve: Curves.easeOutCubic),
    );

    return AnimatedBuilder(
      animation: anim,
      builder: (context, c) {
        final double v = anim.value.clamp(0.0, 1.0);
        return Opacity(
          opacity: v,
          child: Transform.translate(
            offset: Offset(0, (1 - v) * 22),
            child: c,
          ),
        );
      },
      child: child,
    );
  }
}

class _YearTimelineGroup extends StatefulWidget {
  final _HistoryYearGroup group;
  final bool isExpanded;
  final bool isLast;
  final VoidCallback onToggle;

  const _YearTimelineGroup({
    super.key,
    required this.group,
    required this.isExpanded,
    required this.isLast,
    required this.onToggle,
  });

  @override
  State<_YearTimelineGroup> createState() => _YearTimelineGroupState();
}

class _YearTimelineGroupState extends State<_YearTimelineGroup>
    with SingleTickerProviderStateMixin {
  static const Duration _duration = Duration(milliseconds: 650);

  static const Color _inactiveCircleBg = Color(0xFFEAECF0);
  static const Color _inactiveCircleFg = Color(0xFF98A2B3);
  static const Color _inactiveLine = Color(0xFFEAECF0);

  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(vsync: this, duration: _duration);
    if (widget.isExpanded) {
      _controller.value = 1;
    }
  }

  @override
  void didUpdateWidget(covariant _YearTimelineGroup oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.isExpanded != oldWidget.isExpanded) {
      if (widget.isExpanded) {
        _controller.forward();
      } else {
        _controller.reverse();
      }
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final group = widget.group;

    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        final double t = Curves.easeInOutCubic.transform(_controller.value);

        final Color circleColor =
            Color.lerp(_inactiveCircleBg, AppColors.accent_color, t)!;
        final Color circleTextColor =
            Color.lerp(_inactiveCircleFg, Colors.white, t)!;
        final Color lineColor =
            Color.lerp(_inactiveLine, AppColors.accent_color, t)!;

        return IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                width: 34,
                child: Column(
                  children: [
                    Container(
                      width: 34,
                      height: 34,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: circleColor,
                        shape: BoxShape.circle,
                      ),
                      child: Text(
                        '${group.ageMarker}',
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: circleTextColor,
                        ),
                      ),
                    ),
                    if (!widget.isLast)
                      Expanded(
                        child: Container(
                          width: 2,
                          margin: const EdgeInsets.symmetric(vertical: 3),
                          color: lineColor,
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Padding(
                  padding: EdgeInsets.only(bottom: widget.isLast ? 0 : 18),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: widget.onToggle,
                        child: Padding(
                          padding: const EdgeInsets.only(top: 7),
                          child: Row(
                            children: [
                              Transform.rotate(
                                angle: t * (math.pi / 2),
                                child: const Icon(
                                  Icons.chevron_right_rounded,
                                  size: 18,
                                  color: Color(0xFF667085),
                                ),
                              ),
                              const SizedBox(width: 3),
                              Text(
                                '${group.year}',
                                style: const TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: 15,
                                  fontWeight: FontWeight.w800,
                                  color: Color(0xFF101828),
                                ),
                              ),
                              const SizedBox(width: 6),
                              Text(
                                '${group.entries.length} Donation records',
                                style: const TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: 10,
                                  color: Color(0xFF98A2B3),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 5,
                        runSpacing: 5,
                        children: [
                          if (group.completedDonations > 0)
                            _summaryBadge(
                              label:
                                  '${group.completedDonations} Completed Donations',
                              bg: const Color(0xFFFFE0E0),
                              fg: const Color(0xFFB42318),
                            ),
                          if (group.fulfilledRequests > 0)
                            _summaryBadge(
                              label:
                                  '${group.fulfilledRequests} Blood Request Fulfilled',
                              bg: const Color(0xFFEAE5FF),
                              fg: const Color(0xFF5925DC),
                            ),
                        ],
                      ),
                      SizeTransition(
                        sizeFactor: CurvedAnimation(
                          parent: _controller,
                          curve: Curves.easeInOutCubic,
                        ),
                        alignment: Alignment.topCenter,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const SizedBox(height: 14),
                            ...List.generate(group.entries.length, (i) {
                              return _AnimatedHistoryEntry(
                                controller: _controller,
                                index: i,
                                total: group.entries.length,
                                entry: group.entries[i],
                                isLastEntry: i == group.entries.length - 1,
                              );
                            }),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _summaryBadge({
    required String label,
    required Color bg,
    required Color fg,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(100),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontFamily: 'GoogleSans',
          fontSize: 9,
          fontWeight: FontWeight.w700,
          color: fg,
        ),
      ),
    );
  }
}

class _AnimatedHistoryEntry extends StatelessWidget {
  final AnimationController controller;
  final int index;
  final int total;
  final _HistoryEntry entry;
  final bool isLastEntry;

  const _AnimatedHistoryEntry({
    required this.controller,
    required this.index,
    required this.total,
    required this.entry,
    required this.isLastEntry,
  });

  @override
  Widget build(BuildContext context) {
    final double start = total <= 1 ? 0.0 : (index / total) * 0.5;
    final double end = (start + 0.6).clamp(0.0, 1.0);

    final Animation<double> itemAnim = CurvedAnimation(
      parent: controller,
      curve: Interval(start, end, curve: Curves.easeOutCubic),
    );

    return AnimatedBuilder(
      animation: itemAnim,
      builder: (context, _) {
        final double v = itemAnim.value.clamp(0.0, 1.0);

        return Padding(
          padding: EdgeInsets.only(bottom: isLastEntry ? 0 : 22),
          child: IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  width: 46,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Opacity(
                        opacity: v,
                        child: Transform.translate(
                          offset: Offset(0, (1 - v) * 10),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                entry.month,
                                style: const TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: 8,
                                  fontWeight: FontWeight.w700,
                                  color: Color(0xFF98A2B3),
                                  letterSpacing: 0.3,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                entry.day,
                                style: const TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: 15,
                                  fontWeight: FontWeight.w800,
                                  color: Color(0xFF101828),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      if (!isLastEntry)
                        Expanded(
                          child: Padding(
                            padding: const EdgeInsets.symmetric(vertical: 6),
                            child: Transform(
                              alignment: Alignment.topCenter,
                              transform: Matrix4.diagonal3Values(1, v, 1),
                              child: Container(
                                width: 1.4,
                                height: double.infinity,
                                color: const Color(0xFFFFC9C9),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Opacity(
                    opacity: v,
                    child: Transform.translate(
                      offset: Offset(0, (1 - v) * 12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            entry.category,
                            style: const TextStyle(
                              fontFamily: 'GoogleSans',
                              fontSize: 8.5,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF98A2B3),
                              letterSpacing: 0.3,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            entry.title,
                            style: const TextStyle(
                              fontFamily: 'GoogleSans',
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF101828),
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            entry.location,
                            style: const TextStyle(
                              fontFamily: 'GoogleSans',
                              fontSize: 10.5,
                              color: Color(0xFF667085),
                            ),
                          ),
                          const SizedBox(height: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: const Color(0xFFD1FADF),
                              borderRadius: BorderRadius.circular(100),
                              border: Border.all(
                                  color: const Color(0xFFA6F4C5), width: 1),
                            ),
                            child: Text(
                              entry.status,
                              style: const TextStyle(
                                fontFamily: 'GoogleSans',
                                fontSize: 9.5,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFF027A48),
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
      },
    );
  }
}