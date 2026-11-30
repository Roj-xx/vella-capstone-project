import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:url_launcher/url_launcher.dart';

import '../core/theme/theme.dart';
import '../core/utils/responsive.dart';
import '../services/api_client.dart';
import 'donor_record_matching_screen.dart';
import 'login_screen.dart';

/// Ipinapakita pagkatapos ng record-matching animation kapag napatunayang
/// DUPLICATE ang tugma — may umiiral nang APP account na may parehong mobile
/// number/impormasyon. Sa halip na gumawa ng bagong account, papuntahin ang
/// user sa login. Kung gusto nilang ibahin ang konektadong email, makipag-ugnay
/// sa suporta.
class DonorRecordDuplicateScreen extends StatefulWidget {
  final DonorMatchInfo info;

  const DonorRecordDuplicateScreen({super.key, required this.info});

  static const String facebookUrl = 'https://www.facebook.com/vella.savinglives';

  @override
  State<DonorRecordDuplicateScreen> createState() =>
      _DonorRecordDuplicateScreenState();
}

class _DonorRecordDuplicateScreenState extends State<DonorRecordDuplicateScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pageEntranceController;

  /// Ang umiiral nang email ng duplicate (APP) account, na kinukuha mula sa
  /// GET endpoint. Walang laman hangga't hindi pa na-load.
  String _linkedEmail = '';

  @override
  void initState() {
    super.initState();
    _pageEntranceController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    )..forward();
    _loadDuplicateEmail();
  }

  /// Kinukuha ang (naka-mask na) email ng umiiral nang APP account. POST
  /// para hindi mapunta ang personal na impormasyon sa URL/server logs.
  Future<void> _loadDuplicateEmail() async {
    try {
      final response = await http.post(
        Uri.parse('${ApiClient.baseUrl}/account-link/duplicate-email'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'mobileNumber': widget.info.mobileNumber,
          'dateOfBirth': widget.info.dateOfBirth,
          'firstName': widget.info.firstName,
          'lastName': widget.info.lastName,
          'middleName': widget.info.middleName,
          'nameSuffix': widget.info.nameSuffix,
        }),
      );
      if (response.statusCode < 200 || response.statusCode >= 300) return;
      final data = jsonDecode(response.body) as Map<String, dynamic>;
      final email = data['data']?['email'] as String? ?? '';
      if (!mounted) return;
      setState(() => _linkedEmail = email.trim());
    } catch (_) {
      // Pag-load error — ipagpatuloy lang nang walang ipinakitang email.
    }
  }

  @override
  void dispose() {
    _pageEntranceController.dispose();
    super.dispose();
  }

  Widget _staggeredSection(
    int index,
    int totalSections,
    Widget child, {
    double slideDistance = 0.06,
    double intervalSpan = 1.6,
  }) {
    final start = (index / totalSections).clamp(0.0, 1.0);
    final end = ((index + intervalSpan) / totalSections).clamp(0.0, 1.0);
    final animation = CurvedAnimation(
      parent: _pageEntranceController,
      curve: Interval(start, end, curve: Curves.easeOutCubic),
    );
    return FadeTransition(
      opacity: animation,
      child: SlideTransition(
        position: Tween<Offset>(
          begin: Offset(0, slideDistance),
          end: Offset.zero,
        ).animate(animation),
        child: child,
      ),
    );
  }

  void _goToLogin() {
    Navigator.of(context).pushAndRemoveUntil(
      MaterialPageRoute(builder: (_) => const LoginScreen()),
      (route) => false,
    );
  }

  Future<void> _openFacebook() async {
    try {
      await launchUrl(
        Uri.parse(DonorRecordDuplicateScreen.facebookUrl),
        mode: LaunchMode.externalApplication,
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: const Text(
            'Unable to open Facebook right now. Please try again.',
          ),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(24, 40, 24, 24),
          child: Column(
            children: [
              _staggeredSection(
                0,
                6,
                _buildBadge(),
                slideDistance: 0.1,
                intervalSpan: 2.4,
              ),
              const SizedBox(height: 24),
              _staggeredSection(
                1,
                6,
                const Text(
                  'An Account Already\nExists',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 20,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                    height: 1.3,
                  ),
                ),
              ),
              const SizedBox(height: 10),
              _staggeredSection(
                2,
                6,
                const Text(
                  "A donor account is already registered with this mobile "
                  "number. For your security, please log in to that account "
                  "instead of creating a new one.",
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 12,
                    color: AppColors.textMuted,
                    height: 1.4,
                  ),
                ),
              ),
              const SizedBox(height: 24),
              _staggeredSection(3, 6, _buildInfoCard()),
              const SizedBox(height: 14),
              _staggeredSection(4, 6, _buildSupportBanner()),
              const SizedBox(height: 20),
              _staggeredSection(5, 6, _buildActions(context)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBadge() {
    return SizedBox(
      width: 130,
      height: 130,
      child: Center(
        child: Container(
          width: 110,
          height: 110,
          decoration: const BoxDecoration(
            shape: BoxShape.circle,
            color: Color(0xFFFDF0EF),
          ),
          child: Center(
            child: Container(
              width: 82,
              height: 82,
              decoration: const BoxDecoration(
                shape: BoxShape.circle,
                color: Colors.white,
              ),
              child: const Icon(
                Icons.mark_email_read_outlined,
                size: 40,
                color: AppColors.accent_color,
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildInfoCard() {
    final rows = <(IconData, String, String)>[
      (Icons.person_outline, 'FULL NAME', widget.info.fullName),
      if (_linkedEmail.isNotEmpty)
        (Icons.email_outlined, 'LINKED EMAIL', _linkedEmail),
    ];

    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(context.rs(16)),
      decoration: BoxDecoration(
        color: AppColors.softInputFill,
        borderRadius: BorderRadius.circular(context.rs(16)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                Icons.description,
                color: AppColors.accent_color,
                size: context.rs(19),
              ),
              SizedBox(width: context.rs(8)),
              Text(
                'Matched Account',
                style: TextStyle(
                  fontFamily: AppTextStyles.fontFamily,
                  fontSize: context.rf(13),
                  fontWeight: FontWeight.w700,
                  color: AppColors.textPrimary,
                ),
              ),
            ],
          ),
          SizedBox(height: context.rs(12)),
          const Divider(height: 1, color: Color(0xFFE5E5E8)),
          SizedBox(height: context.rs(2)),
          for (int i = 0; i < rows.length; i++) ...[
            Padding(
              padding: EdgeInsets.symmetric(vertical: context.rs(8)),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(
                    rows[i].$1,
                    size: context.rs(14),
                    color: AppColors.textMuted,
                  ),
                  SizedBox(width: context.rs(8)),
                  Expanded(
                    flex: 4,
                    child: Text(
                      rows[i].$2,
                      style: TextStyle(
                        fontFamily: AppTextStyles.fontFamily,
                        fontSize: context.rf(9.5),
                        fontWeight: FontWeight.w600,
                        color: AppColors.textMuted,
                        letterSpacing: 0.3,
                      ),
                    ),
                  ),
                  SizedBox(width: context.rs(8)),
                  Expanded(
                    flex: 5,
                    child: Text(
                      rows[i].$3,
                      textAlign: TextAlign.right,
                      softWrap: true,
                      style: TextStyle(
                        fontFamily: AppTextStyles.fontFamily,
                        fontSize: context.rf(11),
                        fontWeight: FontWeight.w600,
                        color: AppColors.textPrimary,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: EdgeInsets.symmetric(horizontal: context.rs(2)),
              child: Divider(
                height: context.rs(1),
                thickness: 0.6,
                color: const Color(0xFFE5E5E8),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildSupportBanner() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFEFF6FF),
        borderRadius: BorderRadius.circular(12),
      ),
      child: const Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.support_agent, color: Color(0xFF1D6FE0), size: 18),
          SizedBox(width: 8),
          Expanded(
            child: Text(
              "If you would like to use a different email address, please "
              'contact our support team for assistance.',
              style: TextStyle(
                fontFamily: AppTextStyles.fontFamily,
                fontSize: 11,
                color: Color(0xFF1D6FE0),
                height: 1.4,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildActions(BuildContext context) {
    return Column(
      children: [
        SizedBox(
          width: double.infinity,
          height: 44,
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: AppColors.accentLinearGradient,
              borderRadius: BorderRadius.circular(14),
            ),
            child: ElevatedButton(
              onPressed: _goToLogin,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.transparent,
                disabledBackgroundColor: Colors.transparent,
                shadowColor: Colors.transparent,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
              child: const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(
                    'Log In',
                    style: TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w700,
                      fontSize: 14,
                    ),
                  ),
                  SizedBox(width: 8),
                  Icon(
                    Icons.arrow_forward_rounded,
                    color: Colors.white,
                    size: 18,
                  ),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 10),
        SizedBox(
          width: double.infinity,
          height: 44,
          child: TextButton(
            onPressed: _openFacebook,
            style: TextButton.styleFrom(
              backgroundColor: const Color(0xFFF0F0F0),
              foregroundColor: AppColors.textMuted,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
            child: const Text(
              'Contact Us',
              style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
            ),
          ),
        ),
      ],
    );
  }
}