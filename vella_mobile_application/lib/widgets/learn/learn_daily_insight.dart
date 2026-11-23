import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import 'learn_shared.dart';

class LearnDailyInsight extends StatefulWidget {
  const LearnDailyInsight({super.key});

  @override
  State<LearnDailyInsight> createState() => _LearnDailyInsightState();
}

class _LearnDailyInsightState extends State<LearnDailyInsight> {
  int _index = 0;

  static const _insights = <(String, String, IconData)>[
    (
      'One donation, different needs',
      'Whole blood can be separated into components such as red cells, platelets, and plasma for patients with different needs.',
      Icons.bloodtype_rounded,
    ),
    (
      'Safety starts with screening',
      'A private health conversation helps staff decide whether donation is safe for you and the blood supply that day.',
      Icons.verified_user_rounded,
    ),
    (
      'Blood needs regular donors',
      'Blood products have limited storage periods, so blood services rely on a steady supply of voluntary donations.',
      Icons.volunteer_activism_rounded,
    ),
    (
      'Every visit has a recovery step',
      'Donation staff provide a rest period and aftercare guidance before you leave.',
      Icons.health_and_safety_rounded,
    ),
  ];

  void _next() => setState(() => _index = (_index + 1) % _insights.length);

  @override
  Widget build(BuildContext context) {
    final (title, body, icon) = _insights[_index];
    return LearnCard(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Expanded(
                child: LearnSectionTitle(
                  icon: Icons.auto_awesome_rounded,
                  title: 'Did You Know?',
                  subtitle: 'A fresh blood fact to explore',
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '${_index + 1}/${_insights.length}',
                style: AppTextStyles.muted.copyWith(fontSize: 10),
              ),
            ],
          ),
          const SizedBox(height: 16),
          AnimatedSwitcher(
            duration: MediaQuery.disableAnimationsOf(context)
                ? Duration.zero
                : const Duration(milliseconds: 280),
            switchInCurve: Curves.easeOutCubic,
            switchOutCurve: Curves.easeIn,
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
            child: Container(
              key: ValueKey(_index),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFFFFF6F7), Color(0xFFFFFBFC)],
                ),
                borderRadius: BorderRadius.circular(17),
                border: Border.all(color: AppColors.alertBorder),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 38,
                    height: 38,
                    decoration: const BoxDecoration(
                      color: AppColors.alertBackground,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(icon, color: AppColors.accent_color, size: 19),
                  ),
                  const SizedBox(width: 11),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          style: AppTextStyles.headingSmall.copyWith(
                            fontSize: 13,
                          ),
                        ),
                        const SizedBox(height: 5),
                        Text(
                          body,
                          style: AppTextStyles.body.copyWith(
                            fontSize: 11,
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
          const SizedBox(height: 10),
          Align(
            alignment: Alignment.centerRight,
            child: TextButton.icon(
              onPressed: _next,
              icon: const Icon(Icons.refresh_rounded, size: 16),
              label: const Text('Another fact'),
              style: TextButton.styleFrom(
                foregroundColor: AppColors.accent_color,
                textStyle: AppTextStyles.headingSmall.copyWith(fontSize: 11),
                visualDensity: VisualDensity.compact,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
