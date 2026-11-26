import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';
import 'learn_eligibility_checker.dart';
import 'learn_quiz_hub.dart';
import 'learn_shared.dart';

class LearnEligibilityGuide extends StatefulWidget {
  const LearnEligibilityGuide({super.key, this.onQuizComplete});
  final LearnQuizComplete? onQuizComplete;
  @override
  State<LearnEligibilityGuide> createState() => _LearnEligibilityGuideState();
}

class _LearnEligibilityGuideState extends State<LearnEligibilityGuide> {
  int? _expanded;
  static const items = <(String, String)>[
    (
      'Age requirement',
      'Many centers accept donors from 18 to 65 years old. Minimum and maximum age rules vary by location.',
    ),
    (
      'Minimum weight',
      'A common example is at least 50 kg (110 lbs). Your donation center will confirm its current requirement.',
    ),
    (
      'Good health status',
      'You should feel well on the day. Staff review recent illness, medicines and other factors privately.',
    ),
  ];

  @override
  Widget build(BuildContext context) => LearnCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const LearnSectionTitle(
          icon: Icons.health_and_safety_rounded,
          title: 'Eligibility Guide',
          subtitle: 'Three key things to know before donating',
        ),
        const SizedBox(height: 14),
        for (var i = 0; i < items.length; i++)
          _EligibilityRow(
            index: i,
            title: items[i].$1,
            body: items[i].$2,
            expanded: _expanded == i,
            onTap: () => setState(() => _expanded = _expanded == i ? null : i),
          ),
        const SizedBox(height: 14),
        LearnGradientButton(
          label: "Check if I'm Eligible",
          icon: Icons.fact_check_outlined,
          onTap: () => LearnEligibilityChecker.open(
            context,
            onQuizComplete: widget.onQuizComplete,
          ),
        ),
        const SizedBox(height: 9),
        Text(
          'This quick self-check is preliminary. Donation center staff make the final eligibility decision.',
          textAlign: TextAlign.center,
          style: AppTextStyles.muted.copyWith(fontSize: 10, height: 1.4),
        ),
      ],
    ),
  );
}

class _EligibilityRow extends StatelessWidget {
  const _EligibilityRow({
    required this.index,
    required this.title,
    required this.body,
    required this.expanded,
    required this.onTap,
  });
  final int index;
  final String title, body;
  final bool expanded;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => AnimatedContainer(
    duration: const Duration(milliseconds: 200),
    curve: Curves.easeInOut,
    margin: const EdgeInsets.only(bottom: 8),
    decoration: BoxDecoration(
      color: expanded ? AppColors.alertBackground : Colors.white,
      borderRadius: BorderRadius.circular(14),
      border: Border.all(
        color: expanded
            ? AppColors.alertBorder
            : AppColors.divider.withValues(alpha: .65),
      ),
    ),
    child: Column(
      children: [
        InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(14),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
            child: Row(
              children: [
                Container(
                  width: 29,
                  height: 29,
                  decoration: const BoxDecoration(
                    color: AppColors.alertBackground,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    [
                      Icons.cake_outlined,
                      Icons.monitor_weight_outlined,
                      Icons.favorite_outline_rounded,
                    ][index],
                    size: 16,
                    color: AppColors.accent_color,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    title,
                    style: AppTextStyles.headingSmall.copyWith(fontSize: 13),
                  ),
                ),
                AnimatedRotation(
                  turns: expanded ? .5 : 0,
                  duration: const Duration(milliseconds: 200),
                  child: const Icon(
                    Icons.keyboard_arrow_down_rounded,
                    color: AppColors.accent_color,
                  ),
                ),
              ],
            ),
          ),
        ),
        AnimatedSize(
          duration: const Duration(milliseconds: 200),
          curve: Curves.easeInOut,
          child: expanded
              ? Padding(
                  padding: const EdgeInsets.fromLTRB(51, 0, 14, 12),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      body,
                      style: AppTextStyles.body.copyWith(
                        fontSize: 12,
                        height: 1.45,
                      ),
                    ),
                  ),
                )
              : const SizedBox(width: double.infinity),
        ),
      ],
    ),
  );
}
