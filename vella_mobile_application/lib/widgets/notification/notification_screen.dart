import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/theme.dart';
import '../../services/notification_center.dart';
import '../../services/notification_service.dart';

/// Ang "Notifications" screen — dito dinadala ang user kapag tinap niya
/// ang notification bell icon sa kahit anong screen ng app.
class NotificationScreen extends StatefulWidget {
  final void Function(String route, String notificationId)? onNotificationAction;

  const NotificationScreen({super.key, this.onNotificationAction});

  @override
  State<NotificationScreen> createState() => _NotificationScreenState();
}

enum _FilterTab { all, unread }

enum _SortOrder { newestFirst, oldestFirst }

class _NotificationScreenState extends State<NotificationScreen> {
  _FilterTab _filter = _FilterTab.all;
  _SortOrder _sort = _SortOrder.newestFirst;

  final GlobalKey _sortButtonKey = GlobalKey();

  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    if (mounted) setState(() => _loading = true);
    await NotificationCenter.instance.refresh();
    if (mounted) {
      setState(() => _loading = false);
    }
  }

  int get _unreadCount => NotificationCenter.instance.unreadCount;

  bool get _isCompact => MediaQuery.of(context).size.width < 360;

  List<_NotificationItem> get _visibleNotifications {
    final mapped =
        NotificationCenter.instance.items.map(_itemFromApi).toList();
    final list = _filter == _FilterTab.unread
        ? mapped.where((n) => !n.isRead).toList()
        : mapped;
    if (_sort == _SortOrder.oldestFirst) {
      return list.reversed.toList();
    }
    return list;
  }

  List<MapEntry<String, List<_NotificationItem>>> get _groupedNotifications {
    final Map<String, List<_NotificationItem>> groups = {};
    for (final item in _visibleNotifications) {
      groups.putIfAbsent(item.dateGroup, () => []).add(item);
    }
    return groups.entries.toList();
  }

  _NotificationItem _itemFromApi(AppNotification api) {
    return _NotificationItem(
      id: api.id,
      type: _typeForApi(api.type),
      dateGroup: _dateGroupFor(api.createdAt),
      title: api.title,
      message: api.message,
      time: _timeLabelFor(api.createdAt),
      isRead: api.isRead,
      url: api.url,
    );
  }

  _NotificationType _typeForApi(String apiType) {
    switch (apiType) {
      case 'new_application':
      case 'application_incomplete':
        return _NotificationType.donationDrive;
      case 'application_approved':
        return _NotificationType.verifiedDonor;
      case 'application_rejected':
        return _NotificationType.applicationRejected;
      case 'announcement':
        return _NotificationType.announcement;
      case 'drive_created':
      case 'drive_updated':
      case 'drive_rescheduled':
      case 'drive_cancelled':
        return _NotificationType.donationDrive;
      case 'eligibility_reminder':
        return _NotificationType.donationDrive;
      case 'learn_content_published':
        return _NotificationType.learn;
      case 'request_created':
      case 'request_updated':
      case 'request_rescheduled':
      case 'request_cancelled':
        return _NotificationType.bloodRequest;
      default:
        return _NotificationType.badge;
    }
  }

  static String _dateGroupFor(DateTime? at) {
    if (at == null) return 'TODAY';
    final now = DateTime.now();
    final date = DateTime(at.year, at.month, at.day);
    final today = DateTime(now.year, now.month, now.day);
    final difference = today.difference(date).inDays;
    if (difference <= 0) return 'TODAY';
    if (difference == 1) return 'YESTERDAY';
    return 'EARLIER';
  }

  static String _timeLabelFor(DateTime? at) {
    if (at == null) return '';
    final now = DateTime.now();
    final difference = now.difference(at);
    if (difference.inMinutes < 1) return 'Just now';
    if (difference.inMinutes < 60) return '${difference.inMinutes}m ago';
    if (_dateGroupFor(at) == 'TODAY') return '${difference.inHours}h ago';
    if (_dateGroupFor(at) == 'YESTERDAY') {
      return 'Yesterday · ${_timeOfDay(at)}';
    }
    return '${_monthDay(at)} · ${_timeOfDay(at)}';
  }

  static String _timeOfDay(DateTime at) {
    final hour = at.hour % 12 == 0 ? 12 : at.hour % 12;
    final minute = at.minute.toString().padLeft(2, '0');
    final period = at.hour < 12 ? 'AM' : 'PM';
    return '$hour:$minute $period';
  }

  static String _monthDay(DateTime at) {
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return '${months[at.month - 1]} ${at.day}';
  }

  void _markAllAsRead() {
    NotificationCenter.instance.markAllRead();
  }

  void _openNotificationDetail(_NotificationItem item) {
    NotificationCenter.instance.markRead(item.id);
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) => _NotificationDetailSheet(
        item: item,
        visual: _visualFor(item.type),
        onGoToRelated: () {
          Navigator.of(sheetContext).pop();
          Navigator.of(context).pop();
          final route = _routeFor(item.type);
          if (widget.onNotificationAction != null) {
            widget.onNotificationAction!(route, item.id);
          } else {
            debugPrint(
              'NotificationScreen: walang onNotificationAction handler '
              'para sa route "$route" (notification id: ${item.id})',
            );
          }
        },
      ),
    );
  }

  void _deleteNotification(_NotificationItem item) {
    NotificationCenter.instance.delete(item.id);
  }

  @override
  Widget build(BuildContext context) {
    final groups = _groupedNotifications;
    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      body: SafeArea(
        child: Column(
          children: [
            _buildHeader(),
            const SizedBox(height: 4),
            _buildFilterRow(),
            const SizedBox(height: 8),
            Expanded(
              child: _loading && groups.isEmpty
                  ? const Center(
                      child: CircularProgressIndicator(
                        color: AppColors.accent_color,
                      ),
                    )
                  : groups.isEmpty
                      ? _buildEmptyState()
                      : RefreshIndicator(
                          onRefresh: () =>
                              NotificationCenter.instance.refresh(),
                          color: AppColors.accent_color,
                          child: ListView.builder(
                            physics:
                                const AlwaysScrollableScrollPhysics(),
                            padding:
                                const EdgeInsets.fromLTRB(20, 4, 20, 24),
                            itemCount: groups.length,
                            itemBuilder: (context, groupIndex) {
                              final group = groups[groupIndex];
                              return Column(
                                crossAxisAlignment:
                                    CrossAxisAlignment.start,
                                children: [
                                  Padding(
                                    padding: EdgeInsets.only(
                                      top: groupIndex == 0 ? 4 : 18,
                                      bottom: 8,
                                      left: 4,
                                    ),
                                    child: Text(
                                      group.key,
                                      style: const TextStyle(
                                        fontFamily: 'GoogleSans',
                                        fontSize: 11,
                                        fontWeight: FontWeight.w700,
                                        letterSpacing: 0.6,
                                        color: Color(0xFF98A2B3),
                                      ),
                                    ),
                                  ),
                                  for (final item in group.value) ...[
                                    _SwipeToDeleteCard(
                                      onDelete: () =>
                                          _deleteNotification(item),
                                      child: _buildNotificationCard(item),
                                    ),
                                    const SizedBox(height: 10),
                                  ],
                                ],
                              );
                            },
                          ),
                        ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader() {
    final bool compact = _isCompact;
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 4),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final double totalWidth = constraints.maxWidth;
          const double backButtonWidth = 36;
          const double gapAfterBack = 8;
          const double gapBeforeAction = 6;
          final bool showMarkAllRead = _unreadCount > 0;

          final double actionMaxWidth = showMarkAllRead
              ? (totalWidth * (compact ? 0.30 : 0.34)).clamp(56.0, compact ? 104.0 : 132.0)
              : 0.0;

          final double titleWidth = (totalWidth -
                  backButtonWidth -
                  gapAfterBack -
                  (showMarkAllRead ? actionMaxWidth + gapBeforeAction : 0.0))
              .clamp(0.0, totalWidth);

          return Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              _circleIcon(
                icon: Icons.arrow_back_ios_new_rounded,
                onTap: () => Navigator.of(context).maybePop(),
              ),
              const SizedBox(width: gapAfterBack),
              SizedBox(
                width: titleWidth,
                child: Text(
                  'Notifications',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: compact ? 16 : 18,
                    fontWeight: FontWeight.w800,
                    color: const Color(0xFF101828),
                  ),
                ),
              ),
              if (showMarkAllRead) ...[
                const SizedBox(width: gapBeforeAction),
                SizedBox(
                  width: actionMaxWidth,
                  child: TextButton(
                    onPressed: _markAllAsRead,
                    style: TextButton.styleFrom(
                      foregroundColor: AppColors.accent_color,
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      minimumSize: Size.zero,
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      alignment: Alignment.centerRight,
                    ),
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: Alignment.centerRight,
                      child: Text(
                        'Mark all as read',
                        maxLines: 1,
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: compact ? 11 : 12.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ],
          );
        },
      ),
    );
  }

  Widget _circleIcon({required IconData icon, required VoidCallback onTap}) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 36,
        height: 36,
        decoration: const BoxDecoration(
          shape: BoxShape.circle,
          color: Color(0xFFF2F4F7),
        ),
        child: Icon(icon, color: const Color(0xFF475467), size: 17),
      ),
    );
  }

  Widget _buildFilterRow() {
    final bool compact = _isCompact;
    final double gap = compact ? 6 : 8;
    final double maxFilterWidth = compact ? 196 : 232;

    return Padding(
      padding: EdgeInsets.symmetric(horizontal: compact ? 16 : 20),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final double totalWidth = constraints.maxWidth;
          final double available = (totalWidth - gap).clamp(0.0, double.infinity);

          final double filterWidth =
              (available * 3 / 5).clamp(0.0, maxFilterWidth);
          final double sortWidth = available - filterWidth;

          return Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              SizedBox(
                width: filterWidth,
                child: _buildSegmentedFilter(filterWidth, compact),
              ),
              SizedBox(width: gap),
              SizedBox(
                width: sortWidth,
                child: _buildSortDropdown(sortWidth, compact),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildSegmentedFilter(double trackWidth, bool compact) {
    final double trackHeight = compact ? 40 : 44;
    const double trackPadding = 4;

    return Container(
      width: trackWidth,
      height: trackHeight,
      padding: const EdgeInsets.all(trackPadding),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(100),
        border: Border.all(color: const Color(0xFFEAECF0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final double innerWidth = constraints.maxWidth;
          final double segmentWidth = innerWidth / 2;

          return Stack(
            children: [
              AnimatedPositioned(
                duration: const Duration(milliseconds: 260),
                curve: Curves.easeOutCubic,
                left: _filter == _FilterTab.all ? 0 : segmentWidth,
                top: 0,
                bottom: 0,
                width: segmentWidth,
                child: Container(
                  decoration: BoxDecoration(
                    color: AppColors.accent_color,
                    borderRadius: BorderRadius.circular(100),
                  ),
                ),
              ),
              Row(
                children: [
                  _segmentLabel(
                    label: 'All',
                    width: segmentWidth,
                    selected: _filter == _FilterTab.all,
                    compact: compact,
                    onTap: () => setState(() => _filter = _FilterTab.all),
                  ),
                  _segmentLabel(
                    label: 'Unread · $_unreadCount',
                    width: segmentWidth,
                    selected: _filter == _FilterTab.unread,
                    compact: compact,
                    onTap: () => setState(() => _filter = _FilterTab.unread),
                  ),
                ],
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _segmentLabel({
    required String label,
    required double width,
    required bool selected,
    required VoidCallback onTap,
    bool compact = false,
  }) {
    return SizedBox(
      width: width,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Center(
          child: AnimatedDefaultTextStyle(
            duration: const Duration(milliseconds: 200),
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: compact ? 11.5 : 12.5,
              fontWeight: FontWeight.w700,
              color: selected ? Colors.white : const Color(0xFF667085),
            ),
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildSortDropdown(double maxWidth, bool compact) {
    return GestureDetector(
      key: _sortButtonKey,
      behavior: HitTestBehavior.opaque,
      onTap: _showSortMenu,
      child: SizedBox(
        width: maxWidth,
        height: compact ? 40 : 44,
        child: FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerRight,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              Text(
                'Sort: ${_sort == _SortOrder.newestFirst ? 'Newest first' : 'Oldest first'}',
                maxLines: 1,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: compact ? 11 : 12,
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF667085),
                ),
              ),
              const SizedBox(width: 2),
              const Icon(Icons.keyboard_arrow_down_rounded, size: 16, color: Color(0xFF667085)),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _showSortMenu() async {
    final RenderBox? button =
        _sortButtonKey.currentContext?.findRenderObject() as RenderBox?;
    final RenderBox? overlay =
        Overlay.of(context).context.findRenderObject() as RenderBox?;
    if (button == null || overlay == null) return;

    final Offset topRight = button.localToGlobal(
      button.size.topRight(Offset.zero),
      ancestor: overlay,
    );
    final Offset bottomRight = button.localToGlobal(
      button.size.bottomRight(const Offset(0, 6)),
      ancestor: overlay,
    );

    final RelativeRect position = RelativeRect.fromRect(
      Rect.fromPoints(topRight, bottomRight),
      Offset.zero & overlay.size,
    );

    final _SortOrder? selected = await showMenu<_SortOrder>(
      context: context,
      position: position,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      items: const [
        PopupMenuItem(
          value: _SortOrder.newestFirst,
          child: Text('Newest first', style: TextStyle(fontFamily: 'GoogleSans')),
        ),
        PopupMenuItem(
          value: _SortOrder.oldestFirst,
          child: Text('Oldest first', style: TextStyle(fontFamily: 'GoogleSans')),
        ),
      ],
    );

    if (selected != null) {
      setState(() => _sort = selected);
    }
  }

  Widget _buildNotificationCard(_NotificationItem item) {
    final visual = _visualFor(item.type);
    final bool isUnread = !item.isRead;

    final Color iconBackground =
        isUnread ? visual.background : const Color(0xFFF2F4F7);
    final Color iconColor = isUnread ? visual.color : const Color(0xFF98A2B3);
    final Color titleColor =
        isUnread ? const Color(0xFF101828) : const Color(0xFF667085);
    final FontWeight titleWeight =
        isUnread ? FontWeight.w700 : FontWeight.w600;
    final Color messageColor =
        isUnread ? const Color(0xFF667085) : const Color(0xFF98A2B3);

    return GestureDetector(
      onTap: () => _openNotificationDetail(item),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: isUnread ? const Color(0xFFFFD8DB) : const Color(0xFFF0F1F3),
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: isUnread ? 0.04 : 0.02),
              blurRadius: 10,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            AnimatedContainer(
              duration: const Duration(milliseconds: 220),
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: iconBackground,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(visual.icon, color: iconColor, size: 20),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: AnimatedDefaultTextStyle(
                          duration: const Duration(milliseconds: 220),
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: 13.5,
                            fontWeight: titleWeight,
                            color: titleColor,
                          ),
                          child: Text(item.title),
                        ),
                      ),
                      if (isUnread)
                        Container(
                          width: 7,
                          height: 7,
                          margin: const EdgeInsets.only(left: 6, top: 4),
                          decoration: const BoxDecoration(
                            color: AppColors.accent_color,
                            shape: BoxShape.circle,
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  AnimatedDefaultTextStyle(
                    duration: const Duration(milliseconds: 220),
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: 12,
                      height: 1.4,
                      color: messageColor,
                    ),
                    child: Text(item.message),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    item.time,
                    style: const TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: 10.5,
                      fontWeight: FontWeight.w600,
                      color: Color(0xFF98A2B3),
                    ),
                  ),
                ],
              ),
            ),
            const Icon(Icons.chevron_right_rounded, color: Color(0xFFD0D5DD)),
          ],
        ),
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 90,
              height: 90,
              decoration: const BoxDecoration(
                color: Color(0xFFF2F4F7),
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.notifications_none_rounded,
                size: 40,
                color: Color(0xFF98A2B3),
              ),
            ),
            const SizedBox(height: 18),
            Text(
              _filter == _FilterTab.unread
                  ? 'No unread notifications'
                  : 'No notifications yet',
              style: const TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 15,
                fontWeight: FontWeight.w700,
                color: Color(0xFF101828),
              ),
            ),
            const SizedBox(height: 6),
            const Text(
              "We'll let you know when there's something new.",
              textAlign: TextAlign.center,
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 12.5,
                color: Color(0xFF667085),
              ),
            ),
          ],
        ),
      ),
    );
  }

  _NotificationVisual _visualFor(_NotificationType type) {
    switch (type) {
      case _NotificationType.donationDrive:
        return _NotificationVisual(
          icon: Icons.event_available_rounded,
          color: const Color(0xFFD92D20),
          background: const Color(0xFFFFE3E6),
        );
      case _NotificationType.bloodRequest:
        return _NotificationVisual(
          icon: Icons.water_drop_rounded,
          color: const Color(0xFFD92D20),
          background: const Color(0xFFFFE3E6),
        );
      case _NotificationType.verifiedDonor:
        return _NotificationVisual(
          icon: Icons.person_rounded,
          color: const Color(0xFF12B76A),
          background: const Color(0xFFE7F6EC),
        );
      case _NotificationType.applicationRejected:
        return _NotificationVisual(
          icon: Icons.warning_amber_rounded,
          color: const Color(0xFFD92D20),
          background: const Color(0xFFFFE3E6),
        );
      case _NotificationType.appointment:
        return _NotificationVisual(
          icon: Icons.calendar_today_rounded,
          color: const Color(0xFF175CD3),
          background: const Color(0xFFEFF4FF),
        );
      case _NotificationType.badge:
        return _NotificationVisual(
          icon: Icons.emoji_events_rounded,
          color: const Color(0xFFB54708),
          background: const Color(0xFFFFF6E5),
        );
      case _NotificationType.announcement:
        return _NotificationVisual(
          icon: Icons.campaign_rounded,
          color: const Color(0xFF175CD3),
          background: const Color(0xFFEFF4FF),
        );
      case _NotificationType.learn:
        return _NotificationVisual(
          icon: Icons.menu_book_rounded,
          color: const Color(0xFF067647),
          background: const Color(0xFFECFDF3),
        );
    }
  }
}

enum _NotificationType {
  donationDrive,
  bloodRequest,
  verifiedDonor,
  appointment,
  badge,
  applicationRejected,
  announcement,
  learn,
}

String _actionLabelFor(_NotificationType type) {
  switch (type) {
    case _NotificationType.donationDrive:
      return 'View Drive';
    case _NotificationType.bloodRequest:
      return 'View Request';
    case _NotificationType.verifiedDonor:
      return 'Go to Profile';
    case _NotificationType.appointment:
      return 'View Appointment';
    case _NotificationType.badge:
      return 'View Rewards';
    case _NotificationType.applicationRejected:
      return 'View Profile';
    case _NotificationType.announcement:
      return 'Open Website';
    case _NotificationType.learn:
      return 'Open Learn';
  }
}

String _routeFor(_NotificationType type) {
  switch (type) {
    case _NotificationType.donationDrive:
      return '/donation-drives';
    case _NotificationType.bloodRequest:
      return '/blood-requests';
    case _NotificationType.verifiedDonor:
      return '/profile';
    case _NotificationType.appointment:
      return '/appointments';
    case _NotificationType.badge:
      return '/rewards';
    case _NotificationType.applicationRejected:
      return '/profile';
    case _NotificationType.announcement:
      return '';
    case _NotificationType.learn:
      return '/learn';
  }
}

class _NotificationItem {
  final String id;
  final _NotificationType type;
  final String dateGroup;
  final String title;
  final String message;
  final String time;
  final String? url;
  bool isRead;

  _NotificationItem({
    required this.id,
    required this.type,
    required this.dateGroup,
    required this.title,
    required this.message,
    required this.time,
    required this.isRead,
    this.url,
  });
}

class _NotificationVisual {
  final IconData icon;
  final Color color;
  final Color background;

  const _NotificationVisual({
    required this.icon,
    required this.color,
    required this.background,
  });
}

class _SwipeToDeleteCard extends StatefulWidget {
  final Widget child;
  final VoidCallback onDelete;

  const _SwipeToDeleteCard({required this.child, required this.onDelete});

  @override
  State<_SwipeToDeleteCard> createState() => _SwipeToDeleteCardState();
}

class _SwipeToDeleteCardState extends State<_SwipeToDeleteCard>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 220),
      lowerBound: 0,
      upperBound: 1,
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _onDragUpdate(DragUpdateDetails details, double actionWidth) {
    if (actionWidth <= 0) return;
    final updated =
        (_controller.value - details.primaryDelta! / actionWidth).clamp(0.0, 1.0);
    _controller.value = updated;
  }

  void _onDragEnd(DragEndDetails details) {
    final shouldOpen = _controller.value > 0.5;
    _controller.animateTo(shouldOpen ? 1 : 0, curve: Curves.easeOut);
  }

  void _close() => _controller.animateTo(0, curve: Curves.easeOut);

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final double actionWidth = (constraints.maxWidth * 0.28).clamp(64.0, 88.0);

        return AnimatedBuilder(
          animation: _controller,
          builder: (context, _) {
            final double openOffset = _controller.value * actionWidth;
            return Stack(
              children: [
                Positioned.fill(
                  child: Align(
                    alignment: Alignment.centerRight,
                    child: GestureDetector(
                      onTap: () {
                        _close();
                        widget.onDelete();
                      },
                      child: Container(
                        width: actionWidth,
                        margin: const EdgeInsets.only(left: 4),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFFE3E6),
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: const Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.delete_outline_rounded, color: Color(0xFFD92D20), size: 20),
                            SizedBox(height: 4),
                            Text(
                              'Delete',
                              style: TextStyle(
                                fontFamily: 'GoogleSans',
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFFD92D20),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
                GestureDetector(
                  onHorizontalDragUpdate: (details) =>
                      _onDragUpdate(details, actionWidth),
                  onHorizontalDragEnd: _onDragEnd,
                  child: Transform.translate(
                    offset: Offset(-openOffset, 0),
                    child: widget.child,
                  ),
                ),
              ],
            );
          },
        );
      },
    );
  }
}

class _NotificationDetailSheet extends StatefulWidget {
  final _NotificationItem item;
  final _NotificationVisual visual;
  final VoidCallback onGoToRelated;

  const _NotificationDetailSheet({
    required this.item,
    required this.visual,
    required this.onGoToRelated,
  });

  @override
  State<_NotificationDetailSheet> createState() =>
      _NotificationDetailSheetState();
}

class _NotificationDetailSheetState extends State<_NotificationDetailSheet>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 550),
    )..forward();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final item = widget.item;
    final visual = widget.visual;
    return Padding(
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewPadding.bottom,
      ),
      child: Container(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                margin: const EdgeInsets.only(bottom: 18),
                decoration: BoxDecoration(
                  color: const Color(0xFFEAECF0),
                  borderRadius: BorderRadius.circular(100),
                ),
              ),
            ),
            _FadeSlideIn(
              controller: _controller,
              interval: const Interval(0.0, 0.5, curve: Curves.easeOutCubic),
              child: Container(
                width: 56,
                height: 56,
                decoration: BoxDecoration(
                  color: visual.background,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Icon(visual.icon, color: visual.color, size: 26),
              ),
            ),
            const SizedBox(height: 16),
            _FadeSlideIn(
              controller: _controller,
              interval: const Interval(0.15, 0.65, curve: Curves.easeOutCubic),
              child: Text(
                item.title,
                style: const TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF101828),
                ),
              ),
            ),
            const SizedBox(height: 10),
            _FadeSlideIn(
              controller: _controller,
              interval: const Interval(0.28, 0.78, curve: Curves.easeOutCubic),
              child: Text(
                item.message,
                style: const TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 14,
                  height: 1.55,
                  color: Color(0xFF667085),
                ),
              ),
            ),
            const SizedBox(height: 14),
            _FadeSlideIn(
              controller: _controller,
              interval: const Interval(0.4, 0.9, curve: Curves.easeOutCubic),
              child: Text(
                item.time,
                style: const TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF98A2B3),
                ),
              ),
            ),
            const SizedBox(height: 24),
            _FadeSlideIn(
              controller: _controller,
              interval: const Interval(0.5, 1.0, curve: Curves.easeOutCubic),
              child: Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.of(context).pop(),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: const Color(0xFF475467),
                        side: const BorderSide(color: Color(0xFFEAECF0)),
                        padding: const EdgeInsets.symmetric(vertical: 18),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16),
                        ),
                      ),
                      child: const Text(
                        'Close',
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    flex: 2,
                    child: ElevatedButton(
                      onPressed: () {
                        final url = item.url;
                        final uri = url == null ? null : Uri.tryParse(url);
                        // Security: https links only.
                        if (uri != null && uri.scheme == 'https') {
                          Navigator.of(context).pop();
                          launchUrl(
                            uri,
                            mode: LaunchMode.externalApplication,
                          );
                          return;
                        }
                        widget.onGoToRelated();
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.accent_color,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 18),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16),
                        ),
                        elevation: 0,
                      ),
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(
                          _actionLabelFor(item.type),
                          maxLines: 1,
                          style: const TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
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
}

class _FadeSlideIn extends StatelessWidget {
  final AnimationController controller;
  final Interval interval;
  final Widget child;

  const _FadeSlideIn({
    required this.controller,
    required this.interval,
    required this.child,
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
            offset: Offset(0, (1 - v) * 18),
            child: child,
          ),
        );
      },
    );
  }
}