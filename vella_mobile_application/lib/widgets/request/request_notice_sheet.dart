import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../../core/utils/responsive.dart';

class RequestNoticeSheet extends StatefulWidget {
  final VoidCallback onStart;

  const RequestNoticeSheet({super.key, required this.onStart});

  @override
  State<RequestNoticeSheet> createState() => _RequestNoticeSheetState();
}

class _RequestNoticeSheetState extends State<RequestNoticeSheet> {
  bool agreed = false;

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
            const Icon(
              Icons.campaign_rounded,
              size: 48,
              color: AppColors.accentStart,
            ),
            const SizedBox(height: 10),
            const Text(
              'Eligibility Screening Notice',
              textAlign: TextAlign.center,
              style: AppTextStyles.headingSmall,
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppColors.alertBackground,
                border: Border.all(color: AppColors.alertBorder),
                borderRadius: BorderRadius.circular(14),
              ),
              child: const Text(
                'To help ensure a safe blood donation process, you will be asked a series of eligibility screening questions. Your responses will be kept confidential and used only to assess your eligibility. Please answer all questions honestly and accurately.',
                style: TextStyle(
                  color: Color(0xFFFF6676),
                  fontSize: 12,
                  height: 1.55,
                ),
              ),
            ),
            const SizedBox(height: 18),
            // Custom Row (sa halip na CheckboxListTile) para may full
            // control sa spacing — hindi kasi supported ang
            // `horizontalTitleGap` param sa CheckboxListTile sa Flutter
            // version na ito, kaya ito na lang ang paraan para
            // "idikit" ang checkbox sa label nito.
            InkWell(
              onTap: () => setState(() => agreed = !agreed),
              borderRadius: BorderRadius.circular(8),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  SizedBox(
                    width: 24,
                    height: 24,
                    child: Checkbox(
                      value: agreed,
                      onChanged: (value) =>
                          setState(() => agreed = value ?? false),
                      activeColor: AppColors.accent_color,
                      materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      visualDensity: VisualDensity.compact,
                    ),
                  ),
                  const SizedBox(width: 6),
                  const Expanded(
                    child: Text(
                      'I understand and agree to Proceed',
                      style: TextStyle(
                        fontSize: 13,
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(height: context.rs(8)),
            // Standard 44 na height (dating 48) — kaparehong sukat ng mga
            // ibang primary/secondary button sa app.
            SizedBox(
              height: context.rs(44),
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: agreed ? AppColors.accentLinearGradient : null,
                  color: agreed ? null : const Color(0xFFE9E9E9),
                  borderRadius: BorderRadius.circular(context.rs(14)),
                ),
                child: ElevatedButton(
                  onPressed: agreed ? widget.onStart : null,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.transparent,
                    disabledBackgroundColor: Colors.transparent,
                    shadowColor: Colors.transparent,
                    padding: EdgeInsets.zero,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(context.rs(14)),
                    ),
                  ),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(
                      'Start Screening',
                      style: TextStyle(
                        color: agreed ? Colors.white : AppColors.textMuted,
                        fontWeight: FontWeight.w700,
                        fontSize: context.rf(13),
                      ),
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
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: context.rf(13),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}