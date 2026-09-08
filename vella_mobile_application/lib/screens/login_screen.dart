import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:google_sign_in/google_sign_in.dart';
import '../core/theme/theme.dart';
import '../services/auth_service.dart';
import '../services/google_auth_service.dart';
import '../services/registration_service.dart';
import '../services/user_session.dart';
import '../widgets/shared/widgets/widgets.dart';
import 'registration_screen.dart';
import '../screens/dashboard_screen.dart';
import '../widgets/forgot_password/forgot_password_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen>
    with TickerProviderStateMixin {
  static const double _baseHorizontalPadding = 24;
  static const double _baseLogoSize = 135;
  static const double _baseLogoAreaHeight = 155;
  static const double _baseFieldGap = 12;
  static const double _baseButtonHeight = 48;

  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();

  final _emailFocus = FocusNode();
  final _passwordFocus = FocusNode();

  late final AnimationController _controller;

  // Intro Entrance Animations
  late final Animation<double> _whiteLogoFade;
  late final Animation<double> _redLogoFade;
  late final Animation<double> _logoOpacity;
  late final Animation<Offset> _logoSlideUp;
  late final Animation<double> _logoScale;

  late final Animation<double> _titleFade;
  late final Animation<Offset> _titleSlide;
  late final Animation<double> _subtitleFade;
  late final Animation<Offset> _subtitleSlide;

  late final Animation<double> _field1Fade;
  late final Animation<Offset> _field1Slide;
  late final Animation<double> _field2Fade;
  late final Animation<Offset> _field2Slide;

  late final Animation<double> _forgotFade;
  late final Animation<double> _buttonFade;
  late final Animation<Offset> _buttonSlide;
  late final Animation<double> _dividerFade;
  late final Animation<double> _googleFade;
  late final Animation<Offset> _googleSlide;
  late final Animation<double> _bottomFade;

  @override
  void initState() {
    super.initState();

    // Controller para sa buong Entrance Animation (Mabagal at Smooth)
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

    // 1. Logo Opacity: Magsisimula sa 50% (0.5), lalabas/babalik sa 100% (1.0) habang nagso-soft open
    _logoOpacity = Tween<double>(begin: 0.5, end: 1.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.00, 0.45, curve: Curves.easeInOut),
      ),
    );

    // 2. 20% Rotation Angle (0.4 * math.pi -> 0.0)

    // 3. Slide Up: Mula sa ibaba (malapit sa Welcome / text area) papasok sa orihinal na pwesto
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

    _field1Fade = _fade(0.44, 0.62);
    _field1Slide = _up(0.44, 0.64);

    _field2Fade = _fade(0.52, 0.70);
    _field2Slide = _up(0.52, 0.72);

    _forgotFade = _fade(0.60, 0.76);
    _buttonFade = _fade(0.66, 0.82);
    _buttonSlide = _up(0.66, 0.84);

    _dividerFade = _fade(0.74, 0.88);
    _googleFade = _fade(0.80, 0.94);
    _googleSlide = _up(0.80, 0.96);
    _bottomFade = _fade(0.86, 1.0);

    _controller.forward();

    _emailFocus.addListener(_onFocusChanged);
    _passwordFocus.addListener(_onFocusChanged);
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
    if (!emailRegex.hasMatch(email)) {
      return 'Please enter a valid email address.';
    }
    return null;
  }

  String? _validatePassword(String? value) {
    final password = value ?? '';
    if (password.isEmpty) return 'Password is required.';
    return null;
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    try {
      await FirebaseAuth.instance.signInWithEmailAndPassword(
        email: _emailController.text.trim(),
        password: _passwordController.text,
      );

      // I-load ang totoong profile + donor status mula sa API at ilagay
      // sa UserSession bago pumunta sa dashboard.
      await AuthService.restoreSession();

      if (!mounted) return;

      // Tanggihan ang mga web-only accounts sa mobile app.
      final role = UserSession().currentUser?.role ?? 'mobile_user';
      if (role == 'system_user' || role == 'system_admin') {
        await AuthService.signOut();
        _showCustomSnackBar(
          'This account is for the VELLA web portal. '
          'Please use the web application instead.',
        );
        return;
      }

      Navigator.pushReplacement(
        context,
        MaterialPageRoute(
          builder: (_) => const DashboardScreen(),
        ),
      );

      // Navigate to dashboard here
    } on FirebaseAuthException catch (e) {
      String message = e.message ?? 'Login failed.';
      switch (e.code) {
        case 'invalid-credential':
        case 'wrong-password':
        case 'invalid-email':
          message = 'Incorrect email or password. Please try again.';
          break;
        case 'user-not-found':
          message = 'Incorrect email or password. Please try again.';
          break;
        case 'too-many-requests':
          message = 'Too many login attempts. Please try again later.';
          break;
        case 'network-request-failed':
          message = 'No internet connection. Please check and try again.';
          break;
        default:
          break;
      }
      _showCustomSnackBar(message);
    } catch (e) {
      final raw = e.toString().replaceFirst('Exception: ', '');
      if (raw.toLowerCase().contains('auth credential') ||
          raw.toLowerCase().contains('malformed or expired') ||
          raw.toLowerCase().contains('wrong password') ||
          raw.toLowerCase().contains('invalid login') ||
          raw.toLowerCase().contains('invalid password') ||
          raw.toLowerCase().contains('no user found')) {
        _showCustomSnackBar('Incorrect email or password. Please try again.');
      } else {
        _showCustomSnackBar(raw);
      }
    }
  }

  void _goToSignUp() {
    Navigator.pushReplacement(
      context,
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 10),
        pageBuilder: (context, animation, secondaryAnimation) =>
            const RegistrationScreen(),
        transitionsBuilder: (context, animation, secondaryAnimation, child) {
          return FadeTransition(opacity: animation, child: child);
        },
      ),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    _emailFocus.dispose();
    _passwordFocus.dispose();
    super.dispose();
  }

  Future<void> _handleGoogleLogin() async {
    try {
      GoogleAuthResult result;
      try {
        final maybe = await GoogleAuthService.signIn();
        if (maybe == null) return; // Kinansela ng user.
        result = maybe;
      } on GoogleSignInException catch (e) {
        _showCustomSnackBar(
          'Unable to sign in with Google. ${e.description}',
        );
        return;
      } on Exception {
        _showCustomSnackBar(
          'Unable to sign in with Google. Please try again.',
        );
        return;
      }

      try {
        // Direktang Google sign-in — kapag may umiiral nang Google-linked
        // account ito ay gagana; kung may mas lumang email+password account
        // ito ay ma-flag bilang account-exists-with-different-credential.
        await FirebaseAuth.instance.signInWithCredential(result.credential);
      } on FirebaseAuthException catch (e) {
        if (e.code == 'account-exists-with-different-credential') {
          // Email+password account na — seamless na i-link ang Google dito
          // (backend ang nagpapatunay ng Google token bago mag-mint ng token).
          final linkResult = await RegistrationService.linkGoogleLogin(
            googleIdToken: result.rawIdToken,
            email: result.email,
          );
          final customToken = linkResult['customToken'] as String?;
          if (customToken == null || customToken.isEmpty) {
            throw Exception('Unable to link your account to Google.');
          }
          await GoogleAuthService.adoptAndLink(
            customToken: customToken,
            googleCredential: result.credential,
          );
        } else {
          rethrow;
        }
      }

      // I-load ang totoong profile + donor status mula sa API at ilagay
      // sa UserSession bago pumunta sa dashboard.
      bool registered = true;
      try {
        await AuthService.restoreSession();
      } catch (_) {
        // Walang kumpletong profile — manggagaling pa lang sa wala ang Google
        // email na ito (hindi pa nakakapag-sign up). I-unwind ang session.
        registered = false;
        final User? stray = FirebaseAuth.instance.currentUser;
        if (stray != null) {
          await FirebaseAuth.instance.signOut();
        }
      }

      if (!registered) {
        await GoogleAuthService.signOutGoogle();
        if (!mounted) return;
        _showCustomSnackBar(
          'No VELLA account is linked to this Google email. '
          'Please sign up first.',
        );
        return;
      }

      if (!mounted) return;

      // Tanggihan ang mga web-only accounts sa mobile app.
      final role = UserSession().currentUser?.role ?? 'mobile_user';
      if (role == 'system_user' || role == 'system_admin') {
        await AuthService.signOut();
        _showCustomSnackBar(
          'This account is for the VELLA web portal. '
          'Please use the web application instead.',
        );
        return;
      }

      Navigator.pushReplacement(
        context,
        MaterialPageRoute(
          builder: (_) => const DashboardScreen(),
        ),
      );
    } on FirebaseAuthException catch (e) {
      String message = e.message ?? 'Login failed.';
      switch (e.code) {
        case 'account-exists-with-different-credential':
          message = 'An account already exists with this email. '
              'Please log in with your email and password first.';
          break;
        case 'network-request-failed':
          message = 'No internet connection. Please check and try again.';
          break;
        default:
          break;
      }
      _showCustomSnackBar(message);
    } catch (e) {
      _showCustomSnackBar(
        e.toString().replaceFirst('Exception: ', ''),
      );
    }
  }

  Widget _googleButton(double height, double fontSize) {
    return SizedBox(
      width: double.infinity,
      height: height,
      child: OutlinedButton(
        style: OutlinedButton.styleFrom(
          backgroundColor: AppColors.softInputFill,
          side: const BorderSide(color: AppColors.divider),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
        onPressed: _handleGoogleLogin,
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Image.asset(
              'assets/images/Google__G__logo.png',
              width: 18,
              height: 18,
            ),
            const SizedBox(width: 10),
            Flexible(
              child: Text(
                'Sign in with Google',
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  color: AppColors.textBody,
                  fontSize: fontSize,
                  fontWeight: FontWeight.w500,
                  fontFamily: 'GoogleSans',
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _heroButton(double height, double fontSize) {
    return Hero(
      tag: 'auth-primary-button',
      child: Material(
        color: Colors.transparent,
        child: AccentGradientButton(
          text: 'Log In',
          height: height,
          borderRadius: 12,
          onPressed: _submit,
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

    final fieldGap = (_baseFieldGap * scale).clamp(10.0, 14.0);
    final buttonHeight = (_baseButtonHeight * scale).clamp(46.0, 50.0);

    final titleFontSize = (width * 0.052).clamp(19.0, 21.0);
    final subFontSize = (width * 0.034).clamp(12.5, 13.5);
    final forgotFontSize = (width * 0.031).clamp(11.5, 12.5); // Mas maliit na font size para sa Forgot Password
    final fieldTextSize = (width * 0.036).clamp(13.0, 14.0);
    final buttonTextSize = (width * 0.038).clamp(14.0, 15.0);

    final clampedTextScale = mq.textScaler.scale(1.0).clamp(0.9, 1.12);

    return Scaffold(
      backgroundColor: bgColor,
      body: SafeArea(
        child: MediaQuery(
          data: mq.copyWith(textScaler: TextScaler.linear(clampedTextScale)),
          child: Stack(
            children: [
              // Scrollable Body Content
              Positioned.fill(
                child: SingleChildScrollView(
                  physics: const BouncingScrollPhysics(),
                  padding: EdgeInsets.symmetric(horizontal: horizontalPad),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: BoxConstraints(
                        maxWidth: maxContentWidth,
                        minHeight: mq.size.height - mq.padding.top - mq.padding.bottom - 60,
                      ),
                      child: Form(
                        key: _formKey,
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            const SizedBox(height: 64),

                            // Logo Entrance with 50% opacity, 20% Rotation (0.4 * pi), at Slide-up from bottom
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
                                              child: child,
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
                                  'Welcome!',
                                  style: TextStyle(
                                    fontFamily: 'GoogleSans',
                                    color: primaryRed,
                                    fontSize: titleFontSize,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 4),
                            FadeTransition(
                              opacity: _subtitleFade,
                              child: SlideTransition(
                                position: _subtitleSlide,
                                child: Text(
                                  'Login to your account',
                                  style: TextStyle(
                                    fontFamily: 'GoogleSans',
                                    color: subtitleColor,
                                    fontSize: subFontSize,
                                    fontWeight: FontWeight.w400,
                                  ),
                                ),
                              ),
                            ),
                            SizedBox(height: isCompact ? 16 : 22),
                            FadeTransition(
                              opacity: _field1Fade,
                              child: SlideTransition(
                                position: _field1Slide,
                                child: _AuthTextField(
                                  label: 'Email Address',
                                  icon: Icons.mail_outline_rounded,
                                  controller: _emailController,
                                  focusNode: _emailFocus,
                                  keyboardType: TextInputType.emailAddress,
                                  textInputAction: TextInputAction.next,
                                  validator: _validateEmail,
                                  fontSize: fieldTextSize,
                                ),
                              ),
                            ),
                            SizedBox(height: fieldGap),
                            FadeTransition(
                              opacity: _field2Fade,
                              child: SlideTransition(
                                position: _field2Slide,
                                child: _AuthTextField(
                                  label: 'Password',
                                  icon: Icons.lock_outline_rounded,
                                  controller: _passwordController,
                                  focusNode: _passwordFocus,
                                  obscureText: true,
                                  textInputAction: TextInputAction.done,
                                  validator: _validatePassword,
                                  fontSize: fieldTextSize,
                                ),
                              ),
                            ),
                            
                            // Forgot Password Section - Mas Maliit na Font Size
                            Padding(
                              padding: const EdgeInsets.only(top: 8, bottom: 16),
                              child: FadeTransition(
                                opacity: _forgotFade,
                                child: Align(
                                  alignment: Alignment.centerRight,
                                  child: TextButton(
                                    style: TextButton.styleFrom(
                                      padding: EdgeInsets.zero,
                                      minimumSize: Size.zero,
                                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                    ),
                                    onPressed: () {
                                      Navigator.push(
                                        context,
                                        MaterialPageRoute(
                                          builder: (_) =>
                                              const ForgotPasswordScreen(),
                                        ),
                                      );
                                    },
                                    child: Text(
                                      'Forgot Password?',
                                      style: TextStyle(
                                        fontFamily: 'GoogleSans',
                                        color: primaryRed,
                                        fontSize: forgotFontSize, // Maliit na font size
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),

                            FadeTransition(
                              opacity: _buttonFade,
                              child: SlideTransition(
                                position: _buttonSlide,
                                child: _heroButton(buttonHeight, buttonTextSize),
                              ),
                            ),
                            SizedBox(height: isCompact ? 14 : 18),
                            FadeTransition(
                              opacity: _dividerFade,
                              child: Row(
                                children: [
                                  const Expanded(
                                    child: Divider(color: Color(0xFFD9DDE3)),
                                  ),
                                  Padding(
                                    padding: const EdgeInsets.symmetric(horizontal: 12),
                                    child: Text(
                                      'or',
                                      style: TextStyle(
                                        fontFamily: 'GoogleSans',
                                        color: const Color(0xFF7B7B7B),
                                        fontSize: subFontSize,
                                      ),
                                    ),
                                  ),
                                  const Expanded(
                                    child: Divider(color: Color(0xFFD9DDE3)),
                                  ),
                                ],
                              ),
                            ),
                            SizedBox(height: isCompact ? 12 : 14),
                            FadeTransition(
                              opacity: _googleFade,
                              child: SlideTransition(
                                position: _googleSlide,
                                child: _googleButton(buttonHeight, buttonTextSize),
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

              // Floating Blurred Glass Header (Back Button Area)

            ],
          ),
        ),
      ),

      // Fixed Bottom Sign up link
      bottomNavigationBar: SafeArea(
        child: Container(
          color: bgColor,
          padding: const EdgeInsets.only(bottom: 16, top: 8),
          child: FadeTransition(
            opacity: _bottomFade,
            child: RichText(
              textAlign: TextAlign.center,
              text: TextSpan(
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  color: const Color(0xFF5F5F5F),
                  fontSize: subFontSize,
                ),
                children: [
                  const TextSpan(text: "Don’t have an account? "),
                  WidgetSpan(
                    alignment: PlaceholderAlignment.middle,
                    child: GestureDetector(
                      onTap: _goToSignUp,
                      child: Text(
                        'Sign up',
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          color: primaryRed,
                          fontSize: subFontSize,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _AuthTextField extends StatefulWidget {
  const _AuthTextField({
    required this.label,
    required this.icon,
    required this.controller,
    required this.focusNode,
    this.obscureText = false,
    this.keyboardType,
    this.textInputAction,
    this.validator,
    this.fontSize = 13.5,
  });

  final String label;
  final IconData icon;
  final TextEditingController controller;
  final FocusNode focusNode;
  final bool obscureText;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final String? Function(String?)? validator;
  final double fontSize;

  @override
  State<_AuthTextField> createState() => _AuthTextFieldState();
}

class _AuthTextFieldState extends State<_AuthTextField> {
  late bool _obscure = widget.obscureText;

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
          obscureText: widget.obscureText ? _obscure : false,
          keyboardType: widget.keyboardType,
          textInputAction: widget.textInputAction,
          validator: widget.validator,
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
            suffixIcon: widget.obscureText
                ? IconButton(
                    icon: Icon(
                      _obscure
                          ? Icons.visibility_off_outlined
                          : Icons.visibility_outlined,
                      color: iconColor,
                      size: 18,
                    ),
                    onPressed: () => setState(() => _obscure = !_obscure),
                  )
                : null,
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