import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';

class RequestEmptyState extends StatelessWidget {
  const RequestEmptyState({super.key});

  @override
  Widget build(BuildContext context) {
    return const Padding(
      padding: EdgeInsets.symmetric(vertical: 48),
      child: Center(
        child: Column(
          children: [
            Icon(
              Icons.search_off_rounded,
              size: 58,
              color: AppColors.textSubtle,
            ),
            SizedBox(height: 14),
            Text('No blood requests found', style: AppTextStyles.headingSmall),
            SizedBox(height: 6),
            Text(
              'Try another blood type, status, or municipality.',
              style: AppTextStyles.muted,
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}
