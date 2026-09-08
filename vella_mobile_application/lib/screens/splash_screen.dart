import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../core/theme/theme.dart';
import '../services/auth_service.dart';
import 'dashboard_screen.dart';
import 'no_internet_screen.dart';
import 'onboarding_screen.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with TickerProviderStateMixin {
  // ---- Reference design size (yung ginamit mo noong nag-"perfect" na tingin
  // yung layout, e.g. sa 375-width na device). Lahat ng sizes sa ibaba ay
  // rerelative dito, tapos i-cclamp lang para hindi sumobra sa sobrang liit
  // o sobrang laki sa ibang screens. ----
  static const double _refWidth = 375;
  static const double _refHeight = 812;

  // Base (unscaled) values — reference lang, ginagamit ng _scale().
  static const double logoSizeBase = 125;
  static const double centerAreaHeightBase = 220;
  static const double textBlockOffsetXBase = 40;
  static const double textBlockOffsetYBase = 8;
  static const double vellaOffsetXBase = 0;
  static const double vellaOffsetYBase = -20;
  static const double subtitleOffsetXBase = 12;
  static const double subtitleOffsetYBase = 30;

  // Font sizes — pinaliit na, lalo na ang subtitles.
  static const double titleFontSizeBase = 44; // dating 52
  static const double subtitle1FontSizeBase = 10; // dating 12
  static const double subtitle2FontSizeBase = 8.5; // dating 9
  static const double subtitleGapBase = 5; // dating 6

  // Button — pinapayat (baba ang height) at proporsyonal na radius.
  static const double buttonHeightBase = 48; // dating 56
  static const double buttonRadiusBase = 26; // dating 32
  static const double buttonFontSizeBase = 15; // dating 17

  static const double horizontalPaddingBase = 28;
  static const double bottomSpacingBase = 22;

  static const double logoSlideX = -0.55;
  static const int contentAnimDurationMs = 1800;
  // Maikling pause bago lumabas ang text/button pagkatapos ng logo intro.
  static const int delayBeforeContentMs = 200;

  // ---- Intro phase ng logo (bago pa man tumakbo ang content phase):
  // umaakyat mula medyo baba, may bahagyang 3D "swing" (parang
  // registration_screen — hindi buong 360°), fumafade-in mula 50%
  // papuntang 100% opacity, AT lumalaki mula maliit papuntang tamang
  // laki — LAHAT SABAY-SABAY sa iisang controller/curve, kaya walang
  // "tigil" sa pagitan: pagdating sa tamang posisyon, tamang laki na rin
  // agad. ----
  static const double logoIntroSlideY = 0.25; // "medyo baba" — relative sa laki ng logo
  static const int logoIntroAnimDurationMs = 2200; // dahan-dahan ang ikot

  late AnimationController _logoIntroController;
  late Animation<double> _logoIntroRotateY; // partial swing (registration-style), hindi buong 360°
  late Animation<double> _logoIntroOpacity; // 0.5 -> 1.0
  late Animation<Offset> _logoIntroSlide; // baba -> tamang posisyon
  // Paglaki (grow) — kasabay/sincronized na sa pag-akyat mula baba (hindi
  // hiwalay na phase pagkatapos), kaya pagdating sa tuktok, malaki na
  // talaga ang logo.
  late Animation<double> _logoIntroScale; // maliit -> tamang laki

  late AnimationController _contentController;

  late Animation<Offset> _logoSlideLeft;
  late Animation<double> _textFade;
  late Animation<Offset> _textSlide;
  late Animation<double> _buttonFade;
  late Animation<Offset> _buttonSlide;

  @override
  void initState() {
    super.initState();

    // ---- Intro animation controller ng logo (ikot + fade + paakyat) ----
    _logoIntroController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: logoIntroAnimDurationMs),
    );

    // Partial swing lang (kagaya ng registration_screen) — hindi buong
    // 360°, mula sa bahagyang naka-baling na anggulo papunta sa 0
    // (patag/tama nang posisyon).
    _logoIntroRotateY = Tween<double>(begin: 0.4 * math.pi, end: 0.0).animate(
      CurvedAnimation(parent: _logoIntroController, curve: Curves.easeOutCubic),
    );

    _logoIntroOpacity = Tween<double>(begin: 0.5, end: 1.0).animate(
      CurvedAnimation(
        parent: _logoIntroController,
        curve: const Interval(0.0, 0.75, curve: Curves.easeIn),
      ),
    );

    _logoIntroSlide = Tween<Offset>(
      begin: const Offset(0.0, logoIntroSlideY),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(parent: _logoIntroController, curve: Curves.easeOutCubic),
    );

    // Sabay na lumalaki habang umaakyat — parehong controller/curve ng
    // pag-akyat (_logoIntroSlide) para magtapos sila nang magkasabay:
    // pagdating sa tamang posisyon, tamang laki na rin agad.
    _logoIntroScale = Tween<double>(begin: 0.6, end: 1.0).animate(
      CurvedAnimation(parent: _logoIntroController, curve: Curves.easeOutCubic),
    );

    _contentController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: contentAnimDurationMs),
    );

    _logoSlideLeft =
        Tween<Offset>(
          begin: Offset.zero,
          end: const Offset(logoSlideX, 0.0),
        ).animate(
          CurvedAnimation(
            parent: _contentController,
            curve: const Interval(0.0, 0.45, curve: Curves.easeInOut),
          ),
        );

    _textFade = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(
        parent: _contentController,
        curve: const Interval(0.25, 0.65, curve: Curves.easeIn),
      ),
    );

    _textSlide = Tween<Offset>(begin: const Offset(0.25, 0.0), end: Offset.zero)
        .animate(
          CurvedAnimation(
            parent: _contentController,
            curve: const Interval(0.25, 0.7, curve: Curves.easeOut),
          ),
        );

    _buttonFade = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(
        parent: _contentController,
        curve: const Interval(0.65, 1.0, curve: Curves.easeIn),
      ),
    );

    _buttonSlide =
        Tween<Offset>(begin: const Offset(0.0, 0.4), end: Offset.zero).animate(
          CurvedAnimation(
            parent: _contentController,
            curve: const Interval(0.65, 1.0, curve: Curves.easeOut),
          ),
        );

    _startAnimation();
  }

  Future<void> _startAnimation() async {
    // Iisang phase na lang: umaakyat mula baba, umiikot nang bahagya,
    // fumafade-in, AT lumalaki — lahat sabay-sabay, kaya walang
    // "tigil/hinto" sa pagitan ng pag-akyat at paglaki.
    await _logoIntroController.forward();
    if (!mounted) return;

    // 🔐 Auth restore: kung may aktibong token pa, deretso sa dashboard —
    // hindi na dadaan sa onboarding/login hanggang mag-logout ang user.
    final signedIn = await AuthService.isSignedIn();
    if (signedIn) {
      try {
        await AuthService.restoreSession();
      } catch (_) {
        // Walang internet — sa halip na i-Dashboard nang walang user data
        // (hindi na gagamitin ang mock user), ipakita ang "No Internet"
        // screen. Naka-save pa rin ang session sa device para ma-restore.
        if (!mounted) return;
        _goToNoInternet();
        return;
      }
      if (!mounted) return;
      _goToDashboard();
      return;
    }

    await Future.delayed(const Duration(milliseconds: delayBeforeContentMs));
    if (mounted) _contentController.forward();
  }

  void _goToDashboard() {
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(builder: (_) => const DashboardScreen()),
    );
  }

  void _goToNoInternet() {
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(builder: (_) => const NoInternetScreen()),
    );
  }

  void _goToOnboarding() {
    Navigator.pushReplacement(
      context,
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 650),
        pageBuilder: (_, _, _) => const OnboardingScreen(),
        transitionsBuilder: (_, animation, _, child) {
          return FadeTransition(
            opacity: CurvedAnimation(parent: animation, curve: Curves.easeOut),
            child: SlideTransition(
              position:
                  Tween<Offset>(
                    begin: const Offset(0.0, 0.05),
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
  }

  @override
  void dispose() {
    _logoIntroController.dispose();
    _contentController.dispose();
    super.dispose();
  }

  /// Kinukuha ang mas maliit sa width-ratio at height-ratio (para hindi
  /// mag-overflow sa maiikli/malapad na screens), tapos naka-clamp sa
  /// 0.80–1.25 para hindi sumobra ang laki o liit sa sobrang lapad/liit
  /// na devices (tablets, foldables, maliliit na phone).
  double _scaleFactor(BuildContext context) {
    final size = MediaQuery.of(context).size;
    final widthRatio = size.width / _refWidth;
    final heightRatio = size.height / _refHeight;
    final ratio = widthRatio < heightRatio ? widthRatio : heightRatio;
    return ratio.clamp(0.80, 1.25);
  }

  double _s(double base, double scale) => base * scale;

  @override
  Widget build(BuildContext context) {
    final scale = _scaleFactor(context);

    final logoSize = _s(logoSizeBase, scale);
    final centerAreaHeight = _s(centerAreaHeightBase, scale);
    final textBlockOffsetX = _s(textBlockOffsetXBase, scale);
    final textBlockOffsetY = _s(textBlockOffsetYBase, scale);
    final vellaOffsetX = _s(vellaOffsetXBase, scale);
    final vellaOffsetY = _s(vellaOffsetYBase, scale);
    final subtitleOffsetX = _s(subtitleOffsetXBase, scale);
    final subtitleOffsetY = _s(subtitleOffsetYBase, scale);

    final titleFontSize = _s(titleFontSizeBase, scale);
    final subtitle1FontSize = _s(subtitle1FontSizeBase, scale);
    final subtitle2FontSize = _s(subtitle2FontSizeBase, scale);
    final subtitleGap = _s(subtitleGapBase, scale);

    final buttonHeight = _s(buttonHeightBase, scale);
    final buttonRadius = _s(buttonRadiusBase, scale);
    final buttonFontSize = _s(buttonFontSizeBase, scale);

    final horizontalPadding = _s(horizontalPaddingBase, scale);
    final bottomSpacing = _s(bottomSpacingBase, scale);

    return Scaffold(
      body: Container(
        width: double.infinity,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: AppColors.accentGradient,
            stops: AppColors.accentGradientStops,
            begin: Alignment.centerLeft,
            end: Alignment.centerRight,
          ),
        ),
        child: SafeArea(
          child: Padding(
            padding: EdgeInsets.symmetric(horizontal: horizontalPadding),
            child: Column(
              children: [
                const Spacer(),
                SizedBox(
                  height: centerAreaHeight,
                  child: AnimatedBuilder(
                    animation: Listenable.merge([
                      _logoIntroController,
                      _contentController,
                    ]),
                    builder: (context, child) {
                      return Stack(
                        alignment: Alignment.center,
                        children: [
                          // ---- Logo: intro (ikot + fade + paakyat) ----
                          // pagkatapos ay yung dati nang scale/fade/slide-left
                          // animation, nested sa loob.
                          SlideTransition(
                            position: _logoIntroSlide,
                            child: FadeTransition(
                              opacity: _logoIntroOpacity,
                              child: AnimatedBuilder(
                                animation: _logoIntroRotateY,
                                builder: (context, child) {
                                  return Transform(
                                    alignment: Alignment.center,
                                    transform: Matrix4.identity()
                                      ..setEntry(3, 2, 0.001) // 3D perspective
                                      ..rotateY(_logoIntroRotateY.value),
                                    child: child,
                                  );
                                },
                                child: SlideTransition(
                                  position: _logoSlideLeft,
                                  child: ScaleTransition(
                                    scale: _logoIntroScale,
                                    child: Image.asset(
                                      'assets/images/vella_logo.png',
                                      width: logoSize,
                                      height: logoSize,
                                      fit: BoxFit.contain,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                          Transform.translate(
                            offset: Offset(
                              textBlockOffsetX,
                              textBlockOffsetY,
                            ),
                            child: Stack(
                              alignment: Alignment.centerLeft,
                              children: [
                                Transform.translate(
                                  offset: Offset(
                                    vellaOffsetX,
                                    vellaOffsetY,
                                  ),
                                  child: FadeTransition(
                                    opacity: _textFade,
                                    child: SlideTransition(
                                      position: _textSlide,
                                      child: Text(
                                        'vella',
                                        style: TextStyle(
                                          fontFamily: 'GoogleSans',
                                          fontSize: titleFontSize,
                                          fontWeight: FontWeight.w700,
                                          letterSpacing: -1.2,
                                          color: Colors.white,
                                          height: 0.95,
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                                Transform.translate(
                                  offset: Offset(
                                    subtitleOffsetX,
                                    subtitleOffsetY,
                                  ),
                                  child: FadeTransition(
                                    opacity: _textFade,
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          'Saving Lives,',
                                          style: TextStyle(
                                            color: Colors.white,
                                            fontSize: subtitle1FontSize,
                                            fontWeight: FontWeight.w700,
                                            height: 1.0,
                                          ),
                                        ),
                                        SizedBox(height: subtitleGap),
                                        Text(
                                          'Just a Heartbeat Away.',
                                          style: TextStyle(
                                            color: Colors.white,
                                            fontSize: subtitle2FontSize,
                                            fontWeight: FontWeight.w500,
                                            height: 1.1,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      );
                    },
                  ),
                ),
                const Spacer(),
                FadeTransition(
                  opacity: _buttonFade,
                  child: SlideTransition(
                    position: _buttonSlide,
                    child: SizedBox(
                      width: double.infinity,
                      height: buttonHeight,
                      child: ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: const Color(0xFF4A4A4A),
                          elevation: 0,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(buttonRadius),
                          ),
                        ),
                        onPressed:
                        /*() {
                         Navigator.pushReplacement(
                            context,
                            MaterialPageRoute(
                              builder: (context) =>
                                  const DashboardScreen(),
                            ),
                          );
                        },*/
                        _goToOnboarding,
                        child: Text(
                          'Get Started',
                          style: TextStyle(
                            fontSize: buttonFontSize,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                SizedBox(height: bottomSpacing),
              ],
            ),
          ),
        ),
      ),
    );
  }
}