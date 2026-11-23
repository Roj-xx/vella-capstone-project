import 'package:flutter/material.dart';

import '../../core/models/rewards_models.dart';
import '../../core/theme/theme.dart';
import '../../core/utils/responsive.dart';

class RecognitionPreviewSection extends StatelessWidget {
  const RecognitionPreviewSection({
    super.key,
    required this.recognitions,
  });

  final List<RecognitionPreview> recognitions;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(context.rs(18)),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(context.rs(20)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 14,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      child: Column(
        children: [
          Row(
            children: [
              Icon(
                Icons.workspace_premium_outlined,
                color: AppColors.accent_color,
                size: context.rs(20),
              ),
              SizedBox(width: context.rs(8)),
              const Text('Recognition', style: AppTextStyles.headingSmall),
            ],
          ),
          SizedBox(height: context.rs(14)),
          ...recognitions.map(
            (recognition) => Padding(
              padding: EdgeInsets.only(bottom: context.rs(10)),
              child: Row(
                children: [
                  Icon(
                    recognition.isUnlocked
                        ? Icons.check_circle_rounded
                        : Icons.lock_outline_rounded,
                    color: recognition.isUnlocked
                        ? AppColors.success
                        : AppColors.textMuted,
                    size: context.rs(18),
                  ),
                  SizedBox(width: context.rs(10)),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          recognition.title,
                          style: AppTextStyles.bodyMedium.copyWith(
                            color: AppColors.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          recognition.description,
                          style: AppTextStyles.muted.copyWith(fontSize: 12),
                        ),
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
  }
}
