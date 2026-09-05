import 'dart:convert';
import 'dart:math' as math;
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../../core/theme/theme.dart';
import '../shared/widgets/widgets.dart';
import '../../screens/login_screen.dart';
import 'check_email_screen.dart';

/// Adjust these two relative import paths above if your actual folder
/// structure is different:
///  - '../../core/theme/theme.dart'   -> same theme.dart used by login/registration
///  - '../shared/widgets/widgets.dart' -> AccentGradientButton
///  - '../../screens/login_screen.dart' -> wherever LoginScreen actually lives

class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen>
    with TickerProviderStateMixin {
  // --- MGA BASE VALUES NA PWEDE MONG I-ADJUST (same base bilang Login) ---
  static const double _baseHorizontalPadding = 24;
  static const double _baseLogoSize = 135;
  static const double _baseLogoAreaHeight = 155;
  static const double _baseButtonHeight = 48;

  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _emailFocus = FocusNode();

  bool _isLoading = false;

  late final AnimationController _controller;

  // Intro Entrance Animations (parehong timing style ng Login/Registration)
  late final Animation<double> _whiteLogoFade;
  late final Animation<double> _redLogoFade;
  late final Animation<double> _logoOpacity;
  late final Animation<double> _logoRotateY;
  late final Animation<Offset> _logoSlideUp;
  late final Animation<double> _logoScale;

  late final Animation<double> _titleFade;
  late final Animation<Offset> _titleSlide;
  late final Animation<double> _subtitleFade;
  late final Animation<Offset> _subtitleSlide;

  late final Animation<double> _fieldFade;
  late final Animation<Offset> _fieldSlide;

  late final Animation<double> _buttonFade;
  late final Animation<Offset> _buttonSlide;

  late final Animation<double> _bottomFade;

  @override
  void initState() {
    super.initState();

    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2400),
    );

    _whiteLogoFade = Tween<double>(begin: 1.0, end: 0.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.00, 0.20, curve: Curves.easeOut),
      ),
    );

    _redLogoFade = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.10, 0.35, curve: Curves.easeIn),
      ),
    );

    _logoOpacity = Tween<double>(begin: 0.5, end: 1.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.00, 0.45, curve: Curves.easeInOut),
      ),
    );

    _logoRotateY = Tween<double>(begin: 0.4 * math.pi, end: 0.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.05, 0.50, curve: Curves.easeOutCubic),
      ),
    );

    _logoSlideUp = Tween<Offset>(
      begin: const Offset(0, 0.38),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.00, 0.50, curve: Curves.easeOutCubic),
      ),
    );

    _logoScale = Tween<double>(begin: 0.88, end: 1.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.00, 0.45, curve: Curves.easeOutBack),
      ),
    );

    _titleFade = _fade(0.30, 0.48);
    _titleSlide = _up(0.30, 0.50);

    _subtitleFade = _fade(0.36, 0.54);
    _subtitleSlide = _up(0.36, 0.56);

    _fieldFade = _fade(0.44, 0.62);
    _fieldSlide = _up(0.44, 0.64);

    _buttonFade = _fade(0.58, 0.76);
    _buttonSlide = _up(0.58, 0.78);

    _bottomFade = _fade(0.72, 0.90);

    _controller.forward();

    _emailFocus.addListener(_onFocusChanged);
  }

  void _onFocusChanged() {
    if (mounted) setState(() {});
  }

  Animation<double> _fade(double begin, double end) {
    return Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(
        parent: _controller,
        curve: Interval(begin, end, curve: Curves.easeIn),
      ),
    );
  }

  Animation<Offset> _up(double begin, double end) {
    return Tween<Offset>(
      begin: const Offset(0, 0.20),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(
        parent: _controller,
        curve: Interval(begin, end, curve: Curves.easeOutCubic),
      ),
    );
  }

  void _showCustomSnackBar(String text) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: Colors.white,
        behavior: SnackBarBehavior.floating,
        elevation: 4,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: const BorderSide(color: Color(0xFFE5E7EB)),
        ),
        content: Text(
          text,
          style: const TextStyle(
            fontFamily: 'GoogleSans',
            color: Color(0xFF1F2937),
            fontSize: 13.5,
            fontWeight: FontWeight.w500,
          ),
        ),
      ),
    );
  }

  String? _validateEmail(String? value) {
    final email = value?.trim() ?? '';
    if (email.isEmpty) return 'Email address is required.';
    final emailRegex = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$');
    if (!emailRegex.hasMatch(email)) return 'Please enter a valid email address.';
    return null;
  }

  // Sends a password reset email via Firebase Auth.
  // Only sends if the email is registered in the backend.
  Future<void> _sendResetLink() async {
    if (_isLoading) return;
    final formValid = _formKey.currentState!.validate();
    if (!formValid) return;

    final email = _emailController.text.trim();
    setState(() => _isLoading = true);

    try {
      final registered = await _isEmailRegistered(email);
      if (!mounted) return;

      if (!registered) {
        _showCustomSnackBar('No account found with this email address.');
        return;
      }

      await FirebaseAuth.instance.sendPasswordResetEmail(email: email);

      if (!mounted) return;
      Navigator.push(
        context,
        PageRouteBuilder(
          transitionDuration: const Duration(milliseconds: 550),
          pageBuilder: (_, _, _) => CheckEmailScreen(email: email),
          transitionsBuilder: (_, animation, _, child) {
            return FadeTransition(
              opacity: CurvedAnimation(parent: animation, curve: Curves.easeOut),
              child: SlideTransition(
                position: Tween<Offset>(
                  begin: const Offset(0.02, 0.04),
                  end: Offset.zero,
                ).animate(CurvedAnimation(parent: animation, curve: Curves.easeOutCubic)),
                child: child,
              ),
            );
          },
        ),
      );
    } on FirebaseAuthException catch (e) {
      if (mounted) _showCustomSnackBar(_friendlyAuthMessage(e));
    } catch (_) {
      if (mounted) _showCustomSnackBar('Something went wrong. Please try again.');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  // Checks the backend whether the email is registered. Returns true
  // only when the backend confirms the email exists.
  Future<bool> _isEmailRegistered(String email) async {
    try {
      final uri = Uri.parse(
        'https://vella-capstone-project.onrender.com/api/v1/auth/email-exists?email=${Uri.encodeQueryComponent(email)}',
      );
      final response = await http.get(uri);
      final data = jsonDecode(response.body);
      return data['data']?['exists'] == true;
    } catch (_) {
      return false;
    }
  }

  String _friendlyAuthMessage(FirebaseAuthException e) {
    switch (e.code) {
      case 'invalid-email':
        return 'Please enter a valid email address.';
      case 'user-not-found':
        return 'No account found with this email address.';
      case 'too-many-requests':
        return 'Too many attempts. Please try again later.';
      case 'network-request-failed':
        return 'No internet connection. Please try again.';
      default:
        return e.message ?? 'Something went wrong. Please try again.';
    }
  }

  void _goToLogin() {
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(builder: (_) => const LoginScreen()),
    );
  }

  Widget _heroButton(double height, double fontSize) {
    return Hero(
      tag: 'auth-primary-button',
      child: Material(
        color: Colors.transparent,
        child: AccentGradientButton(
          text: _isLoading ? 'Sending...' : 'Send Reset Link',
          height: height,
          borderRadius: 12,
          onPressed: _sendResetLink,
          textStyle: TextStyle(
            fontSize: fontSize,
            fontWeight: FontWeight.w600,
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
      ),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    _emailFocus.removeListener(_onFocusChanged);
    _emailController.dispose();
    _emailFocus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    const bgColor = AppColors.background;
    const primaryRed = AppColors.brandRedDark;
    const subtitleColor = Color(0xFFC18C8C);

    final mq = MediaQuery.of(context);
    final width = mq.size.width;

    final isCompact = width < 360;
    final isTablet = width >= 600;

    final scale = (width / 390).clamp(0.85, 1.10);
    final maxContentWidth = isTablet ? 420.0 : double.infinity;

    final horizontalPad = isTablet
        ? 32.0
        : (_baseHorizontalPadding * scale).clamp(16.0, 24.0);

    final logoSize = (_baseLogoSize * scale).clamp(110.0, 140.0);
    final logoAreaHeight = (_baseLogoAreaHeight * scale).clamp(130.0, 160.0);
    final buttonHeight = (_baseButtonHeight * scale).clamp(46.0, 50.0);

    final titleFontSize = (width * 0.052).clamp(19.0, 21.0);
    final subFontSize = (width * 0.034).clamp(12.5, 13.5);
    final fieldTextSize = (width * 0.036).clamp(13.0, 14.0);
    final buttonTextSize = (width * 0.038).clamp(14.0, 15.0);

    final clampedTextScale = mq.textScaler.scale(1.0).clamp(0.9, 1.12);

    return Scaffold(
      backgroundColor: bgColor,
      body: SafeArea(
        child: MediaQuery(
          data: mq.copyWith(textScaler: TextScaler.linear(clampedTextScale)),
          child: SingleChildScrollView(
            physics: const BouncingScrollPhysics(),
            padding: EdgeInsets.symmetric(horizontal: horizontalPad),
            child: Center(
                    child: ConstrainedBox(
                      constraints: BoxConstraints(
                        maxWidth: maxContentWidth,
                        minHeight: mq.size.height -
                            mq.padding.top -
                            mq.padding.bottom -
                            60,
                      ),
                      child: Form(
                        key: _formKey,
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            const SizedBox(height: 56),

                            // Logo Entrance — parehong animation ng Login/Registration
                            SizedBox(
                              height: logoAreaHeight,
                              child: Center(
                                child: Hero(
                                  tag: 'auth-logo',
                                  child: Material(
                                    color: Colors.transparent,
                                    child: AnimatedBuilder(
                                      animation: _controller,
                                      builder: (context, child) {
                                        return SlideTransition(
                                          position: _logoSlideUp,
                                          child: ScaleTransition(
                                            scale: _logoScale,
                                            child: Opacity(
                                              opacity: _logoOpacity.value,
                                              child: Transform(
                                                alignment: Alignment.center,
                                                transform: Matrix4.identity()
                                                  ..setEntry(3, 2, 0.001)
                                                  ..rotateY(_logoRotateY.value),
                                                child: child,
                                              ),
                                            ),
                                          ),
                                        );
                                      },
                                      child: SizedBox(
                                        width: logoSize,
                                        height: logoSize,
                                        child: Stack(
                                          alignment: Alignment.center,
                                          children: [
                                            FadeTransition(
                                              opacity: _whiteLogoFade,
                                              child: ColorFiltered(
                                                colorFilter: const ColorFilter.mode(
                                                  Colors.white,
                                                  BlendMode.srcATop,
                                                ),
                                                child: Image.asset(
                                                  'assets/images/vella_logo.png',
                                                  fit: BoxFit.contain,
                                                ),
                                              ),
                                            ),
                                            FadeTransition(
                                              opacity: _redLogoFade,
                                              child: Image.asset(
                                                'assets/images/vella_logo_red.png',
                                                fit: BoxFit.contain,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                            FadeTransition(
                              opacity: _titleFade,
                              child: SlideTransition(
                                position: _titleSlide,
                                child: Text(
                                  'Forgot Password?',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    fontFamily: 'GoogleSans',
                                    color: primaryRed,
                                    fontSize: titleFontSize,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 6),
                            FadeTransition(
                              opacity: _subtitleFade,
                              child: SlideTransition(
                                position: _subtitleSlide,
                                child: Text(
                                  "Enter your email address and we'll send you a link to reset your password.",
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    fontFamily: 'GoogleSans',
                                    color: subtitleColor,
                                    fontSize: subFontSize,
                                    fontWeight: FontWeight.w400,
                                    height: 1.4,
                                  ),
                                ),
                              ),
                            ),
                            SizedBox(height: isCompact ? 20 : 26),
                            FadeTransition(
                              opacity: _fieldFade,
                              child: SlideTransition(
                                position: _fieldSlide,
                                child: _AuthTextField(
                                  label: 'Email Address',
                                  icon: Icons.mail_outline_rounded,
                                  controller: _emailController,
                                  focusNode: _emailFocus,
                                  keyboardType: TextInputType.emailAddress,
                                  textInputAction: TextInputAction.done,
                                  validator: _validateEmail,
                                  fontSize: fieldTextSize,
                                  onSubmitted: (_) => _sendResetLink(),
                                ),
                              ),
                            ),
                            const SizedBox(height: 20),
                            FadeTransition(
                              opacity: _buttonFade,
                              child: SlideTransition(
                                position: _buttonSlide,
                                child: _heroButton(buttonHeight, buttonTextSize),
                              ),
                            ),
                            SizedBox(height: isCompact ? 14 : 18),
                            FadeTransition(
                              opacity: _bottomFade,
                              child: GestureDetector(
                                onTap: _goToLogin,
                                child: Text(
                                  'Back to Login',
                                  style: TextStyle(
                                    fontFamily: 'GoogleSans',
                                    color: primaryRed,
                                    fontSize: subFontSize,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 32),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          );
  }
}
/// Same text field bilang ginamit sa Login/Registration para consistent
/// ang sukat ng font, padding, border colors, atbp.
class _AuthTextField extends StatefulWidget {
  const _AuthTextField({
    required this.label,
    required this.icon,
    required this.controller,
    required this.focusNode,
    this.keyboardType,
    this.textInputAction,
    this.validator,
    this.fontSize = 13.5,
    this.onSubmitted,
  });

  final String label;
  final IconData icon;
  final TextEditingController controller;
  final FocusNode focusNode;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final String? Function(String?)? validator;
  final double fontSize;
  final void Function(String)? onSubmitted;

  @override
  State<_AuthTextField> createState() => _AuthTextFieldState();
}

class _AuthTextFieldState extends State<_AuthTextField> {
  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.focusNode,
      builder: (context, _) {
        final isActive = widget.focusNode.hasFocus;
        const activeColor = AppColors.accent_color;
        const inactiveColor = AppColors.textSubtle;
        final borderColor = isActive ? activeColor : AppColors.divider;
        final iconColor = isActive ? activeColor : inactiveColor;

        return TextFormField(
          controller: widget.controller,
          focusNode: widget.focusNode,
          keyboardType: widget.keyboardType,
          textInputAction: widget.textInputAction,
          validator: widget.validator,
          onFieldSubmitted: widget.onSubmitted,
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: widget.fontSize,
            color: AppColors.textBody,
          ),
          decoration: InputDecoration(
            isDense: true,
            labelText: widget.label,
            labelStyle: TextStyle(
              fontFamily: 'GoogleSans',
              color: isActive ? activeColor : AppColors.textSubtle,
              fontSize: widget.fontSize,
              fontWeight: FontWeight.w500,
            ),
            prefixIcon: Icon(widget.icon, color: iconColor, size: 18),
            filled: true,
            fillColor: AppColors.softInputFill,
            contentPadding:
                const EdgeInsets.symmetric(vertical: 12, horizontal: 12),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: AppColors.divider),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: BorderSide(color: borderColor, width: 1.2),
            ),
            focusedBorder: const OutlineInputBorder(
              borderRadius: BorderRadius.all(Radius.circular(12)),
              borderSide: BorderSide(color: activeColor, width: 1.5),
            ),
            errorBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: AppColors.error, width: 1.2),
            ),
            focusedErrorBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: AppColors.error, width: 1.6),
            ),
            errorMaxLines: 2,
            errorStyle: const TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 11.5,
            ),
          ),
        );
      },
    );
  }
}