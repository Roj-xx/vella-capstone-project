import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../donation/donation_drive_card.dart';
import '../eligibility_sheet.dart';
import 'learn_quiz_hub.dart';
import 'learn_shared.dart';

/// Learn's eligibility button opens the same screening used by Donation Drive.
class LearnEligibilityChecker {
  static Future<void> open(
    BuildContext context, {
    LearnQuizComplete? onQuizComplete,
  }) async {
    var passed = false;
    await showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (dialogContext) => EligibilitySheet(
        // The sheet requires a drive but never reads it; this is a self-check.
        drive: DonationDriveInfo(
          id: '',
          title: '',
          location: '',
          municipality: '',
          date: '',
          time: '',
          currentDonors: 0,
          maxDonors: 0,
          imageUrl: '',
          state: DriveState.open,
        ),
        onBack: () => Navigator.pop(dialogContext),
        onSuccess: () => passed = true,
      ),
    );
    // If not eligible, the sheet has already shown why.
    if (!passed || !context.mounted) return;

    final takeQuiz = await _showResult(context, eligible: true);
    if (takeQuiz == true && context.mounted) {
      LearnQuizHub.open(
        context,
        quizId: 'eligibility',
        title: 'Eligibility quick quiz',
        questions: _eligibilityQuestions,
        onComplete: onQuizComplete,
      );
    }
  }

  static Future<bool?> _showResult(
    BuildContext context, {
    required bool eligible,
  }) {
    final reducedMotion = MediaQuery.disableAnimationsOf(context);
    return showGeneralDialog<bool>(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'Close eligibility result',
      barrierColor: const Color(0x990F0710),
      transitionDuration: reducedMotion
          ? Duration.zero
          : const Duration(milliseconds: 320),
      pageBuilder: (context, animation, secondaryAnimation) => Dialog(
        backgroundColor: Colors.white,
        insetPadding: const EdgeInsets.symmetric(horizontal: 28),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(26)),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 28, 24, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 66,
                height: 66,
                decoration: BoxDecoration(
                  color: eligible
                      ? const Color(0xFFE9F8EF)
                      : const Color(0xFFFFF1F1),
                  shape: BoxShape.circle,
                ),
                child: Icon(
                  eligible
                      ? Icons.favorite_rounded
                      : Icons.health_and_safety_rounded,
                  color: eligible ? AppColors.success : AppColors.accent_color,
                  size: 32,
                ),
              ),
              const SizedBox(height: 16),
              Text(
                eligible ? 'You are eligible' : 'You are not eligible',
                textAlign: TextAlign.center,
                style: AppTextStyles.headingMedium.copyWith(fontSize: 21),
              ),
              const SizedBox(height: 8),
              Text(
                eligible
                    ? 'Your answers meet this quick self-check. Donation center staff will make the final decision.'
                    : 'One or more answers suggest you may need to wait or speak with donation center staff before donating.',
                textAlign: TextAlign.center,
                style: AppTextStyles.body.copyWith(fontSize: 12, height: 1.45),
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                child: LearnGradientButton(
                  label: 'Take eligibility quiz',
                  icon: Icons.quiz_rounded,
                  onTap: () => Navigator.of(context).pop(true),
                ),
              ),
              TextButton(
                onPressed: () => Navigator.of(context).pop(false),
                child: Text(
                  'Done',
                  style: AppTextStyles.headingSmall.copyWith(
                    color: AppColors.textSecondary,
                    fontSize: 12,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
      transitionBuilder: (context, animation, secondaryAnimation, child) {
        final curved = CurvedAnimation(
          parent: animation,
          curve: Curves.easeOutBack,
          reverseCurve: Curves.easeInCubic,
        );
        return FadeTransition(
          opacity: animation,
          child: ScaleTransition(scale: curved, child: child),
        );
      },
    );
  }
}

const _eligibilityQuestions = [
  LearnQuizQuestion(
    'Who makes the final decision about whether you can donate?',
    ['A quick online self-check', 'Donation center staff', 'A family member'],
    1,
    'The self-check is only preliminary. Donation center staff assess each donor.',
  ),
  LearnQuizQuestion(
    'What should you do if you feel unwell on donation day?',
    ['Tell the screening staff', 'Keep it to yourself', 'Donate as usual'],
    0,
    'Tell staff about illness, medicines, and recent health changes so they can assess you safely.',
  ),
  LearnQuizQuestion(
    'Why can a recent tattoo or piercing affect eligibility?',
    [
      'It may require a waiting period',
      'It changes your blood type',
      'It never affects donation',
    ],
    0,
    'A waiting period may apply; rules vary by location, so confirm with the donation center.',
  ),
];
