import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import 'learn_shared.dart';

class LearnDonationPathway extends StatefulWidget {
  const LearnDonationPathway({
    super.key,
    required this.onComplete,
    this.scrollController,
    this.completed = false,
  });
  final VoidCallback onComplete;
  final ScrollController? scrollController;
  final bool completed;

  @override
  State<LearnDonationPathway> createState() => _LearnDonationPathwayState();
}

class _LearnDonationPathwayState extends State<LearnDonationPathway> {
  int _step = 0;

  static const _steps = <_JourneyStep>[
    _JourneyStep(
      'Donation',
      'A trained collection team welcomes the donor and collects the selected donation type.',
      Icons.volunteer_activism_rounded,
    ),
    _JourneyStep(
      'Testing',
      'Samples are tested and reviewed under the blood service’s safety procedures.',
      Icons.biotech_rounded,
    ),
    _JourneyStep(
      'Processing',
      'Depending on the collection, blood may be separated into components for different patient needs.',
      Icons.science_rounded,
    ),
    _JourneyStep(
      'Storage & supply',
      'Suitable components are stored and managed by the blood service until requested by a hospital.',
      Icons.inventory_2_rounded,
    ),
    _JourneyStep(
      'Matching & care',
      'The hospital checks compatibility and the clinical team decides which component is appropriate for the patient.',
      Icons.health_and_safety_rounded,
    ),
  ];

  @override
  Widget build(BuildContext context) => LearnCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const LearnSectionTitle(
          icon: Icons.route_rounded,
          title: 'Where Does a Donation Go?',
          subtitle: 'Follow a donation through the blood supply',
        ),
        const SizedBox(height: 15),
        Row(
          children: List.generate(_steps.length, (index) {
            final active = index <= _step;
            return Expanded(
              child: Row(
                children: [
                  AnimatedContainer(
                    duration: const Duration(milliseconds: 240),
                    width: 27,
                    height: 27,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: active
                          ? AppColors.accent_color
                          : AppColors.alertBackground,
                    ),
                    child: Center(
                      child: Text(
                        '${index + 1}',
                        style: AppTextStyles.bodyMedium.copyWith(
                          color: active
                              ? Colors.white
                              : AppColors.textSecondary,
                          fontSize: 10,
                        ),
                      ),
                    ),
                  ),
                  if (index != _steps.length - 1)
                    Expanded(
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 240),
                        height: 2,
                        color: index < _step
                            ? AppColors.accent_color
                            : AppColors.divider,
                      ),
                    ),
                ],
              ),
            );
          }),
        ),
        const SizedBox(height: 13),
        AnimatedSwitcher(
          duration: const Duration(milliseconds: 260),
          transitionBuilder: (child, animation) => FadeTransition(
            opacity: animation,
            child: SlideTransition(
              position: Tween<Offset>(
                begin: const Offset(.03, 0),
                end: Offset.zero,
              ).animate(animation),
              child: child,
            ),
          ),
          child: Container(
            key: ValueKey(_step),
            width: double.infinity,
            padding: const EdgeInsets.all(15),
            decoration: BoxDecoration(
              color: const Color(0xFFFAF8F7),
              borderRadius: BorderRadius.circular(17),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(_steps[_step].icon, color: AppColors.accent_color),
                const SizedBox(width: 11),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _steps[_step].title,
                        style: AppTextStyles.headingSmall,
                      ),
                      const SizedBox(height: 5),
                      Text(
                        _steps[_step].detail,
                        style: AppTextStyles.body.copyWith(
                          fontSize: 12,
                          height: 1.45,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 13),
        Row(
          children: [
            Expanded(
              child: OutlinedButton.icon(
                onPressed: _step == 0 ? null : () => setState(() => _step--),
                icon: const Icon(Icons.arrow_back_rounded, size: 16),
                label: const Text('Back'),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: _step == _steps.length - 1 || widget.completed
                  ? LearnCompletionButton(
                      label: 'Complete',
                      scrollController: widget.scrollController,
                      completed: widget.completed,
                      onTap: widget.onComplete,
                    )
                  : LearnGradientButton(
                      label: 'Next step',
                      icon: Icons.arrow_forward_rounded,
                      onTap: () => setState(() => _step++),
                    ),
            ),
          ],
        ),
      ],
    ),
  );
}

class _JourneyStep {
  const _JourneyStep(this.title, this.detail, this.icon);
  final String title, detail;
  final IconData icon;
}

class LearnDonationPreparation extends StatefulWidget {
  const LearnDonationPreparation({
    super.key,
    required this.onComplete,
    this.scrollController,
    this.completed = false,
  });
  final VoidCallback onComplete;
  final ScrollController? scrollController;
  final bool completed;

  @override
  State<LearnDonationPreparation> createState() =>
      _LearnDonationPreparationState();
}

class _LearnDonationPreparationState extends State<LearnDonationPreparation> {
  final Set<int> _checked = {};

  static const _before = [
    'Review the instructions from your donation center.',
    'Bring the identification and information the center requests.',
    'Tell the screening team about your health, medicines and recent travel.',
  ];
  static const _after = [
    'Take a short rest and follow the staff’s aftercare guidance.',
    'Have refreshments and fluids as advised by the donation team.',
    'Ask staff what to do if you feel unwell or have a concern later.',
  ];

  bool get _allItemsChecked =>
      _checked.length == _before.length + _after.length;

  @override
  Widget build(BuildContext context) => LearnCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const LearnSectionTitle(
          icon: Icons.checklist_rounded,
          title: 'Before & After You Donate',
          subtitle: 'A simple checklist to help you feel prepared',
        ),
        const SizedBox(height: 12),
        _ChecklistGroup(
          title: 'Before your visit',
          icon: Icons.event_available_rounded,
          entries: _before,
          offset: 0,
          checked: _checked,
          onChanged: _toggle,
        ),
        const SizedBox(height: 10),
        _ChecklistGroup(
          title: 'After donation',
          icon: Icons.favorite_border_rounded,
          entries: _after,
          offset: _before.length,
          checked: _checked,
          onChanged: _toggle,
        ),
        const SizedBox(height: 10),
        Text(
          'Guidance varies by donation type and location. Your collection team’s instructions take priority.',
          style: AppTextStyles.muted.copyWith(fontSize: 10, height: 1.4),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: Text(
                'Checklist progress',
                style: AppTextStyles.headingSmall.copyWith(fontSize: 11),
              ),
            ),
            Text(
              '${_checked.length}/${_before.length + _after.length} checked',
              style: AppTextStyles.muted.copyWith(fontSize: 10),
            ),
          ],
        ),
        const SizedBox(height: 6),
        ClipRRect(
          borderRadius: BorderRadius.circular(6),
          child: LinearProgressIndicator(
            value: _checked.length / (_before.length + _after.length),
            minHeight: 5,
            color: AppColors.accent_color,
            backgroundColor: AppColors.alertBackground,
          ),
        ),
        const SizedBox(height: 12),
        LearnCompletionButton(
          label: 'Checklist reviewed',
          scrollController: widget.scrollController,
          completed: widget.completed && _allItemsChecked,
          prerequisiteComplete: _allItemsChecked,
          lockedLabel: 'Read & check all 6 items',
          onTap: widget.onComplete,
        ),
      ],
    ),
  );

  void _toggle(int index, bool value) => setState(() {
    if (value) {
      _checked.add(index);
    } else {
      _checked.remove(index);
    }
  });
}

class _ChecklistGroup extends StatelessWidget {
  const _ChecklistGroup({
    required this.title,
    required this.icon,
    required this.entries,
    required this.offset,
    required this.checked,
    required this.onChanged,
  });
  final String title;
  final IconData icon;
  final List<String> entries;
  final int offset;
  final Set<int> checked;
  final void Function(int index, bool value) onChanged;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.fromLTRB(10, 7, 10, 6),
    decoration: BoxDecoration(
      color: const Color(0xFFFAF8F7),
      borderRadius: BorderRadius.circular(16),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(7, 3, 7, 2),
          child: Row(
            children: [
              Icon(icon, color: AppColors.accent_color, size: 17),
              const SizedBox(width: 7),
              Text(
                title,
                style: AppTextStyles.bodyMedium.copyWith(fontSize: 12),
              ),
            ],
          ),
        ),
        ...List.generate(entries.length, (index) {
          final key = offset + index;
          return Material(
            type: MaterialType.transparency,
            child: CheckboxListTile(
              value: checked.contains(key),
              onChanged: (value) => onChanged(key, value ?? false),
              dense: true,
              visualDensity: VisualDensity.compact,
              contentPadding: const EdgeInsets.symmetric(horizontal: 5),
              controlAffinity: ListTileControlAffinity.leading,
              activeColor: AppColors.accent_color,
              title: Text(
                entries[index],
                style: AppTextStyles.body.copyWith(fontSize: 11, height: 1.35),
              ),
            ),
          );
        }),
      ],
    ),
  );
}

class LearnFirstTimeDonorGuide extends StatefulWidget {
  const LearnFirstTimeDonorGuide({
    super.key,
    required this.onComplete,
    this.scrollController,
    this.completed = false,
  });
  final VoidCallback onComplete;
  final ScrollController? scrollController;
  final bool completed;

  @override
  State<LearnFirstTimeDonorGuide> createState() =>
      _LearnFirstTimeDonorGuideState();
}

class _LearnFirstTimeDonorGuideState extends State<LearnFirstTimeDonorGuide> {
  int _step = 0;
  static const _steps = <_FirstVisitStep>[
    _FirstVisitStep(
      'Choose a donation center',
      'Find a licensed, convenient center and check its current appointment and donation options.',
      Icons.location_on_rounded,
    ),
    _FirstVisitStep(
      'Complete the screening',
      'Staff will ask about your health and review whether donating is appropriate that day. Answer honestly and privately.',
      Icons.fact_check_rounded,
    ),
    _FirstVisitStep(
      'Meet the collection team',
      'A trained staff member explains the collection and helps you get comfortable. Speak up if you have questions.',
      Icons.support_agent_rounded,
    ),
    _FirstVisitStep(
      'Take time to recover',
      'Follow the team’s recovery instructions before leaving. Let staff know if you feel unwell.',
      Icons.self_improvement_rounded,
    ),
  ];

  @override
  Widget build(BuildContext context) => LearnCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const LearnSectionTitle(
          icon: Icons.waving_hand_rounded,
          title: 'First-Time Donor Guide',
          subtitle: 'A calm walkthrough, one step at a time',
        ),
        const SizedBox(height: 13),
        Row(
          children: [
            Expanded(
              child: ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: LinearProgressIndicator(
                  minHeight: 7,
                  value: (_step + 1) / _steps.length,
                  color: AppColors.accent_color,
                  backgroundColor: AppColors.alertBackground,
                ),
              ),
            ),
            const SizedBox(width: 10),
            Text(
              '${_step + 1}/${_steps.length}',
              style: AppTextStyles.muted.copyWith(fontSize: 10),
            ),
          ],
        ),
        const SizedBox(height: 13),
        AnimatedSwitcher(
          duration: const Duration(milliseconds: 270),
          child: Container(
            key: ValueKey(_step),
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              gradient: AppColors.accentLinearGradient,
              borderRadius: BorderRadius.circular(18),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(_steps[_step].icon, color: Colors.white, size: 26),
                const SizedBox(height: 10),
                Text(
                  _steps[_step].title,
                  style: AppTextStyles.headingSmall.copyWith(
                    color: Colors.white,
                  ),
                ),
                const SizedBox(height: 5),
                Text(
                  _steps[_step].detail,
                  style: AppTextStyles.body.copyWith(
                    color: Colors.white.withValues(alpha: .9),
                    fontSize: 12,
                    height: 1.45,
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 13),
        _step == _steps.length - 1 || widget.completed
            ? LearnCompletionButton(
                label: 'Finish walkthrough',
                scrollController: widget.scrollController,
                completed: widget.completed,
                onTap: widget.onComplete,
              )
            : LearnGradientButton(
                label: 'Continue',
                icon: Icons.arrow_forward_rounded,
                onTap: () => setState(() => _step++),
              ),
      ],
    ),
  );
}

class _FirstVisitStep {
  const _FirstVisitStep(this.title, this.detail, this.icon);
  final String title, detail;
  final IconData icon;
}
