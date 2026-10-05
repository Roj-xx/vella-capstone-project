import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/theme.dart';
import '../../core/utils/app_snackbar.dart';
import '../terms_and_conditions/terms_and_conditions_screen.dart';
import 'change_password_screen.dart';
import 'side_menu_item_tile.dart';

/// Privacy & Security — account email, in-app password change, at access
/// sa VELLA Privacy Policy at Terms & Conditions.
class PrivacySecurityScreen extends StatelessWidget {
  const PrivacySecurityScreen({super.key});

  static const String _privacyPolicyUrl =
      'https://vella-savinglives.com/privacy-policy';

  String? get _signedInEmail =>
      FirebaseAuth.instance.currentUser?.email;

  /// False kapag ang account ay hindi naka-link sa email/password
  /// (e.g. Google sign-in only), kaya hindi pwedeng magpalit ng password.
  bool get _hasPasswordProvider {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return true;
    return user.providerData.any((p) => p.providerId == 'password');
  }

  void _openScreen(BuildContext context, Widget screen) {
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => screen),
    );
  }

  Future<void> _openPrivacyPolicy(BuildContext context) async {
    try {
      await launchUrl(
        Uri.parse(_privacyPolicyUrl),
        mode: LaunchMode.externalApplication,
      );
    } catch (_) {
      if (!context.mounted) return;
      showAppSnackBar(
        context,
        message: 'Unable to open the privacy policy. Please try again.',
      );
    }
  }

  Widget _sectionLabel(String label) {
    return Padding(
      padding: const EdgeInsets.only(left: 4, bottom: 10),
      child: Text(
        label,
        style: const TextStyle(
          fontFamily: 'GoogleSans',
          fontSize: 11,
          fontWeight: FontWeight.w700,
          color: Color(0xFF98A2B3),
          letterSpacing: 0.8,
        ),
      ),
    );
  }

  Widget _card(List<Widget> children) {
    return Container(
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
          for (var i = 0; i < children.length; i++) ...[
            if (i > 0) const Divider(height: 1, color: Color(0xFFF2F4F7)),
            children[i],
          ],
        ],
      ),
    );
  }

  Widget _accountEmailCard() {
    final email = _signedInEmail;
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
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: const BoxDecoration(
              color: Color(0xFFFFF1F1),
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.alternate_email_rounded,
              color: Color(0xFFB42318),
              size: 20,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Signed in as',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 12,
                    fontWeight: FontWeight.w500,
                    color: Color(0xFF98A2B3),
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  email ?? 'No account email',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF101828),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final canChangePassword = _hasPasswordProvider;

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
          'Privacy & Security',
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
              _accountEmailCard(),
              const SizedBox(height: 24),
              _sectionLabel('PASSWORD & SECURITY'),
              _card([
                SideMenuItemTile(
                  icon: Icons.lock_outline_rounded,
                  iconBgColor: const Color(0xFFFFF1F1),
                  iconColor: const Color(0xFFB42318),
                  title: 'Change Password',
                  subtitle: canChangePassword
                      ? 'Update the password for your account'
                      : 'Not available for social sign-in accounts',
                  onTap: () => _openScreen(context, const ChangePasswordScreen()),
                ),
              ]),
              const SizedBox(height: 24),
              _sectionLabel('PRIVACY'),
              _card([
                SideMenuItemTile(
                  icon: Icons.policy_outlined,
                  iconBgColor: const Color(0xFFFFF1F1),
                  iconColor: const Color(0xFFB42318),
                  title: 'Privacy Policy',
                  subtitle: 'How VELLA handles your data',
                  onTap: () => _openPrivacyPolicy(context),
                ),
                const Divider(height: 1, color: Color(0xFFF2F4F7)),
                SideMenuItemTile(
                  icon: Icons.receipt_long_outlined,
                  iconBgColor: const Color(0xFFFFF1F1),
                  iconColor: const Color(0xFFB42318),
                  title: 'Terms & Conditions',
                  subtitle: 'VELLA EULA and terms of use',
                  onTap: () => _openScreen(
                    context,
                    const TermsAndConditionsScreen(readOnly: true),
                  ),
                ),
              ]),
            ],
          ),
        ),
      ),
    );
  }
}