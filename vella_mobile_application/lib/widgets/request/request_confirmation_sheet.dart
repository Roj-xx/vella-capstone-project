import 'package:flutter/material.dart';

import '../../core/models/blood_request_model.dart';
import '../../core/theme/theme.dart';
import '../../core/utils/responsive.dart';

class RequestConfirmationSheet extends StatelessWidget {
  final BloodRequestModel request;
  final int currentResponses;
  final int maxResponses;
  final VoidCallback onContinue;

  const RequestConfirmationSheet({
    super.key,
    required this.request,
    required this.currentResponses,
    required this.maxResponses,
    required this.onContinue,
  });

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(
          context.rs(20),
          context.rs(10),
          context.rs(20),
          context.rs(20),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 42,
                height: 4,
                decoration: BoxDecoration(
                  color: AppColors.divider,
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
            ),
            const SizedBox(height: 18),
            const Text(
              'Respond to This Request',
              textAlign: TextAlign.center,
              style: AppTextStyles.headingSmall,
            ),
            const SizedBox(height: 5),
            const Text(
              'You are about to respond to this blood request.',
              textAlign: TextAlign.center,
              style: AppTextStyles.muted,
            ),
            const SizedBox(height: 18),
            Container(
              padding: const EdgeInsets.all(15),
              decoration: BoxDecoration(
                color: AppColors.softInputFill,
                borderRadius: BorderRadius.circular(16),
              ),
              child: Column(
                children: [
                  _row(
                    'Blood Type Match',
                    request.bloodType,
                    valueColor: AppColors.success,
                    trailing: Icons.check_circle_outline,
                  ),
                  _row(
                    'Date',
                    '${request.dateNeeded.month}/${request.dateNeeded.day}/${request.dateNeeded.year}',
                  ),
                  _row('Time', '9:00 AM - 5:00 PM'),
                  _row('Venue', request.hospitalName),
                  _row('Slots', '$currentResponses / $maxResponses'),
                  _row(
                    'Status',
                    'Screening Required',
                    valueColor: const Color(0xFFF04438),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppColors.alertBackground,
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Row(
                children: [
                  Icon(Icons.error_outline, color: Color(0xFFFF6676), size: 18),
                  SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Complete the eligibility screening first to continue.',
                      style: TextStyle(color: Color(0xFFFF6676), fontSize: 11),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            // Standard 44 na height (dating 48) — kaparehong sukat ng mga
            // ibang button sa app (blood_request_card.dart,
            // donation_drive_card.dart) para consistent ang "tabas" ng
            // lahat ng primary buttons.
            SizedBox(
              height: context.rs(44),
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: AppColors.accentLinearGradient,
                  borderRadius: BorderRadius.circular(context.rs(14)),
                ),
                child: ElevatedButton(
                  onPressed: onContinue,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.transparent,
                    shadowColor: Colors.transparent,
                    padding: EdgeInsets.zero,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(context.rs(14)),
                    ),
                  ),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(
                      'Continue Screening',
                      style: TextStyle(fontSize: context.rf(13)),
                    ),
                  ),
                ),
              ),
            ),
            SizedBox(height: context.rs(8)),
            SizedBox(
              height: context.rs(44),
              child: TextButton(
                onPressed: () => Navigator.pop(context),
                style: TextButton.styleFrom(
                  backgroundColor: const Color(0xFFF0F0F0),
                  foregroundColor: AppColors.textMuted,
                  padding: EdgeInsets.zero,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(context.rs(14)),
                  ),
                ),
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(
                    'Cancel',
                    style: TextStyle(fontSize: context.rf(13)),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _row(
    String label,
    String value, {
    Color? valueColor,
    IconData? trailing,
  }) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: const TextStyle(
              color: AppColors.textSecondary,
              fontSize: 12,
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              value,
              textAlign: TextAlign.end,
              style: TextStyle(
                color: valueColor ?? AppColors.textPrimary,
                fontSize: 12,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          if (trailing != null) ...[
            const SizedBox(width: 5),
            Icon(trailing, color: valueColor, size: 18),
          ],
        ],
      ),
    );
  }
}