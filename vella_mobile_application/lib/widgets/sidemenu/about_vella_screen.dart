import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/utils/app_snackbar.dart';
import '../../core/theme/theme.dart';

/// About VELLA — app info, tagline, bersyon, at mga may-gawa. Kasama rin
/// ang opisyal na contact (VELLA Facebook page).
class AboutVellaScreen extends StatelessWidget {
  const AboutVellaScreen({super.key});

  /// Ang version at build number ay galing sa `version:` field ng
  /// pubspec.yaml (e.g. `0.10.0+10`). Awtomatikong ipinapasa ito ng Flutter
  /// tool bilang `FLUTTER_BUILD_NAME` at `FLUTTER_BUILD_NUMBER` dart-define
  /// sa bawat build, kaya pubspec ang single source of truth at hindi na
  /// nang mag-drift ang in-app label.
  ///
  /// Ang `defaultValue` ay fallback lang para sa bihawang edge case na
  /// walang define (hal. handcrafted na `flutter run` konfigurasyon).
  static const String _appVersion = String.fromEnvironment(
    'FLUTTER_BUILD_NAME',
    defaultValue: '0.10.0',
  );
  static const String _buildNumber = String.fromEnvironment(
    'FLUTTER_BUILD_NUMBER',
    defaultValue: '10',
  );
  static const String _facebookUrl = 'https://www.facebook.com/vella.savinglives';

  Future<void> _openFacebook(BuildContext context) async {
    try {
      await launchUrl(
        Uri.parse(_facebookUrl),
        mode: LaunchMode.externalApplication,
      );
    } catch (_) {
      if (!context.mounted) return;
      showAppSnackBar(
        context,
        message: 'Unable to open Facebook right now. Please try again.',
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
          'About VELLA',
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
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 92,
                  height: 92,
                  padding: const EdgeInsets.all(12),
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: Color(0x14101018),
                        blurRadius: 12,
                        offset: Offset(0, 4),
                      ),
                    ],
                  ),
                  child: const Image(
                    image: AssetImage('assets/images/vella_logo_red_icon.png'),
                    fit: BoxFit.contain,
                  ),
                ),
              ),
              const SizedBox(height: 16),
              const Text(
                'VELLA',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 24,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF101828),
                  letterSpacing: 0.5,
                ),
              ),
              const SizedBox(height: 4),
              const Text(
                'Virtual Enhanced Lifeline for Lifeblood Accessibility',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                  color: AppColors.accent_color,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'Saving Lives. Just a Heartbeat Away.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 12,
                  fontStyle: FontStyle.italic,
                  color: Color(0xFF667085),
                ),
              ),
              const SizedBox(height: 18),
              Center(
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF1F1),
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: const Text(
                    'Version $_appVersion · Build $_buildNumber',
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: AppColors.accent_color,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 24),
              const _AboutSection(
                icon: Icons.favorite_outline_rounded,
                iconBgColor: Color(0xFFFFEBEF),
                iconColor: AppColors.accent_color,
                title: 'Our Mission',
                body:
                    'VELLA connects blood donors with lifesaving '
                    'opportunities — real-time alerts to matching requests, '
                    'blood donation drives, verified donor records, and '
                    'educational guides, all in one app.',
              ),
              const SizedBox(height: 12),
              const _AboutSection(
                icon: Icons.school_outlined,
                iconBgColor: Color(0xFFF0F9FF),
                iconColor: Color(0xFF026AA2),
                title: 'Capstone Project',
                body:
                    'VELLA is a capstone project with a real-world goal: to '
                    'actually be implemented and used by the blood program '
                    'in the province. Working with the Provincial Health '
                    'Office and partner healthcare institutions in '
                    'Marinduque, the project aims to move from a student '
                    'build into an operational tool that helps the blood '
                    'program connect donors to those in need.',
              ),
              const SizedBox(height: 12),
              const _AboutSection(
                icon: Icons.groups_rounded,
                iconBgColor: Color(0xFFF2F4F7),
                iconColor: Color(0xFF475467),
                title: 'Developed By',
                body:
                    'The VELLA Project Team, in collaboration with the '
                    'Provincial Health Office and partner healthcare '
                    'institutions in Marinduque, Philippines.',
              ),
              const SizedBox(height: 24),
              Text(
                'CONTACT & FEEDBACK',
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF98A2B3),
                  letterSpacing: 0.8,
                ),
              ),
              const SizedBox(height: 10),
              Container(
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
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 48,
                          height: 48,
                          decoration: BoxDecoration(
                            gradient: AppColors.accentLinearGradient,
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: const Icon(
                            Icons.message_rounded,
                            color: Colors.white,
                            size: 24,
                          ),
                        ),
                        const SizedBox(width: 14),
                        const Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'VELLA Facebook Page',
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: 14,
                                  fontWeight: FontWeight.w700,
                                  color: Color(0xFF101828),
                                ),
                              ),
                              SizedBox(height: 3),
                              Text(
                                'facebook.com/vella.savinglives',
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: 12,
                                  color: Color(0xFF98A2B3),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const Icon(
                          Icons.chevron_right_rounded,
                          color: Color(0xFF98A2B3),
                          size: 22,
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
              const SizedBox(height: 24),
              const Center(
                child: Text(
                  '© 2026 VELLA · All rights reserved.',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 11,
                    color: Color(0xFF98A2B3),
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

class _AboutSection extends StatelessWidget {
  final IconData icon;
  final Color iconBgColor;
  final Color iconColor;
  final String title;
  final String body;

  const _AboutSection({
    required this.icon,
    required this.iconBgColor,
    required this.iconColor,
    required this.title,
    required this.body,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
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
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: iconBgColor,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: iconColor, size: 21),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF101828),
                  ),
                ),
                const SizedBox(height: 5),
                Text(
                  body,
                  style: const TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 11.5,
                    fontWeight: FontWeight.w400,
                    height: 1.55,
                    color: AppColors.textBody,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}