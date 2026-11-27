import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:google_sign_in/google_sign_in.dart';
import '../core/theme/theme.dart';
import '../core/utils/app_snackbar.dart';
import '../services/google_auth_service.dart';
import '../services/registration_service.dart';
import '../widgets/shared/widgets/widgets.dart';
import '../widgets/terms_and_conditions/terms_and_conditions_screen.dart';
import 'login_screen.dart';
import 'onboarding_screen.dart';
import 'profile_setup_screen.dart';

class RegistrationScreen extends StatefulWidget {
  const RegistrationScreen({super.key});

  @override
  State<RegistrationScreen> createState() => _RegistrationScreenState();
}

class _RegistrationScreenState extends State<RegistrationScreen>
    with TickerProviderStateMixin {
  // --- MGA BASE VALUES NA PWEDE MONG I-ADJUST ---
  static const double _baseHorizontalPadding = 24;
  static const double _baseLogoSize = 135;     // Laki ng Logo
  static const double _baseLogoAreaHeight = 155; // Height ng Logo container
  static const double _baseFieldGap = 12;
  static const double _baseButtonHeight = 48;

  final _formKey = GlobalKey<FormState>();

  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();

  final _emailFocus = FocusNode();
  final _passwordFocus = FocusNode();
  final _confirmFocus = FocusNode();
  final _referralController = TextEditingController();
  final _referralFocus = FocusNode();

  /// Naaalala kung na-accept na ang EULA/Terms SA LOOB ng kasalukuyang app
  /// session (runtime lang, hindi naka-save sa device). Kapag true na, ang
  /// checkbox ay pwedeng i-toggle nang deretso nang hindi na binubuksan
  /// muli ang Terms & Conditions page.
  static bool sessionEulaAccepted = false;

  bool _acceptedTerms = false;

  bool _hasMinLength = false;
  bool _hasUpper = false;
  bool _hasLower = false;
  bool _hasNumber = false;
  bool _hasSpecial = false;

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
  late final Animation<double> _field3Fade;
  late final Animation<Offset> _field3Slide;

  late final Animation<double> _termsFade;
  late final Animation<double> _buttonFade;
  late final Animation<Offset> _buttonSlide;
  late final Animation<double> _dividerFade;
  late final Animation<double> _googleFade;
  late final Animation<Offset> _googleSlide;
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

    // 1. Logo Opacity: Magsisimula sa 50% (0.5), lalabas/babalik sa 100% (1.0)
    _logoOpacity = Tween<double>(begin: 0.5, end: 1.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.00, 0.45, curve: Curves.easeInOut),
      ),
    );

    // 2. 20% Rotation Angle (0.4 * math.pi -> 0.0)

    // 3. Slide Up: Mula sa ibaba (malapit sa Register title text area)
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

    _field1Fade = _fade(0.44, 0.60);
    _field1Slide = _up(0.44, 0.62);

    _field2Fade = _fade(0.50, 0.66);
    _field2Slide = _up(0.50, 0.68);

    _field3Fade = _fade(0.56, 0.72);
    _field3Slide = _up(0.56, 0.74);

    _termsFade = _fade(0.62, 0.78);

    _buttonFade = _fade(0.66, 0.82);
    _buttonSlide = _up(0.66, 0.84);

    _dividerFade = _fade(0.74, 0.88);
    _googleFade = _fade(0.80, 0.94);
    _googleSlide = _up(0.80, 0.96);
    _bottomFade = _fade(0.86, 1.0);

    _controller.forward();

    _passwordController.addListener(_onPasswordChanged);
    _confirmPasswordController.addListener(_onConfirmPasswordChanged);

    _passwordFocus.addListener(_onFocusChanged);
    _confirmFocus.addListener(_onFocusChanged);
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

  void _onPasswordChanged() {
    final password = _passwordController.text;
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

  void _onConfirmPasswordChanged() {
    if (mounted) setState(() {});
  }

  int get _passwordStrengthScore {
    var score = 0;
    if (_hasMinLength) score++;
    if (_hasUpper) score++;
    if (_hasLower) score++;
    if (_hasNumber) score++;
    if (_hasSpecial) score++;
    return score;
  }

  int get _strengthLevel {
    if (_passwordController.text.isEmpty) return 0;
    if (_passwordStrengthScore <= 2) return 1;
    if (_passwordStrengthScore <= 4) return 2;
    return 3;
  }

  String get _strengthLabel {
    switch (_strengthLevel) {
      case 1:
        return 'Weak';
      case 2:
        return 'Fair';
      case 3:
        return 'Strong';
      default:
        return '';
    }
  }

  Color get _strengthColor {
    switch (_strengthLevel) {
      case 1:
        return const Color(0xFFE53935);
      case 2:
        return const Color(0xFFFB8C00);
      case 3:
        return const Color(0xFF43A047);
      default:
        return const Color(0xFFE4E7EC);
    }
  }

  void _showCustomSnackBar(String text) {
    showAppSnackBar(context, message: text);
  }

  String? _validateEmail(String? value) {
    final email = value?.trim() ?? '';
    if (email.isEmpty) return 'Email address is required.';
    final emailRegex = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$');
    if (!emailRegex.hasMatch(email)) return 'Please enter a valid email address.';
    return null;
  }

  String? _validateReferralCode(String? value) {
    final code = value?.trim() ?? '';
    if (code.isEmpty) return null;
    if (!RegistrationService.isReferralCodeFormat(code)) {
      return 'Enter a code like VL-1A2B3C, or leave it blank.';
    }
    return null;
  }

  String? _validatePassword(String? value) {
    final password = value ?? '';
    if (password.isEmpty) return 'Password is required.';
    if (password.length < 8) return 'Password must be at least 8 characters long.';

    final hasUpper = RegExp(r'[A-Z]').hasMatch(password);
    final hasLower = RegExp(r'[a-z]').hasMatch(password);
    final hasNumber = RegExp(r'[0-9]').hasMatch(password);
    final hasSpecial = RegExp(r'[!@#$%^&*(),.?":{}|<>_\-+=/\\[\];`~]').hasMatch(password);

    final List<String> missing = [];
    if (!hasUpper) missing.add('an uppercase letter');
    if (!hasLower) missing.add('a lowercase letter');
    if (!hasNumber) missing.add('a number');
    if (!hasSpecial) missing.add('a special character');

    if (missing.isNotEmpty) {
      return 'Password is missing: ${missing.join(', ')}.';
    }

    return null;
  }

  String? _validateConfirmPassword(String? value) {
    final confirm = value ?? '';
    if (confirm.isEmpty) return 'Please confirm your password.';
    if (confirm != _passwordController.text) return 'Passwords do not match.';
    return null;
  }

  Future<void> _submit() async {
    final formValid = _formKey.currentState!.validate();

    if (!_acceptedTerms) {
      _showCustomSnackBar('Please accept the terms and conditions.');
      return;
    }

    if (!formValid) {
      return;
    }

    // One email per account — i-check muna kung ginagamit na ito bago
    // ituloy, para maagang ma-block ang duplicate sa Firebase.
    final email = _emailController.text.trim();
    try {
      final exists = await RegistrationService.checkEmailExists(email);
      if (exists) {
        if (!mounted) return;
        _showCustomSnackBar(
          'This email is already registered. Please log in instead.',
        );
        return;
      }
    } catch (_) {
      // Kung hindi ma-access ang email check, hayaan na lang ituloy — mahuhuli
      // ang duplicate sa Firebase kapag gawin na ang account.
    }

    final referralCode = _referralController.text.trim().toUpperCase();
    RegistrationService.pendingReferralCode = null;
    if (referralCode.isNotEmpty) {
      try {
        if (!await RegistrationService.checkReferralCode(referralCode)) {
          if (!mounted) return;
          _showCustomSnackBar(
            'That referral code was not found. Check it or leave it blank.',
          );
          return;
        }
        RegistrationService.pendingReferralCode = referralCode;
      } catch (_) {
        if (!mounted) return;
        _showCustomSnackBar(
          'Could not check the referral code. Please try again.',
        );
        return;
      }
    }

    if (!mounted) return;

    Navigator.push(
      context,
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 650),
        pageBuilder: (_, _, _) => ProfileSetupScreen(
          email: _emailController.text.trim(),
          password: _passwordController.text,
        ),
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
  }

  Future<void> _handleGoogleSignUp() async {
    try {
      if (!_acceptedTerms) {
        _showCustomSnackBar('Please accept the terms and conditions.');
        return;
      }

      GoogleAuthResult? result;
      try {
        result = await GoogleAuthService.signIn();
      } on GoogleSignInException catch (e) {
        _showCustomSnackBar(
          'Unable to sign up with Google. ${e.description}',
        );
        return;
      } on Exception {
        _showCustomSnackBar(
          'Unable to sign up with Google. Please try again.',
        );
        return;
      }

      if (result == null) return; // Kinansela ng user.

      final GoogleAuthResult google = result;

      // One email per account — i-check muna kung ginagamit na ang Google
      // email bago ituloy ang registration.
      try {
        final exists = await RegistrationService.checkEmailExists(google.email);
        if (exists) {
          await GoogleAuthService.signOutGoogle();
          if (!mounted) return;
          _showCustomSnackBar(
            'This email is already registered. Please log in instead.',
          );
          return;
        }
      } on Exception {
        // Kung hindi ma-access ang email check, hayaan na lang ituloy — mahuhuli
        // ang duplicate sa Firebase kapag gawin na ang account.
      }

      // Gumawa ng pansamantalang Google session (googleUid) para:
      //   - makalampas ang kasalukuyang profile/donor submission ng auth;
      //   - magamit ang Firebase ID token ng googleUid para sa adoption
      //     kung may tumugmang MANUAL record.
      await FirebaseAuth.instance.signInWithCredential(google.credential);

      if (!mounted) return;

      Navigator.push(
        context,
        PageRouteBuilder(
          transitionDuration: const Duration(milliseconds: 650),
          pageBuilder: (_, _, _) =>
              ProfileSetupScreen(
                email: google.email,
                googleCredential: google.credential,
              ),
          transitionsBuilder: (_, animation, _, child) {
            return FadeTransition(
              opacity: CurvedAnimation(
                parent: animation,
                curve: Curves.easeOut,
              ),
              child: SlideTransition(
                position: Tween<Offset>(
                  begin: const Offset(0.02, 0.04),
                  end: Offset.zero,
                ).animate(
                  CurvedAnimation(
                    parent: animation,
                    curve: Curves.easeOutCubic,
                  ),
                ),
                child: child,
              ),
            );
          },
        ),
      );
    } catch (e) {
      if (!mounted) return;
      _showCustomSnackBar(
        e.toString().replaceFirst('Exception: ', ''),
      );
    }
  }

  void _goToLogin() {
    Navigator.pushReplacement(
      context,
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 10),
        pageBuilder: (context, animation, secondaryAnimation) =>
            const LoginScreen(),
        transitionsBuilder: (context, animation, secondaryAnimation, child) {
          return FadeTransition(
            opacity: animation,
            child: child,
          );
        },
      ),
    );
  }

  void _goBack() {
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(builder: (_) => const OnboardingScreen()),
    );
  }

  /// Binuksan ang buong-screen na Terms and Conditions. Kapag in-accept ng
  /// user, iti-tick ang checkbox (`_acceptedTerms = true`) at itatanda sa
  /// session (`sessionEulaAccepted = true`) para hindi na kailangang basahin
  /// muli ng user ang page sa susunod na i-check nila ang checkbox. Kapag
  /// na-decline (o na-back out), babalik lang sa form nang hindi tinatandaan
  /// ang consent.
  void _openTermsAndConditions() {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => TermsAndConditionsScreen(
          onAccept: () {
            _RegistrationScreenState.sessionEulaAccepted = true;
            if (mounted) setState(() => _acceptedTerms = true);
            Navigator.of(context).pop(true);
          },
          onDecline: () {
            Navigator.of(context).pop(false);
          },
        ),
      ),
    );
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
        onPressed: _handleGoogleSignUp,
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
                'Sign up with Google',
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
          text: 'Register',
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

  Widget _requirementRow(String label, bool met, double fontSize) {
    const activeColor = Color(0xFF43A047);
    const inactiveBorder = Color(0xFFD0D5DD);
    const inactiveText = Color(0xFF98A2B3);

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        children: [
          AnimatedSwitcher(
            duration: const Duration(milliseconds: 250),
            transitionBuilder: (child, animation) => ScaleTransition(
              scale: animation,
              child: FadeTransition(opacity: animation, child: child),
            ),
            child: Container(
              key: ValueKey<bool>(met),
              width: 15,
              height: 15,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: met ? activeColor : Colors.transparent,
                border: Border.all(
                  color: met ? activeColor : inactiveBorder,
                  width: 1.4,
                ),
              ),
              child: met
                  ? const Icon(Icons.check, size: 10, color: Colors.white)
                  : null,
            ),
          ),
          const SizedBox(width: 8),
          Flexible(
            child: AnimatedDefaultTextStyle(
              duration: const Duration(milliseconds: 250),
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: fontSize,
                fontWeight: FontWeight.w500,
                color: met ? activeColor : inactiveText,
              ),
              child: Text(label, overflow: TextOverflow.ellipsis),
            ),
          ),
        ],
      ),
    );
  }

  Widget _strengthBar(double fontSize) {
    const segmentCount = 3;
    final filledSegments = _strengthLevel;

    return Row(
      children: [
        Expanded(
          child: Row(
            children: List.generate(segmentCount, (index) {
              final active = index < filledSegments;
              return Expanded(
                child: Container(
                  margin: EdgeInsets.only(
                    right: index != segmentCount - 1 ? 5 : 0,
                  ),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 300),
                    curve: Curves.easeOut,
                    height: 4,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(4),
                      color: active ? _strengthColor : const Color(0xFFE4E7EC),
                    ),
                  ),
                ),
              );
            }),
          ),
        ),
        const SizedBox(width: 8),
        AnimatedDefaultTextStyle(
          duration: const Duration(milliseconds: 250),
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: fontSize,
            fontWeight: FontWeight.w600,
            color: _strengthColor,
          ),
          child: Text(_strengthLabel),
        ),
      ],
    );
  }

  Widget _passwordStrengthPanel(double textFontSize) {
    final show = _passwordFocus.hasFocus;

    return AnimatedSize(
      duration: const Duration(milliseconds: 250),
      curve: Curves.easeInOut,
      alignment: Alignment.topCenter,
      child: AnimatedOpacity(
        duration: const Duration(milliseconds: 200),
        opacity: show ? 1 : 0,
        child: !show
            ? const SizedBox.shrink()
            : Container(
                width: double.infinity,
                margin: const EdgeInsets.only(top: 8),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(
                  color: AppColors.softInputFill,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppColors.divider),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'Password must contain:',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: textFontSize - 1,
                        fontWeight: FontWeight.w500,
                        color: const Color(0xFF98A2B3),
                      ),
                    ),
                    const SizedBox(height: 3),
                    _requirementRow('At least 8 characters', _hasMinLength, textFontSize - 1),
                    _requirementRow('Uppercase letters', _hasUpper, textFontSize - 1),
                    _requirementRow('Lowercase letters', _hasLower, textFontSize - 1),
                    _requirementRow('Numbers', _hasNumber, textFontSize - 1),
                    _requirementRow('Special characters', _hasSpecial, textFontSize - 1),
                    const SizedBox(height: 8),
                    _strengthBar(textFontSize - 1),
                  ],
                ),
              ),
      ),
    );
  }

  Widget _confirmMatchIndicator(double fontSize) {
    final confirmText = _confirmPasswordController.text;
    final show = _confirmFocus.hasFocus && confirmText.isNotEmpty;
    final matches = confirmText == _passwordController.text;
    const matchColor = Color(0xFF43A047);

    return AnimatedSize(
      duration: const Duration(milliseconds: 220),
      curve: Curves.easeInOut,
      alignment: Alignment.topCenter,
      child: AnimatedOpacity(
        duration: const Duration(milliseconds: 180),
        opacity: show ? 1 : 0,
        child: !show
            ? const SizedBox.shrink()
            : Padding(
                padding: const EdgeInsets.only(top: 6, left: 4),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      matches ? Icons.check_circle : Icons.error_outline,
                      size: 14,
                      color: matches ? matchColor : AppColors.error,
                    ),
                    const SizedBox(width: 5),
                    Flexible(
                      child: Text(
                        matches ? 'Passwords match' : 'Passwords do not match',
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: fontSize,
                          fontWeight: FontWeight.w500,
                          color: matches ? matchColor : AppColors.error,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
      ),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    _passwordController.removeListener(_onPasswordChanged);
    _confirmPasswordController.removeListener(_onConfirmPasswordChanged);
    _passwordFocus.removeListener(_onFocusChanged);
    _confirmFocus.removeListener(_onFocusChanged);
    _emailController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    _emailFocus.dispose();
    _passwordFocus.dispose();
    _confirmFocus.dispose();
    _referralController.dispose();
    _referralFocus.dispose();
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
    
    final fieldGap = (_baseFieldGap * scale).clamp(10.0, 14.0);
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
          child: Stack(
            children: [
              // Scrollable Body Content
              Positioned.fill(
                child: SingleChildScrollView(
                  physics: const BouncingScrollPhysics(),
                  padding: EdgeInsets.symmetric(horizontal: horizontalPad),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: BoxConstraints(maxWidth: maxContentWidth),
                      child: Form(
                        key: _formKey,
                        child: Column(
                          children: [
                            const SizedBox(height: 56),

                            // Logo Entrance with 50% Opacity, 20% Rotation (0.4 * pi), at Slide-up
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
                                  'Register',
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
                                  'Create your account',
                                  style: TextStyle(
                                    fontFamily: 'GoogleSans',
                                    color: subtitleColor,
                                    fontSize: subFontSize,
                                    fontWeight: FontWeight.w400,
                                  ),
                                ),
                              ),
                            ),
                            SizedBox(height: isCompact ? 14 : 18),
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
                                  textInputAction: TextInputAction.next,
                                  validator: _validatePassword,
                                  fontSize: fieldTextSize,
                                ),
                              ),
                            ),
                            _passwordStrengthPanel(fieldTextSize - 1),
                            SizedBox(height: fieldGap),
                            FadeTransition(
                              opacity: _field3Fade,
                              child: SlideTransition(
                                position: _field3Slide,
                                child: _AuthTextField(
                                  label: 'Confirm Password',
                                  icon: Icons.lock_outline_rounded,
                                  controller: _confirmPasswordController,
                                  focusNode: _confirmFocus,
                                  obscureText: true,
                                  textInputAction: TextInputAction.next,
                                  validator: _validateConfirmPassword,
                                  fontSize: fieldTextSize,
                                ),
                              ),
                            ),
                            _confirmMatchIndicator(fieldTextSize - 1),
                            SizedBox(height: fieldGap),
                            FadeTransition(
                              opacity: _field3Fade,
                              child: SlideTransition(
                                position: _field3Slide,
                                child: _AuthTextField(
                                  label: 'Referral Code (optional)',
                                  icon: Icons.card_giftcard_outlined,
                                  controller: _referralController,
                                  focusNode: _referralFocus,
                                  textInputAction: TextInputAction.done,
                                  validator: _validateReferralCode,
                                  fontSize: fieldTextSize,
                                ),
                              ),
                            ),
                            const SizedBox(height: 10),

                            // Checkbox & Terms
                            FadeTransition(
                              opacity: _termsFade,
                              child: Padding(
                                padding: const EdgeInsets.symmetric(vertical: 2),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    SizedBox(
                                      width: 22,
                                      height: 22,
                                      child: Checkbox(
                                        value: _acceptedTerms,
                                        activeColor: AppColors.accent_color,
                                        shape: RoundedRectangleBorder(
                                          borderRadius:
                                              BorderRadius.circular(4),
                                        ),
                                        materialTapTargetSize:
                                            MaterialTapTargetSize.shrinkWrap,
                                        onChanged: (value) {
                                          final checking = value ?? false;

                                          // Subukang i-check for the FIRST time
                                          // (at hindi pa na-accept ang EULA sa
                                          // session na ito): huwag munang i-tick —
                                          // buksan ang Terms & Conditions para
                                          // basahin muna ito. Pagkatapos ma-
                                          // accept, magiging normal toggle na.
                                          if (checking &&
                                              !_RegistrationScreenState
                                                  .sessionEulaAccepted) {
                                            _openTermsAndConditions();
                                            return;
                                          }

                                          setState(() {
                                            _acceptedTerms = checking;
                                          });
                                        },
                                      ),
                                    ),
                                    const SizedBox(width: 6),
                                    Flexible(
                                      child: Text.rich(
                                        TextSpan(
                                          text: 'I agree to the ',
                                          style: TextStyle(
                                            fontFamily: 'GoogleSans',
                                            color: const Color(0xFF344054),
                                            fontSize: subFontSize,
                                            fontWeight: FontWeight.w500,
                                          ),
                                          children: [
                                            TextSpan(
                                              text: 'Terms and Conditions',
                                              recognizer: TapGestureRecognizer()
                                                ..onTap =
                                                    _openTermsAndConditions,
                                              style: TextStyle(
                                                fontFamily: 'GoogleSans',
                                                color: primaryRed,
                                                fontSize: subFontSize,
                                                fontWeight: FontWeight.w700,
                                                decoration: TextDecoration
                                                    .underline,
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
                            const SizedBox(height: 12),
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
                                  const Expanded(child: Divider(color: Color(0xFFD9DDE3))),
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
                                  const Expanded(child: Divider(color: Color(0xFFD9DDE3))),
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
              Positioned(
                top: 0,
                left: 0,
                right: 0,
                child: ClipRect(
                  child: Container(
                    color: bgColor,
                    padding: EdgeInsets.symmetric(
                      horizontal: horizontalPad,
                      vertical: 8,
                    ),
                    child: Align(
                      alignment: Alignment.centerLeft,
                      child: AuthBackButton(onTap: _goBack, label: 'Back to Onboarding'),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),

      // Fixed Bottom Log in link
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
                  const TextSpan(text: 'Already have an account? '),
                  WidgetSpan(
                    alignment: PlaceholderAlignment.middle,
                    child: GestureDetector(
                      onTap: _goToLogin,
                      child: Text(
                        'Log in',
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