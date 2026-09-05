import 'package:flutter/material.dart';
import 'dart:ui';
import '../core/theme/theme.dart';
import '../core/utils/responsive.dart';
import 'donation/donation_drive_card.dart';

class ScreeningQuestion {
  final int stepNumber;
  final String title;
  final String whyWeAsk;
  final String imagePath;
  final bool expectedAnswer; // true if Yes is correct, false if No is correct
  final String ineligibleReason;

  const ScreeningQuestion({
    required this.stepNumber,
    required this.title,
    required this.whyWeAsk,
    required this.imagePath,
    required this.expectedAnswer,
    required this.ineligibleReason,
  });
}

class EligibilitySheet extends StatefulWidget {
  final DonationDriveInfo drive;
  final VoidCallback onBack;
  final VoidCallback onSuccess;

  const EligibilitySheet({
    super.key,
    required this.drive,
    required this.onBack,
    required this.onSuccess,
  });

  @override
  State<EligibilitySheet> createState() => _EligibilitySheetState();
}

class _EligibilitySheetState extends State<EligibilitySheet> {
  int _currentStepIndex = 0;
  bool _isIneligible = false;
  String _currentFailedReason = '';

  final List<ScreeningQuestion> _questions = const [
    ScreeningQuestion(
      stepNumber: 1,
      title: 'Are you between 18 and 65 years old?',
      whyWeAsk: 'Ensures donor is within safe donation age range.',
      imagePath: 'assets/images/steps/step1.png',
      expectedAnswer: true,
      ineligibleReason:
          'Donors must be at least 18 years old to participate in blood donation activities.',
    ),
    ScreeningQuestion(
      stepNumber: 2,
      title: 'Do you weigh at least 50 kg (110 lbs)?',
      whyWeAsk:
          'Weight is assessed to ensure donor has sufficient blood volume.',
      imagePath: 'assets/images/steps/step2.png',
      expectedAnswer: true,
      ineligibleReason:
          'Donors must weigh at least 50 kg to ensure safe blood donation volumes.',
    ),
    ScreeningQuestion(
      stepNumber: 3,
      title: 'Have you received a tattoo or piercing in the past 12 months?',
      whyWeAsk:
          'Deferral is required to prevent risk of blood-borne infections.',
      imagePath: 'assets/images/steps/step3.png',
      expectedAnswer: false,
      ineligibleReason:
          'A standard 12-month deferral is required after getting tattoos or piercings.',
    ),
    ScreeningQuestion(
      stepNumber: 4,
      title: 'Are you feeling unwell, or do you have a fever today?',
      whyWeAsk: 'Donors must be in optimal health to ensure safe extraction.',
      imagePath: 'assets/images/steps/step4.png',
      expectedAnswer: false,
      ineligibleReason:
          'Donors must feel completely healthy and symptom-free on the day of donation.',
    ),
    ScreeningQuestion(
      stepNumber: 5,
      title: 'Have you had surgery or hospitalization recently?',
      whyWeAsk: 'Recovery status must be considered.',
      imagePath: 'assets/images/steps/step5.png',
      expectedAnswer: false,
      ineligibleReason:
          'Recent surgery or hospitalization may require a recovery period before donating blood.',
    ),
    ScreeningQuestion(
      stepNumber: 6,
      title: 'Do you have a heart condition?',
      whyWeAsk: 'Some heart conditions may affect donation safety.',
      imagePath: 'assets/images/steps/step6.png',
      expectedAnswer: false,
      ineligibleReason:
          'Certain heart conditions may affect your eligibility to donate blood.',
    ),
    ScreeningQuestion(
      stepNumber: 7,
      title: "Have you engaged in 'at risk' sexual activity in the past 3 months?",
      whyWeAsk: 'To help keep the blood supply safe for all.',
      imagePath: 'assets/images/steps/step7.png',
      expectedAnswer: false,
      ineligibleReason:
          'Recent high-risk sexual activity may require a temporary waiting period before blood donation.',
    ),
    ScreeningQuestion(
      stepNumber: 8,
      title: 'For female donors: Are you currently pregnant or recently gave birth?',
      whyWeAsk: 'Protects donor health and recovery.',
      imagePath: 'assets/images/steps/step8.png',
      expectedAnswer: false,
      ineligibleReason:
          'Pregnancy and recent childbirth may require a waiting period before donating blood.',
    ),
  ];

  void _handleUserAnswer(bool userAnswer) {
    final currentQuestion = _questions[_currentStepIndex];

    if (userAnswer == currentQuestion.expectedAnswer) {
      if (_currentStepIndex < _questions.length - 1) {
        setState(() {
          _currentStepIndex++;
        });
      } else {
        Navigator.pop(context);
        widget.onSuccess();
      }
    } else {
      setState(() {
        _isIneligible = true;
        _currentFailedReason = currentQuestion.ineligibleReason;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    // BackdropFilter added to blur the background behind the dialog window natively
    return BackdropFilter(
      filter: ImageFilter.blur(sigmaX: 5, sigmaY: 5),
      child: SafeArea(
        child: Dialog(
          backgroundColor: Colors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(context.rs(28)),
          ),
          insetPadding: EdgeInsets.symmetric(horizontal: context.rs(24)),
          child: ConstrainedBox(
            constraints: BoxConstraints(maxHeight: context.hp(88)),
            child: SingleChildScrollView(
              padding: EdgeInsets.symmetric(
                horizontal: context.rs(20),
                vertical: context.rs(28),
              ),
              child: AnimatedSize(
                duration: const Duration(milliseconds: 300),
                curve: Curves.easeInOut,
                child: _isIneligible
                    ? _buildIneligibleView()
                    : _buildQuestionStepView(),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildQuestionStepView() {
    final currentQuestion = _questions[_currentStepIndex];

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Center(
          child: Column(
            children: [
              Text(
                'Step ${_currentStepIndex + 1} of 8',
                style: const TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 13,
                  fontWeight: FontWeight.w500,
                  color: Color(0xFF667085),
                ),
              ),
              SizedBox(height: context.rs(10)),
              // Horizontal progress indicator line that grows dynamically when correct
              Container(
                width: context.rs(180),
                height: context.rs(4),
                decoration: BoxDecoration(
                  color: const Color(0xFFF2F4F7),
                  borderRadius: BorderRadius.circular(100),
                ),
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 350),
                    curve: Curves.easeOutCubic,
                    width: context.rs(180) * ((_currentStepIndex + 1) / 8),
                    height: context.rs(4),
                    decoration: BoxDecoration(
                      color: const Color(0xFF870013),
                      borderRadius: BorderRadius.circular(100),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        SizedBox(height: context.rs(12)),

        Center(
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 400),
            switchInCurve: Curves.easeInOut,
            switchOutCurve: Curves.easeInOut,
            transitionBuilder: (Widget child, Animation<double> animation) {
              return FadeTransition(opacity: animation, child: child);
            },
            child: SizedBox(
              key: ValueKey<int>(_currentStepIndex),
              height: context.rs(160),
              width: context.rs(160),
              child: Image.asset(
                currentQuestion.imagePath,
                fit: BoxFit.contain,
                errorBuilder: (context, error, stackTrace) => const Icon(
                  Icons.favorite,
                  color: AppColors.accent_color,
                  size: 48,
                ),
              ),
            ),
          ),
        ),
        SizedBox(height: context.rs(12)),

        AnimatedSwitcher(
          duration: const Duration(milliseconds: 350),
          transitionBuilder: (Widget child, Animation<double> animation) {
            return FadeTransition(opacity: animation, child: child);
          },
          child: Text(
            currentQuestion.title,
            key: ValueKey<String>(currentQuestion.title),
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 18,
              fontWeight: FontWeight.w700,
              color: Color(0xFF101828),
              height: 1.35,
            ),
          ),
        ),
        SizedBox(height: context.rs(16)),

        AnimatedSwitcher(
          duration: const Duration(milliseconds: 350),
          transitionBuilder: (Widget child, Animation<double> animation) {
            return FadeTransition(opacity: animation, child: child);
          },
          child: Container(
            key: ValueKey<String>(currentQuestion.whyWeAsk),
            padding: EdgeInsets.symmetric(
              horizontal: context.rs(16),
              vertical: context.rs(12),
            ),
            decoration: BoxDecoration(
              color: const Color(0xFFFFF1F1),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Center(
              // Using RichText layout to style the "Why we ask:" prefix to be bold
              child: RichText(
                textAlign: TextAlign.center,
                text: TextSpan(
                  style: const TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize:
                        10.5, // Reduced font size to look compact & premium
                    color: Color(0xFFF04438),
                    height: 1.4,
                  ),
                  children: [
                    const TextSpan(
                      text: 'Why we ask: ',
                      style: TextStyle(
                        fontWeight:
                            FontWeight.w700, // Semi-bold/bold style on label
                      ),
                    ),
                    TextSpan(
                      text: currentQuestion.whyWeAsk,
                      style: const TextStyle(fontWeight: FontWeight.w500),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        SizedBox(height: context.rs(16)),

        // Standard 44 na height (dating 52) — kaparehong sukat ng mga
        // ibang button sa app (blood_request_card.dart,
        // donation_drive_card.dart, request_confirmation_sheet.dart,
        // request_notice_sheet.dart) para consistent ang tabas ng lahat
        // ng primary/secondary buttons.
        Row(
          children: [
            Expanded(
              child: Container(
                height: context.rs(44),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(context.rs(14)),
                  gradient: AppColors.accentLinearGradient,
                ),
                child: ElevatedButton(
                  onPressed: () => _handleUserAnswer(true),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.transparent,
                    shadowColor: Colors.transparent,
                    elevation: 0,
                    padding: EdgeInsets.zero,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(context.rs(14)),
                    ),
                  ),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(
                      'Yes',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: context.rf(14),
                        fontWeight: FontWeight.w700,
                        color: Colors.white,
                      ),
                    ),
                  ),
                ),
              ),
            ),
            SizedBox(width: context.rs(12)),
            Expanded(
              child: SizedBox(
                height: context.rs(44),
                child: ElevatedButton(
                  onPressed: () => _handleUserAnswer(false),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFFF2F4F7),
                    elevation: 0,
                    padding: EdgeInsets.zero,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(context.rs(14)),
                    ),
                  ),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(
                      'No',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: context.rf(14),
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF475467),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
        SizedBox(height: context.rs(12)),

        SizedBox(
          height: context.rs(44),
          width: double.infinity,
          child: OutlinedButton(
            onPressed: widget.onBack,
            style: OutlinedButton.styleFrom(
              side: const BorderSide(color: Color(0xFFEAECF0), width: 1.2),
              padding: EdgeInsets.zero,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(context.rs(14)),
              ),
            ),
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                'Cancel Screening',
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: context.rf(13),
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF667085),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildIneligibleView() {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Center(
          child: SizedBox(
            height: context.rs(100),
            width: context.rs(100),
            child: Image.asset(
              'assets/images/sad_blood.png',
              fit: BoxFit.contain,
              errorBuilder: (context, error, stackTrace) => const Icon(
                Icons.sentiment_dissatisfied_rounded,
                color: AppColors.accent_color,
                size: 64,
              ),
            ),
          ),
        ),
        SizedBox(height: context.rs(20)),

        const Text(
          'Ineligible to Donate',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: 20,
            fontWeight: FontWeight.w700,
            color: Color(0xFF101828),
          ),
        ),
        SizedBox(height: context.rs(12)),

        Padding(
          padding: EdgeInsets.symmetric(horizontal: context.rs(16)),
          child: Text(
            _currentFailedReason,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 14,
              height: 1.45,
              fontWeight: FontWeight.w400,
              color: Color(0xFF667085),
            ),
          ),
        ),
        SizedBox(height: context.rs(32)),

        Container(
          height: context.rs(44),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(context.rs(14)),
            gradient: AppColors.accentLinearGradient,
          ),
          child: Material(
            color: Colors.transparent,
            borderRadius: BorderRadius.circular(context.rs(14)),
            child: InkWell(
              onTap: () {
                Navigator.pop(context);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text(
                      'Navigating to Learn Section...',
                      style: TextStyle(fontFamily: 'GoogleSans'),
                    ),
                    behavior: SnackBarBehavior.floating,
                  ),
                );
              },
              borderRadius: BorderRadius.circular(context.rs(14)),
              child: Center(
                child: Text(
                  'Learn More',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: context.rf(14),
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                  ),
                ),
              ),
            ),
          ),
        ),
        SizedBox(height: context.rs(10)),
        SizedBox(
          height: context.rs(44),
          child: TextButton(
            onPressed: () => Navigator.pop(context),
            style: TextButton.styleFrom(
              backgroundColor: const Color(0xFFF2F4F7),
              padding: EdgeInsets.zero,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(context.rs(14)),
              ),
            ),
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                'Close',
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: context.rf(14),
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF475467),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}