import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';
import '../shared/widgets/widgets.dart';
import '../../screens/login_screen.dart';

/// Adjust the relative import paths above kung iba ang actual location
/// ng theme.dart / widgets.dart / login_screen.dart sa project mo.

class CheckEmailScreen extends StatefulWidget {
  const CheckEmailScreen({super.key, required this.email});

  final String email;

  @override
  State<CheckEmailScreen> createState() => _CheckEmailScreenState();
}

class _CheckEmailScreenState extends State<CheckEmailScreen>
    with TickerProviderStateMixin {
  static const double _baseHorizontalPadding = 24;
  static const double _baseButtonHeight = 48;
  static const double _checkCircleSize = 96;

  bool _isResending = false;
  int _resendCooldown = 0;

  // Entrance controller (once lang tatakbo)
  late final AnimationController _entranceController;
  late final Animation<double> _iconFade;
  late final Animation<double> _iconScale;
  late final Animation<double> _titleFade;
  late final Animation<Offset> _titleSlide;
  late final Animation<double> _subtitleFade;
  late final Animation<Offset> _subtitleSlide;
  late final Animation<double> _buttonFade;
  late final Animation<Offset> _buttonSlide;
  late final Animation<double> _bottomFade;

  // Loop controller — para sa "blinking" green glow shadow ng check icon
  late final AnimationController _pulseController;
  late final Animation<double> _pulseScale;
  late final Animation<double> _pulseOpacity;

  @override
  void initState() {
    super.initState();

    _entranceController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    );

    _iconFade = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(
        parent: _entranceController,
        curve: const Interval(0.00, 0.45, curve: Curves.easeOut),
      ),
    );
    _iconScale = Tween<double>(begin: 0.6, end: 1.0).animate(
      CurvedAnimation(
        parent: _entranceController,
        curve: const Interval(0.00, 0.55, curve: Curves.easeOutBack),
      ),
    );

    _titleFade = _fade(0.30, 0.55);
    _titleSlide = _up(0.30, 0.58);

    _subtitleFade = _fade(0.40, 0.65);
    _subtitleSlide = _up(0.40, 0.68);

    _buttonFade = _fade(0.55, 0.80);
    _buttonSlide = _up(0.55, 0.82);

    _bottomFade = _fade(0.70, 1.0);

    _entranceController.forward();

    // Tuloy-tuloy na "blink"/pulse ng green glow habang naka-display ang screen
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat(reverse: true);

    _pulseScale = Tween<double>(begin: 0.92, end: 1.18).animate(
      CurvedAnimation(parent: _pulseController, curve: Curves.easeInOut),
    );
    _pulseOpacity = Tween<double>(begin: 0.55, end: 0.05).animate(
      CurvedAnimation(parent: _pulseController, curve: Curves.easeInOut),
    );
  }

  Animation<double> _fade(double begin, double end) {
    return Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(
        parent: _entranceController,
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
        parent: _entranceController,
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

  // Resends the password reset email via Firebase Auth.
  Future<void> _resendEmail() async {
    if (_isResending || _resendCooldown > 0) return;
    setState(() => _isResending = true);
    try {
      await FirebaseAuth.instance.sendPasswordResetEmail(email: widget.email);

      if (!mounted) return;
      _showCustomSnackBar('Reset link sent again. Please check your inbox.');
      _startCooldown();
    } on FirebaseAuthException catch (e) {
      if (mounted) _showCustomSnackBar(_friendlyAuthMessage(e));
    } catch (_) {
      if (mounted) _showCustomSnackBar('Something went wrong. Please try again.');
    } finally {
      if (mounted) setState(() => _isResending = false);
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

  void _startCooldown() {
    setState(() => _resendCooldown = 30);
    Future.doWhile(() async {
      await Future.delayed(const Duration(seconds: 1));
      if (!mounted) return false;
      setState(() => _resendCooldown -= 1);
      return _resendCooldown > 0;
    });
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
          text: 'Back to Login',
          height: height,
          borderRadius: 12,
          onPressed: _goToLogin,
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
    _entranceController.dispose();
    _pulseController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    const bgColor = AppColors.background;
    const primaryRed = AppColors.brandRedDark;
    const subtitleColor = Color(0xFFC18C8C);
    const successGreen = Color(0xFF43A047);

    final mq = MediaQuery.of(context);
    final width = mq.size.width;

    final isCompact = width < 360;
    final isTablet = width >= 600;

    final scale = (width / 390).clamp(0.85, 1.10);
    final maxContentWidth = isTablet ? 420.0 : double.infinity;

    final horizontalPad = isTablet
        ? 32.0
        : (_baseHorizontalPadding * scale).clamp(16.0, 24.0);

    final buttonHeight = (_baseButtonHeight * scale).clamp(46.0, 50.0);
    final checkSize = (_checkCircleSize * scale).clamp(80.0, 108.0);

    final titleFontSize = (width * 0.052).clamp(19.0, 21.0);
    final subFontSize = (width * 0.034).clamp(12.5, 13.5);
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
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const SizedBox(height: 56),

                          // Green check circle na may paulit-ulit na "blinking" glow shadow
                          SizedBox(
                            width: checkSize * 1.9,
                            height: checkSize * 1.9,
                            child: FadeTransition(
                              opacity: _iconFade,
                              child: ScaleTransition(
                                scale: _iconScale,
                                child: AnimatedBuilder(
                                  animation: _pulseController,
                                  builder: (context, child) {
                                    return Stack(
                                      alignment: Alignment.center,
                                      children: [
                                        // Outer pulsing glow ring
                                        Transform.scale(
                                          scale: _pulseScale.value,
                                          child: Container(
                                            width: checkSize * 1.7,
                                            height: checkSize * 1.7,
                                            decoration: BoxDecoration(
                                              shape: BoxShape.circle,
                                              color: successGreen.withValues(
                                                alpha: _pulseOpacity.value * 0.35,
                                              ),
                                              boxShadow: [
                                                BoxShadow(
                                                  color: successGreen.withValues(
                                                    alpha: _pulseOpacity.value,
                                                  ),
                                                  blurRadius: 40,
                                                  spreadRadius: 6,
                                                ),
                                              ],
                                            ),
                                          ),
                                        ),
                                        child!,
                                      ],
                                    );
                                  },
                                  child: Container(
                                    width: checkSize,
                                    height: checkSize,
                                    decoration: const BoxDecoration(
                                      shape: BoxShape.circle,
                                      color: successGreen,
                                    ),
                                    child: Icon(
                                      Icons.check_rounded,
                                      color: Colors.white,
                                      size: checkSize * 0.5,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                          SizedBox(height: isCompact ? 20 : 26),
                          FadeTransition(
                            opacity: _titleFade,
                            child: SlideTransition(
                              position: _titleSlide,
                              child: Text(
                                'Check Your Email',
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
                                "We've sent a password reset link to ${widget.email}. Please check your inbox to continue.",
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
                          SizedBox(height: isCompact ? 24 : 30),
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
                              onTap: _resendEmail,
                              child: Text(
                                _resendCooldown > 0
                                    ? 'Resend Email (${_resendCooldown}s)'
                                    : (_isResending ? 'Resending...' : 'Resend Email'),
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  color: const Color(0xFF98A2B3),
                                  fontSize: subFontSize,
                                  fontWeight: FontWeight.w500,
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
    );
  }
}