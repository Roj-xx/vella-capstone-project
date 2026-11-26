import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import 'learn_shared.dart';

class LearnBloodComponents extends StatefulWidget {
  const LearnBloodComponents({
    super.key,
    required this.onComplete,
    required this.scrollController,
    this.completed = false,
  });
  final VoidCallback onComplete;
  final ScrollController scrollController;
  final bool completed;

  @override
  State<LearnBloodComponents> createState() => _LearnBloodComponentsState();
}

class _LearnBloodComponentsState extends State<LearnBloodComponents> {
  int _selected = 0;
  final Set<int> _visitedTabs = {};
  Timer? _readTimer;
  int? _readingTab;

  void _selectComponent(int index) {
    _readTimer?.cancel();
    setState(() {
      _selected = index;
      _readingTab = _visitedTabs.contains(index) ? null : index;
    });
    if (_visitedTabs.contains(index)) return;
    final readDuration = MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(seconds: 4);
    _readTimer = Timer(readDuration, () {
      if (!mounted || _selected != index) return;
      setState(() {
        _visitedTabs.add(index);
        _readingTab = null;
      });
    });
  }

  @override
  void dispose() {
    _readTimer?.cancel();
    super.dispose();
  }

  static const _items = <_BloodComponent>[
    _BloodComponent(
      'Red cells',
      'Carry oxygen from the lungs to the body and return carbon dioxide to the lungs.',
      Icons.circle,
      Color(0xFFB42336),
      'O₂',
    ),
    _BloodComponent(
      'White cells',
      'Help the immune system recognize and respond to infections and other threats.',
      Icons.shield_rounded,
      Color(0xFF7186A8),
      'DEFENSE',
    ),
    _BloodComponent(
      'Platelets',
      'Small cell fragments that gather at damaged blood vessels and help form a clot.',
      Icons.grain_rounded,
      Color(0xFFDBA33A),
      'CLOT',
    ),
    _BloodComponent(
      'Plasma',
      'The liquid portion that carries cells, proteins, nutrients and other substances.',
      Icons.water_drop_rounded,
      Color(0xFFE8B747),
      'LIQUID',
    ),
  ];

  @override
  Widget build(BuildContext context) => LearnAutoReadOnVisible(
    scrollController: widget.scrollController,
    onVisible: () => _selectComponent(0),
    child: LearnCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const LearnSectionTitle(
            icon: Icons.biotech_rounded,
            title: 'What Is Blood Made Of?',
            subtitle: 'Explore the four main components',
          ),
          const SizedBox(height: 14),
          SizedBox(
            height: 38,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: _items.length,
              separatorBuilder: (_, _) => const SizedBox(width: 7),
              itemBuilder: (context, index) => LearnTabReadFeedback(
                reading: _readingTab == index,
                visited: _visitedTabs.contains(index),
                radius: 16,
                progressColor: const Color(0xFFFF5268),
                child: Material(
                  color: Colors.transparent,
                  child: InkWell(
                    onTap: () => _selectComponent(index),
                    borderRadius: BorderRadius.circular(20),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 180),
                      constraints: const BoxConstraints(minHeight: 32),
                      padding: const EdgeInsets.symmetric(horizontal: 11),
                      decoration: BoxDecoration(
                        color: _selected == index
                            ? AppColors.alertBackground
                            : Colors.white,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(
                          color: _selected == index
                              ? AppColors.accent_color.withValues(alpha: .45)
                              : AppColors.divider,
                        ),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          LearnAnimatedTabCheck(
                            visible: _visitedTabs.contains(index),
                            size: 12,
                            color: _selected == index
                                ? AppColors.accent_color
                                : AppColors.success,
                          ),
                          if (_visitedTabs.contains(index))
                            const SizedBox(width: 3),
                          Text(
                            _items[index].name,
                            style: AppTextStyles.bodyMedium.copyWith(
                              color: _selected == index
                                  ? AppColors.accent_color
                                  : AppColors.textSecondary,
                              fontSize: 11,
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
          const SizedBox(height: 12),
          AnimatedSwitcher(
            duration: const Duration(milliseconds: 320),
            switchInCurve: Curves.easeOutCubic,
            transitionBuilder: (child, animation) => FadeTransition(
              opacity: animation,
              child: SlideTransition(
                position: Tween<Offset>(
                  begin: const Offset(.04, 0),
                  end: Offset.zero,
                ).animate(animation),
                child: child,
              ),
            ),
            child: _ComponentDetail(
              key: ValueKey(_selected),
              item: _items[_selected],
            ),
          ),
          const SizedBox(height: 14),
          LearnCompletionButton(
            label: 'I explored blood components',
            completed: widget.completed,
            prerequisiteComplete: _visitedTabs.length == _items.length,
            lockedLabel: 'Read all 4 topics to unlock',
            onTap: widget.onComplete,
          ),
        ],
      ),
    ),
  );
}

class _BloodComponent {
  const _BloodComponent(
    this.name,
    this.detail,
    this.icon,
    this.color,
    this.tag,
  );
  final String name, detail, tag;
  final IconData icon;
  final Color color;
}

class _ComponentDetail extends StatelessWidget {
  const _ComponentDetail({super.key, required this.item});
  final _BloodComponent item;

  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    padding: const EdgeInsets.all(15),
    decoration: BoxDecoration(
      color: const Color(0xFFFAF8F7),
      borderRadius: BorderRadius.circular(18),
    ),
    child: Row(
      children: [
        Container(
          width: 70,
          height: 70,
          decoration: BoxDecoration(
            color: item.color.withValues(alpha: .1),
            shape: BoxShape.circle,
          ),
          child: Stack(
            alignment: Alignment.center,
            children: [
              Icon(item.icon, size: 34, color: item.color),
              Positioned(
                bottom: 10,
                child: Text(
                  item.tag,
                  style: TextStyle(
                    color: item.color,
                    fontSize: 7,
                    fontWeight: FontWeight.w800,
                    letterSpacing: .5,
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(item.name, style: AppTextStyles.headingSmall),
              const SizedBox(height: 5),
              Text(
                item.detail,
                style: AppTextStyles.body.copyWith(fontSize: 12, height: 1.45),
              ),
            ],
          ),
        ),
      ],
    ),
  );
}

class LearnBloodTypeExplorer extends StatefulWidget {
  const LearnBloodTypeExplorer({
    super.key,
    required this.onComplete,
    required this.scrollController,
    this.completed = false,
  });
  final VoidCallback onComplete;
  final ScrollController scrollController;
  final bool completed;

  @override
  State<LearnBloodTypeExplorer> createState() => _LearnBloodTypeExplorerState();
}

class _LearnBloodTypeExplorerState extends State<LearnBloodTypeExplorer> {
  String _type = 'O−';
  final Set<String> _visitedTypes = {};
  Timer? _readTimer;
  String? _readingType;

  void _selectType(String type) {
    _readTimer?.cancel();
    setState(() {
      _type = type;
      _readingType = _visitedTypes.contains(type) ? null : type;
    });
    if (_visitedTypes.contains(type)) return;
    final readDuration = MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(seconds: 4);
    _readTimer = Timer(readDuration, () {
      if (!mounted || _type != type) return;
      setState(() {
        _visitedTypes.add(type);
        _readingType = null;
      });
    });
  }

  @override
  void dispose() {
    _readTimer?.cancel();
    super.dispose();
  }

  String get _aboDetail {
    if (_type.startsWith('AB')) {
      return 'Both A and B markers are present on red cells.';
    }
    return switch (_type[0]) {
      'A' =>
        'A markers are present on red cells; anti-B antibodies are usually present in plasma.',
      'B' =>
        'B markers are present on red cells; anti-A antibodies are usually present in plasma.',
      _ =>
        'A and B markers are absent from red cells; anti-A and anti-B antibodies are usually present in plasma.',
    };
  }

  @override
  Widget build(BuildContext context) => LearnAutoReadOnVisible(
    scrollController: widget.scrollController,
    onVisible: () => _selectType('O−'),
    child: LearnCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const LearnSectionTitle(
            icon: Icons.bloodtype_rounded,
            title: 'Blood Type Explorer',
            subtitle: 'See what ABO and Rh labels describe',
          ),
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: learnBloodExplorerTypes
                .map(
                  (type) => _TypePill(
                    type: type,
                    selected: _type == type,
                    visited: _visitedTypes.contains(type),
                    reading: _readingType == type,
                    onTap: () => _selectType(type),
                  ),
                )
                .toList(),
          ),
          const SizedBox(height: 14),
          AnimatedSwitcher(
            duration: const Duration(milliseconds: 280),
            child: Container(
              key: ValueKey(_type),
              width: double.infinity,
              padding: const EdgeInsets.all(15),
              decoration: BoxDecoration(
                color: const Color(0xFFFAF8F7),
                borderRadius: BorderRadius.circular(18),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 48,
                        height: 48,
                        decoration: BoxDecoration(
                          color: AppColors.alertBackground,
                          borderRadius: BorderRadius.circular(15),
                        ),
                        child: Center(
                          child: Text(
                            _type,
                            style: AppTextStyles.headingMedium.copyWith(
                              color: AppColors.accent_color,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          'ABO group ${_type.startsWith('AB') ? 'AB' : _type[0]}  ·  Rh ${_type.endsWith('+') ? 'positive' : 'negative'}',
                          style: AppTextStyles.headingSmall,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    _aboDetail,
                    style: AppTextStyles.body.copyWith(
                      fontSize: 12,
                      height: 1.45,
                    ),
                  ),
                  const SizedBox(height: 9),
                  Text(
                    _type.endsWith('+')
                        ? 'Rh positive: the D (Rh) antigen is present.'
                        : 'Rh negative: the D (Rh) antigen is absent.',
                    style: AppTextStyles.bodyMedium.copyWith(fontSize: 11),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 10),
          Text(
            'Blood typing is only one part of transfusion safety. Hospitals also perform compatibility testing; clinical teams choose blood for each patient.',
            style: AppTextStyles.muted.copyWith(fontSize: 10, height: 1.4),
          ),
          const SizedBox(height: 13),
          LearnCompletionButton(
            label: _visitedTypes.length == learnBloodExplorerTypes.length
                ? 'Complete blood type lesson'
                : 'I explored blood types',
            completed: widget.completed,
            prerequisiteComplete:
                _visitedTypes.length == learnBloodExplorerTypes.length,
            lockedLabel: 'Read all 8 blood types',
            onTap: widget.onComplete,
          ),
        ],
      ),
    ),
  );
}

const learnBloodExplorerTypes = [
  'O−',
  'O+',
  'A−',
  'A+',
  'B−',
  'B+',
  'AB−',
  'AB+',
];

class _TypePill extends StatelessWidget {
  const _TypePill({
    required this.type,
    required this.selected,
    required this.visited,
    required this.reading,
    required this.onTap,
  });
  final String type;
  final bool selected;
  final bool visited;
  final bool reading;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => LearnTabReadFeedback(
    reading: reading,
    visited: visited,
    radius: 12,
    trackColor: const Color(0xFFFF5268),
    progressColor: Colors.white,
    child: InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        width: 61,
        height: 40,
        decoration: BoxDecoration(
          color: selected ? AppColors.accent_color : Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: selected ? AppColors.accent_color : AppColors.divider,
          ),
        ),
        child: Center(
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              LearnAnimatedTabCheck(
                visible: visited,
                size: 11,
                color: selected ? Colors.white : AppColors.success,
              ),
              if (visited) const SizedBox(width: 2),
              Text(
                type,
                style: AppTextStyles.bodyMedium.copyWith(
                  color: selected ? Colors.white : AppColors.textPrimary,
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class LearnComponentDonationExplorer extends StatefulWidget {
  const LearnComponentDonationExplorer({
    super.key,
    required this.onComplete,
    required this.scrollController,
    this.completed = false,
  });
  final VoidCallback onComplete;
  final ScrollController scrollController;
  final bool completed;

  @override
  State<LearnComponentDonationExplorer> createState() =>
      _LearnComponentDonationExplorerState();
}

class _LearnComponentDonationExplorerState
    extends State<LearnComponentDonationExplorer> {
  int _selected = 0;
  final Set<int> _visitedTypes = {};
  Timer? _readTimer;
  int? _readingType;

  void _selectType(int index) {
    _readTimer?.cancel();
    setState(() {
      _selected = index;
      _readingType = _visitedTypes.contains(index) ? null : index;
    });
    if (_visitedTypes.contains(index)) return;
    final readDuration = MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(seconds: 4);
    _readTimer = Timer(readDuration, () {
      if (!mounted || _selected != index) return;
      setState(() {
        _visitedTypes.add(index);
        _readingType = null;
      });
    });
  }

  @override
  void dispose() {
    _readTimer?.cancel();
    super.dispose();
  }

  static const _types = <_DonationComponent>[
    _DonationComponent(
      'Whole blood',
      'A collection of whole blood can be processed into red cells, plasma and platelets. A donation center decides which collection options are available.',
      Icons.bloodtype_rounded,
      Color(0xFFB42336),
      'One visit',
    ),
    _DonationComponent(
      'Platelets',
      'Platelets help control bleeding. During platelet apheresis, a separator collects platelets and returns other blood components to the donor.',
      Icons.grain_rounded,
      Color(0xFFDBA33A),
      'Apheresis',
    ),
    _DonationComponent(
      'Plasma',
      'Plasma is the liquid portion of blood. It contains proteins and other substances and may be collected directly through apheresis.',
      Icons.water_drop_rounded,
      Color(0xFFE8B747),
      'Apheresis',
    ),
  ];

  @override
  Widget build(BuildContext context) => LearnAutoReadOnVisible(
    scrollController: widget.scrollController,
    onVisible: () => _selectType(0),
    child: LearnCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const LearnSectionTitle(
            icon: Icons.science_rounded,
            title: 'Explore Donation Types',
            subtitle: 'Compare whole blood, platelets and plasma',
          ),
          const SizedBox(height: 13),
          ...List.generate(_types.length, (index) {
            final item = _types[index];
            final selected = _selected == index;
            return Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: LearnTabReadFeedback(
                reading: _readingType == index,
                visited: _visitedTypes.contains(index),
                radius: 16,
                progressColor: const Color(0xFFFF5268),
                child: Material(
                  color: selected ? const Color(0xFFFFF7F7) : Colors.white,
                  borderRadius: BorderRadius.circular(15),
                  child: InkWell(
                    onTap: () => _selectType(index),
                    borderRadius: BorderRadius.circular(15),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 220),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(15),
                        border: Border.all(
                          color: selected
                              ? AppColors.accent_color.withValues(alpha: .35)
                              : AppColors.divider,
                        ),
                      ),
                      child: Row(
                        children: [
                          Icon(item.icon, color: item.color, size: 22),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  item.title,
                                  style: AppTextStyles.bodyMedium,
                                ),
                                AnimatedSize(
                                  duration: const Duration(milliseconds: 220),
                                  curve: Curves.easeInOut,
                                  child: selected
                                      ? Padding(
                                          padding: const EdgeInsets.only(
                                            top: 6,
                                          ),
                                          child: Text(
                                            item.detail,
                                            style: AppTextStyles.body.copyWith(
                                              fontSize: 11,
                                              height: 1.45,
                                            ),
                                          ),
                                        )
                                      : const SizedBox(width: double.infinity),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              LearnAnimatedTabCheck(
                                visible: _visitedTypes.contains(index),
                                size: 12,
                              ),
                              if (_visitedTypes.contains(index))
                                const SizedBox(width: 3),
                              Text(
                                item.tag,
                                style: AppTextStyles.muted.copyWith(
                                  fontSize: 9,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            );
          }),
          const SizedBox(height: 5),
          LearnCompletionButton(
            label: 'I compared donation types',
            completed: widget.completed,
            prerequisiteComplete: _visitedTypes.length == _types.length,
            lockedLabel: 'Read all 3 donation types',
            onTap: widget.onComplete,
          ),
        ],
      ),
    ),
  );
}

class _DonationComponent {
  const _DonationComponent(
    this.title,
    this.detail,
    this.icon,
    this.color,
    this.tag,
  );
  final String title, detail, tag;
  final IconData icon;
  final Color color;
}
