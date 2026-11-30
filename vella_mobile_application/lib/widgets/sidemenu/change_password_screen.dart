import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../../core/utils/app_snackbar.dart';
import '../../screens/login_screen.dart';
import '../../services/auth_service.dart';
import '../shared/widgets/widgets.dart';

/// Change Password — in-app password update para sa email/password accounts.
/// Hindi ginagamitan ng email redirect; direkta sa Firebase Auth
/// (reauthenticate + updatePassword).
class ChangePasswordScreen extends StatefulWidget {
  const ChangePasswordScreen({super.key});

  @override
  State<ChangePasswordScreen> createState() => _ChangePasswordScreenState();
}

class _ChangePasswordScreenState extends State<ChangePasswordScreen>
    with WidgetsBindingObserver {
  final _formKey = GlobalKey<FormState>();
  final _currentController = TextEditingController();
  final _newController = TextEditingController();
  final _confirmController = TextEditingController();

  bool _isLoading = false;
  bool _isSendingReset = false;
  // Set once a reset link was emailed; the app then watches for the reset.
  bool _resetRequested = false;
  bool _handlingReset = false;
  bool _hasMinLength = false;
  bool _hasUpper = false;
  bool _hasLower = false;
  bool _hasNumber = false;
  bool _hasSpecial = false;

  /// True kapag may email/password provider ang account (i.e. pwedeng
  /// magpalit ng password). Google-only accounts ay magpapakita ng note.
  bool get _hasPasswordProvider {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return true;
    return user.providerData.any((p) => p.providerId == 'password');
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _newController.addListener(_onNewPasswordChanged);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _currentController.dispose();
    _newController.removeListener(_onNewPasswordChanged);
    _newController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

  void _onNewPasswordChanged() {
    final password = _newController.text;
    final hasMinLength = password.length >= 8;
    final hasUpper = RegExp(r'[A-Z]').hasMatch(password);
    final hasLower = RegExp(r'[a-z]').hasMatch(password);
    final hasNumber = RegExp(r'[0-9]').hasMatch(password);
    final hasSpecial =
        RegExp(r'[!@#$%^&*(),.?":{}|<>_\-+=/\\[\];`~]').hasMatch(password);

    setState(() {
      _hasMinLength = hasMinLength;
      _hasUpper = hasUpper;
      _hasLower = hasLower;
      _hasNumber = hasNumber;
      _hasSpecial = hasSpecial;
    });
  }

  void _showCustomSnackBar(String text, {IconData icon = Icons.error_outline, Color iconColor = AppColors.error}) {
    showAppSnackBar(context, message: text, icon: icon, iconColor: iconColor);
  }

  String? _validateCurrent(String? value) {
    if ((value ?? '').isEmpty) return 'Current password is required.';
    return null;
  }

  String? _validateNew(String? value) {
    final password = value ?? '';
    if (password.isEmpty) return 'New password is required.';
    if (password.length < 8) return 'New password must be at least 8 characters long.';

    final current = _currentController.text;
    if (current.isNotEmpty && password == current) {
      return 'New password must be different from your current password.';
    }

    final hasUpper = RegExp(r'[A-Z]').hasMatch(password);
    final hasLower = RegExp(r'[a-z]').hasMatch(password);
    final hasNumber = RegExp(r'[0-9]').hasMatch(password);
    final hasSpecial =
        RegExp(r'[!@#$%^&*(),.?":{}|<>_\-+=/\\[\];`~]').hasMatch(password);

    final List<String> missing = [];
    if (!hasUpper) missing.add('an uppercase letter');
    if (!hasLower) missing.add('a lowercase letter');
    if (!hasNumber) missing.add('a number');
    if (!hasSpecial) missing.add('a special character');

    if (missing.isNotEmpty) {
      return 'New password is missing: ${missing.join(', ')}.';
    }
    return null;
  }

  String? _validateConfirm(String? value) {
    final confirm = value ?? '';
    if (confirm.isEmpty) return 'Please confirm your new password.';
    if (confirm != _newController.text) return 'Passwords do not match.';
    return null;
  }

  Future<void> _submit() async {
    if (_isLoading) return;
    if (!_formKey.currentState!.validate()) return;

    final user = FirebaseAuth.instance.currentUser;
    if (user == null) {
      _showCustomSnackBar('No signed-in account found.');
      return;
    }

    setState(() => _isLoading = true);

    try {
      final email = user.email ?? '';
      final credential = EmailAuthProvider.credential(
        email: email,
        password: _currentController.text,
      );

      await user.reauthenticateWithCredential(credential);
      await user.updatePassword(_newController.text);

      if (!mounted) return;
      _showCustomSnackBar(
        'Password changed successfully.',
        icon: Icons.check_circle_outline,
        iconColor: const Color(0xFF22A354),
      );
      Navigator.of(context).pop();
    } on FirebaseAuthException catch (e) {
      if (mounted) _showCustomSnackBar(_friendlyAuthMessage(e));
    } catch (_) {
      if (mounted) _showCustomSnackBar('Something went wrong. Please try again.');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  // For a signed-in donor who forgot the current password: email a reset link.
  Future<void> _sendResetLink() async {
    final email = FirebaseAuth.instance.currentUser?.email;
    if (_isSendingReset || email == null || email.isEmpty) return;
    setState(() => _isSendingReset = true);
    try {
      await FirebaseAuth.instance.sendPasswordResetEmail(email: email);
      if (!mounted) return;
      _resetRequested = true;
      _showCustomSnackBar(
        'Reset link sent to $email. After you reset your password, you will '
        'be asked to log in again.',
        icon: Icons.mark_email_read_outlined,
        iconColor: const Color(0xFF22A354),
      );
    } on FirebaseAuthException catch (e) {
      if (mounted) _showCustomSnackBar(_friendlyAuthMessage(e));
    } catch (_) {
      if (mounted) _showCustomSnackBar('Something went wrong. Please try again.');
    } finally {
      if (mounted) setState(() => _isSendingReset = false);
    }
  }

  // Back from the email app: a password reset revokes this session, so a
  // failed token refresh means the password was changed.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && _resetRequested) {
      _checkPasswordWasReset();
    }
  }

  Future<void> _checkPasswordWasReset() async {
    if (_handlingReset) return;
    _handlingReset = true;
    try {
      final user = FirebaseAuth.instance.currentUser;
      if (user != null) await user.getIdToken(true);
      if (user != null) return; // Session still valid: not reset yet.
    } on FirebaseAuthException catch (e) {
      const revoked = {
        'user-token-expired',
        'invalid-user-token',
        'invalid-credential',
      };
      if (!revoked.contains(e.code)) return;
    } catch (_) {
      return;
    } finally {
      _handlingReset = false;
    }
    await _logOutAfterReset();
  }

  Future<void> _logOutAfterReset() async {
    if (!mounted) return;
    await showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Password changed'),
        content: const Text(
          'Your password was changed. For your security, please log in again '
          'with your new password.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: const Text('Log in'),
          ),
        ],
      ),
    );
    await AuthService.signOut();
    if (!mounted) return;
    Navigator.of(context).pushAndRemoveUntil(
      MaterialPageRoute(builder: (_) => const LoginScreen()),
      (_) => false,
    );
  }

  String _friendlyAuthMessage(FirebaseAuthException e) {
    switch (e.code) {
      case 'invalid-credential':
      case 'wrong-password':
        return 'Current password is incorrect.';
      case 'weak-password':
        return 'New password is too weak.';
      case 'too-many-requests':
        return 'Too many attempts. Please try again later.';
      case 'network-request-failed':
        return 'No internet connection. Please try again.';
      case 'requires-recent-login':
        return 'Please sign in again before changing your password.';
      default:
        return e.message ?? 'Something went wrong. Please try again.';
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
          'Change Password',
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
          child: _hasPasswordProvider
              ? _buildForm()
              : _buildPasswordUnavailableNote(),
        ),
      ),
    );
  }

  Widget _buildSectionLabel(String label) {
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

  Widget _buildForm() {
    return Form(
      key: _formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _buildSectionLabel('VERIFY YOUR IDENTITY'),
          AnimatedInputField(
            label: 'Current Password',
            icon: Icons.lock_outline_rounded,
            controller: _currentController,
            obscure: true,
            validator: _validateCurrent,
            textInputAction: TextInputAction.next,
          ),
          const SizedBox(height: 20),
          _buildSectionLabel('SET A NEW PASSWORD'),
          AnimatedInputField(
            label: 'New Password',
            icon: Icons.lock_reset_rounded,
            controller: _newController,
            obscure: true,
            validator: _validateNew,
            textInputAction: TextInputAction.next,
          ),
          PasswordRequirementsPanel(
            controller: _newController,
            hasMinLength: _hasMinLength,
            hasUpper: _hasUpper,
            hasLower: _hasLower,
            hasNumber: _hasNumber,
            hasSpecial: _hasSpecial,
          ),
          const SizedBox(height: 16),
          AnimatedInputField(
            label: 'Confirm New Password',
            icon: Icons.verified_user_outlined,
            controller: _confirmController,
            obscure: true,
            validator: _validateConfirm,
            textInputAction: TextInputAction.done,
          ),
          const SizedBox(height: 24),
          AccentGradientButton(
            text: _isLoading ? 'Updating...' : 'Update Password',
            height: 52,
            borderRadius: 16,
            trailingIcon: _isLoading ? null : Icons.check_rounded,
            onPressed: _isLoading ? null : _submit,
            textStyle: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w700,
              fontFamily: 'GoogleSans',
            ),
            boxShadow: [
              BoxShadow(
                color: AppColors.accent_color.withValues(alpha: 0.18),
                blurRadius: 12,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Center(
            child: GestureDetector(
              onTap: _isSendingReset ? null : _sendResetLink,
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Text(
                  _isSendingReset ? 'Sending reset link...' : 'Forgot password?',
                  style: const TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: AppColors.accent_color,
                    decoration: TextDecoration.underline,
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'Use your new password the next time you sign in to VELLA.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 12,
              color: Color(0xFF667085),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPasswordUnavailableNote() {
    return Container(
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
      child: const Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            Icons.info_outline_rounded,
            color: Color(0xFFB42318),
            size: 20,
          ),
          SizedBox(width: 12),
          Expanded(
            child: Text(
              'Password changes are only available for accounts signed in '
              'with an email and password. Your current account is linked '
              'to a social sign-in provider, so no password is required.',
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 12.5,
                height: 1.4,
                fontWeight: FontWeight.w500,
                color: Color(0xFF475467),
              ),
            ),
          ),
        ],
      ),
    );
  }
}