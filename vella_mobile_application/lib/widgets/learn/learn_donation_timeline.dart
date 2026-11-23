import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';
import 'learn_shared.dart';

class LearnDonationTimeline extends StatefulWidget {
  const LearnDonationTimeline({super.key});
  @override
  State<LearnDonationTimeline> createState() => _LearnDonationTimelineState();
}

class _LearnDonationTimelineState extends State<LearnDonationTimeline> {
  int? _open;
  static const data = [
    (
      'Registration',
      '~5 min',
      'Sign in and share basic health information with the donation team.',
      Icons.assignment_ind_outlined,
    ),
    (
      'Screening',
      '~10 min',
      'A staff member checks your health, answers questions and confirms whether it is safe to donate today.',
      Icons.health_and_safety_outlined,
    ),
    (
      'Donation',
      '~10 min',
      'Relax while trained staff collect your donation. The length can vary by donation type.',
      Icons.bloodtype_outlined,
    ),
    (
      'Recovery',
      '~15 min',
      'Enjoy a snack and drink, and take a few minutes to rest before leaving.',
      Icons.local_cafe_outlined,
    ),
  ];
  @override
  Widget build(BuildContext context) => LearnCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const LearnSectionTitle(
          icon: Icons.timeline_rounded,
          title: 'Your Donation Journey',
          subtitle: 'A simple guide from arrival to recovery',
        ),
        const SizedBox(height: 18),
        TweenAnimationBuilder<double>(
          tween: Tween(begin: 0, end: 1),
          duration: const Duration(milliseconds: 800),
          curve: Curves.easeOut,
          builder: (context, v, _) => ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: LinearProgressIndicator(
              value: v,
              minHeight: 3,
              color: AppColors.accent_color,
              backgroundColor: AppColors.alertBackground,
            ),
          ),
        ),
        const SizedBox(height: 10),
        for (var i = 0; i < data.length; i++)
          _StepRow(
            index: i,
            item: data[i],
            open: _open == i,
            onTap: () => setState(() => _open = _open == i ? null : i),
          ),
      ],
    ),
  );
}

class _StepRow extends StatelessWidget {
  const _StepRow({
    required this.index,
    required this.item,
    required this.open,
    required this.onTap,
  });
  final int index;
  final (String, String, String, IconData) item;
  final bool open;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    child: Padding(
      padding: const EdgeInsets.symmetric(vertical: 7),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: open ? AppColors.accent_color : AppColors.alertBackground,
              shape: BoxShape.circle,
            ),
            child: Icon(
              item.$4,
              size: 16,
              color: open ? Colors.white : AppColors.accent_color,
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(
                      item.$1,
                      style: AppTextStyles.headingSmall.copyWith(fontSize: 13),
                    ),
                    const Spacer(),
                    Text(
                      item.$2,
                      style: AppTextStyles.muted.copyWith(fontSize: 10),
                    ),
                    const SizedBox(width: 6),
                    AnimatedRotation(
                      turns: open ? .5 : 0,
                      duration: const Duration(milliseconds: 200),
                      child: const Icon(Icons.keyboard_arrow_down, size: 18),
                    ),
                  ],
                ),
                AnimatedSize(
                  duration: const Duration(milliseconds: 250),
                  child: open
                      ? Padding(
                          padding: const EdgeInsets.only(top: 5, right: 12),
                          child: Text(
                            item.$3,
                            style: AppTextStyles.body.copyWith(
                              fontSize: 11,
                              height: 1.4,
                            ),
                          ),
                        )
                      : const SizedBox(width: double.infinity),
                ),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}
