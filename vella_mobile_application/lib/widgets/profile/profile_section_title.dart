import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';

/// Maliit na section label na may kulay-accent na vertical bar sa gilid
/// (hal. "DONATION HISTORY", "REWARDS"). Reusable dahil parehong hitsura
/// ang ginagamit sa lahat ng ganitong section sa Profile Screen.
class ProfileSectionTitle extends StatelessWidget {
  final String title;

  const ProfileSectionTitle({super.key, required this.title});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 3,
          height: 14,
          decoration: BoxDecoration(
            color: AppColors.accent_color,
            borderRadius: BorderRadius.circular(2),
          ),
        ),
        const SizedBox(width: 8),
        Text(
          title,
          style: const TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: Color(0xFF667085),
            letterSpacing: 0.5,
          ),
        ),
      ],
    );
  }
}