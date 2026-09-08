import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/theme/theme.dart';

/// Help Center — pang-araw-araw na FAQs at suporta. Habang wala pang
/// in-app support system, ang "Still need help?" na bahagi ay nagdadala
/// sa VELLA Facebook page.
class HelpCenterScreen extends StatelessWidget {
  const HelpCenterScreen({super.key});

  static const String _facebookUrl = 'https://www.facebook.com/vella.savinglives';

  static const List<({String question, String answer})> _faqs = [
    (
      question: 'How do I register as a blood donor?',
      answer:
          'Tap "Register" on the Get Started screen, then follow the steps: '
          'enter your personal information, set up your donor info (blood '
          'type, donor type, and last donation date if applicable), and '
          'submit your application for review.',
    ),
    (
      question: 'Who can donate blood?',
      answer:
          'Donors generally need to be at least 18 years old, weigh at '
          'least 50 kg, be in good health, and not have any condition or '
          'medication that prevents safe donation. The final evaluation '
          'is made by the blood service facility or accredited '
          'healthcare institution.',
    ),
    (
      question: 'What happens after I submit my application?',
      answer:
          'Your application goes under review. Once verified by an '
          'administrator, you will receive your donor ID and can join '
          'blood donation drives and respond to blood requests.',
    ),
    (
      question: 'How do I join a blood donation drive?',
      answer:
          'Go to the Donate tab, open an upcoming donation drive, and tap '
          '"Join Drive". You can cancel your slot anytime from the same '
          'screen before the drive date.',
    ),
    (
      question: 'How do I respond to a blood request?',
      answer:
          'Open the Request tab and pick an urgent request matching your '
          'blood type. Respond to indicate you can help, and the request '
          'organizer will coordinate with you.',
    ),
    (
      question: 'How will I receive notifications?',
      answer:
          'Allow notifications when the app asks for permission, and sign '
          'in on your device. You will receive alerts about drives, '
          'requests, and updates about your application.',
    ),
    (
      question: 'How do I send feedback or report a bug?',
      answer:
          'Open the side menu, go to Support > Send Feedback. For now you '
          'can message the VELLA Facebook page to submit feedback or '
          'report issues you encounter.',
    ),
  ];

  Future<void> _openFacebook(BuildContext context) async {
    try {
      await launchUrl(
        Uri.parse(_facebookUrl),
        mode: LaunchMode.externalApplication,
      );
    } catch (_) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(
          const SnackBar(
            behavior: SnackBarBehavior.floating,
            content: Text(
              'Unable to open Facebook right now. Please try again.',
              style: TextStyle(fontFamily: AppTextStyles.fontFamily),
            ),
          ),
        );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(
            Icons.arrow_back_ios_new_rounded,
            color: Color(0xFF101828),
            size: 20,
          ),
          onPressed: () => Navigator.pop(context),
        ),
        title: const Text(
          'Help Center',
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: 16,
            fontWeight: FontWeight.w700,
            color: Color(0xFF101828),
          ),
        ),
        centerTitle: true,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.only(bottom: 28),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const _HelpBanner(),
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 22, 20, 0),
                child: Text(
                  'FREQUENTLY ASKED QUESTIONS',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: const Color(0xFF98A2B3),
                    letterSpacing: 0.8,
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 10, 20, 0),
                child: Container(
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.02),
                        blurRadius: 10,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(20),
                    child: Column(
                      children: [
                        for (var i = 0; i < _faqs.length; i++) ...[
                          if (i > 0)
                            const Divider(
                              height: 1,
                              indent: 16,
                              endIndent: 16,
                              color: Color(0xFFF2F4F7),
                            ),
                          _FaqTile(faq: _faqs[i]),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 20),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                child: Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.02),
                        blurRadius: 10,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: const Color(0xFFF0F9FF),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: const Icon(
                              Icons.live_help_outlined,
                              color: Color(0xFF026AA2),
                              size: 20,
                            ),
                          ),
                          const SizedBox(width: 12),
                          const Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Still need help?',
                                  style: TextStyle(
                                    fontFamily: 'GoogleSans',
                                    fontSize: 14,
                                    fontWeight: FontWeight.w700,
                                    color: Color(0xFF101828),
                                  ),
                                ),
                                SizedBox(height: 3),
                                Text(
                                  'Message us on our Facebook page',
                                  style: TextStyle(
                                    fontFamily: 'GoogleSans',
                                    fontSize: 12,
                                    color: Color(0xFF667085),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      SizedBox(
                        width: double.infinity,
                        height: 42,
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            gradient: AppColors.accentLinearGradient,
                            borderRadius: BorderRadius.circular(13),
                          ),
                          child: ElevatedButton(
                            onPressed: () => _openFacebook(context),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.transparent,
                              disabledBackgroundColor: Colors.transparent,
                              shadowColor: Colors.transparent,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(13),
                              ),
                            ),
                            child: const Text(
                              'Message VELLA on Facebook',
                              style: TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w700,
                                fontSize: 13,
                                fontFamily: 'GoogleSans',
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _HelpBanner extends StatelessWidget {
  const _HelpBanner();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: AppColors.accentLinearGradient,
        borderRadius: BorderRadius.only(
          bottomLeft: Radius.circular(28),
          bottomRight: Radius.circular(28),
        ),
        boxShadow: [
          BoxShadow(
            color: Color(0x29000000),
            blurRadius: 12,
            offset: Offset(0, 4),
          ),
        ],
      ),
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 22),
      child: const Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.support_agent_rounded, color: Colors.white, size: 30),
          SizedBox(height: 12),
          Text(
            'How can we help you?',
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 19,
              fontWeight: FontWeight.w700,
              color: Colors.white,
            ),
          ),
          SizedBox(height: 5),
          Text(
            'Browse the frequently asked questions below, or reach out '
            'to us directly through our official channels.',
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 12,
              fontWeight: FontWeight.w400,
              height: 1.4,
              color: Colors.white70,
            ),
          ),
        ],
      ),
    );
  }
}

class _FaqTile extends StatelessWidget {
  final ({String question, String answer}) faq;

  const _FaqTile({required this.faq});

  @override
  Widget build(BuildContext context) {
    return Theme(
      data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
      child: ExpansionTile(
        tilePadding: const EdgeInsets.symmetric(horizontal: 16),
        childrenPadding: const EdgeInsets.only(left: 16, right: 16, bottom: 16),
        iconColor: AppColors.accent_color,
        collapsedIconColor: const Color(0xFF98A2B3),
        shape: const RoundedRectangleBorder(),
        collapsedShape: const RoundedRectangleBorder(),
        title: Text(
          faq.question,
          style: const TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: 13,
            fontWeight: FontWeight.w700,
            color: Color(0xFF101828),
          ),
        ),
        children: [
          Align(
            alignment: Alignment.centerLeft,
            child: Text(
              faq.answer,
              style: const TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 11.5,
                fontWeight: FontWeight.w400,
                height: 1.55,
                color: AppColors.textBody,
              ),
            ),
          ),
        ],
      ),
    );
  }
}