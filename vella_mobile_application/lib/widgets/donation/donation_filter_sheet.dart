import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../../core/utils/responsive.dart';
import 'donation_drive_card.dart';

class DonationFilterSheet extends StatefulWidget {
  final List<String> municipalityOptions;
  final String? selectedMunicipality;
  final List<DriveState> statusOptions;
  final DriveState? selectedStatus;
  final ValueChanged<String?> onMunicipalitySelected;
  final ValueChanged<DriveState?> onStatusSelected;

  const DonationFilterSheet({
    super.key,
    required this.municipalityOptions,
    required this.selectedMunicipality,
    required this.statusOptions,
    required this.selectedStatus,
    required this.onMunicipalitySelected,
    required this.onStatusSelected,
  });

  @override
  State<DonationFilterSheet> createState() => _DonationFilterSheetState();
}

class _DonationFilterSheetState extends State<DonationFilterSheet>
    with SingleTickerProviderStateMixin {
  final LayerLink _filterLayerLink = LayerLink();
  OverlayEntry? _filterOverlayEntry;
  late final AnimationController _animationController;
  String _activePanel = 'root';

  bool get _hasActiveFilter =>
      widget.selectedMunicipality != null || widget.selectedStatus != null;

  @override
  void initState() {
    super.initState();
    _animationController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 220),
    );
  }

  @override
  void dispose() {
    _closeFilterDropdown();
    _animationController.dispose();
    super.dispose();
  }

  void _toggleFilterDropdown() {
    if (_filterOverlayEntry != null) {
      _closeFilterDropdown();
      return;
    }

    _activePanel = 'root';
    _filterOverlayEntry = _createFilterOverlayEntry();
    Overlay.of(context).insert(_filterOverlayEntry!);
    _animationController.forward();
  }

  void _closeFilterDropdown() async {
    if (_filterOverlayEntry == null) return;
    await _animationController.reverse();
    _filterOverlayEntry?.remove();
    _filterOverlayEntry = null;
  }

  void _showPanel(String panel) {
    setState(() => _activePanel = panel);
    _filterOverlayEntry?.markNeedsBuild();
  }

  OverlayEntry _createFilterOverlayEntry() {
    // Laki ng dropdown panel — kino-compute muna bago gamitin sa offset
    // para ma-right-align natin ito nang eksakto sa maliit/bilog na
    // filter icon button (hindi na malaking pill button na may text).
    final panelWidth = context
        .wp(62)
        .clamp(context.rs(220), context.rs(280))
        .toDouble();
    final anchorButtonSize = context.rs(44);

    return OverlayEntry(
      builder: (overlayContext) => Stack(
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
              // Right-aligned sa filter icon button: ang kanang gilid
              // ng panel ay dapat sumabay sa kanang gilid ng button
              // mismo.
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
                    parent: _animationController,
                    curve: Curves.easeOutCubic,
                  ),
                  alignment: Alignment.topCenter,
                  child: _buildPanel(),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPanel() {
    // SUB PANEL: LOCATION — direktang listahan ng municipalities lang
    // (walang "All Locations" row). Gagamitin na lang ang "Clear Filter"
    // sa root panel kapag gustong i-reset ng user ang filter.
    if (_activePanel == 'location') {
      return _subPanel(
        title: 'Location',
        children: [
          ...widget.municipalityOptions.map(
            (option) => _valueRow(
              option,
              widget.selectedMunicipality == option,
              () {
                widget.onMunicipalitySelected(option);
                _closeFilterDropdown();
              },
            ),
          ),
        ],
      );
    }

    // SUB PANEL: STATUS — direktang listahan ng statusOptions na ipinasa
    // ng parent (nagbabago depende sa aktibong tab: Active/Joined/Full
    // kapag "Active Drives", Completed/Missed/Cancelled kapag
    // "Past Drives"). Walang "All Statuses" row.
    if (_activePanel == 'status') {
      return _subPanel(
        title: 'Status',
        children: [
          ...widget.statusOptions.map(
            (option) => _valueRow(
              _stateLabel(option),
              widget.selectedStatus == option,
              () {
                widget.onStatusSelected(option);
                _closeFilterDropdown();
              },
            ),
          ),
        ],
      );
    }

    // ROOT PANEL
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        _header('Filter by'),
        _menuRow(
          icon: Icons.location_on_outlined,
          label: 'Location',
          active: widget.selectedMunicipality != null,
          onTap: () => _showPanel('location'),
        ),
        _menuRow(
          icon: Icons.verified_outlined,
          label: 'Status',
          active: widget.selectedStatus != null,
          onTap: () => _showPanel('status'),
        ),
        if (_hasActiveFilter)
          InkWell(
            onTap: () {
              widget.onMunicipalitySelected(null);
              widget.onStatusSelected(null);
              _closeFilterDropdown();
            },
            child: Padding(
              padding: EdgeInsets.symmetric(vertical: context.rs(12)),
              child: const Text(
                'Clear Filter',
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  color: AppColors.accent_color,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
      ],
    );
  }

  Widget _subPanel({required String title, required List<Widget> children}) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        _header(title, onBack: () => _showPanel('root')),
        ConstrainedBox(
          constraints: BoxConstraints(maxHeight: context.hp(42)),
          child: ListView(
            padding: EdgeInsets.zero,
            shrinkWrap: true,
            children: children,
          ),
        ),
      ],
    );
  }

  Widget _header(String title, {VoidCallback? onBack}) {
    return Padding(
      padding: EdgeInsets.symmetric(
        horizontal: context.rs(12),
        vertical: context.rs(10),
      ),
      child: Row(
        children: [
          if (onBack != null) ...[
            GestureDetector(
              onTap: onBack,
              child: Icon(
                Icons.chevron_left_rounded,
                color: const Color(0xFF98A2B3),
                size: context.rs(20),
              ),
            ),
            SizedBox(width: context.rs(6)),
          ],
          Expanded(
            child: Text(
              title,
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: context.rf(15),
                fontWeight: FontWeight.w700,
                color: const Color(0xFF101828),
              ),
            ),
          ),
          GestureDetector(
            onTap: _closeFilterDropdown,
            child: Icon(
              Icons.close_rounded,
              color: const Color(0xFF98A2B3),
              size: context.rs(20),
            ),
          ),
        ],
      ),
    );
  }

  Widget _menuRow({
    required IconData icon,
    required String label,
    required bool active,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: EdgeInsets.symmetric(
          horizontal: context.rs(16),
          vertical: context.rs(13),
        ),
        color: active ? const Color(0xFFFFF1F3) : Colors.transparent,
        child: Row(
          children: [
            Icon(
              icon,
              color: active ? AppColors.accent_color : const Color(0xFF667085),
              size: context.rs(17),
            ),
            SizedBox(width: context.rs(10)),
            Expanded(
              child: Text(
                label,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: context.rf(13),
                  fontWeight: active ? FontWeight.w700 : FontWeight.w600,
                  color:
                      active ? AppColors.accent_color : const Color(0xFF667085),
                ),
              ),
            ),
            Icon(
              Icons.chevron_right_rounded,
              color: active ? AppColors.accent_color : const Color(0xFF98A2B3),
              size: context.rs(18),
            ),
          ],
        ),
      ),
    );
  }

  Widget _valueRow(String label, bool selected, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      child: Container(
        width: double.infinity,
        padding: EdgeInsets.symmetric(
          horizontal: context.rs(16),
          vertical: context.rs(12),
        ),
        color: selected ? const Color(0xFFFFF1F3) : Colors.transparent,
        child: Text(
          label,
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: context.rf(14),
            fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
            color:
                selected ? AppColors.accent_color : const Color(0xFF667085),
          ),
        ),
      ),
    );
  }

  String _stateLabel(DriveState state) {
    switch (state) {
      case DriveState.open:
        return 'Active';
      case DriveState.joined:
        return 'Joined';
      case DriveState.completed:
        return 'Completed';
      case DriveState.missed:
        return 'Missed';
      case DriveState.cancelled:
        return 'Cancelled';
      case DriveState.full:
        return 'Full';
      case DriveState.postponed:
        return 'Rescheduled';
    }
  }

  @override
  Widget build(BuildContext context) {
    // Icon-lang na bilog na button — kagaya ng ginamit sa Blood Requests
    // screen — sa halip na malaking pill na may "Filter" text at chevron.
    // Ito ang tunay na dahilan kung bakit dati nasisiksik ang tabs: dito
    // dapat inayos, hindi sa pag-liit ng font ng tabs.
    return CompositedTransformTarget(
      link: _filterLayerLink,
      child: InkWell(
        onTap: _toggleFilterDropdown,
        borderRadius: BorderRadius.circular(context.rs(24)),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          width: context.rs(44),
          height: context.rs(44),
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: _hasActiveFilter
                ? const Color(0xFFFFF1F3)
                : const Color(0xFFF0F0F0),
            border: _hasActiveFilter
                ? Border.all(color: AppColors.accent_color, width: 1.2)
                : null,
          ),
          child: Icon(
            Icons.tune_rounded,
            size: context.rs(20),
            color: _hasActiveFilter
                ? AppColors.accent_color
                : AppColors.textMuted,
          ),
        ),
      ),
    );
  }
}