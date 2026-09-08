import 'package:flutter/material.dart';
import '../core/theme/theme.dart';
import '../services/auth_service.dart';
import '../widgets/shared/widgets/widgets.dart';
import 'registration_screen.dart';
import 'login_screen.dart';
import 'no_internet_screen.dart';
import 'dashboard_screen.dart';

class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  final PageController _pageController = PageController();
  int _currentPage = 0;

  final List<_OnboardingItem> _pages = const [
    _OnboardingItem(
      image: 'assets/images/os_p1.png',
      title: 'Save Lives Through\nBlood Donation',
      subtitle:
          'Every drop counts. With VELLA, you can easily find opportunities to donate blood and help save lives right from your device.',
    ),
    _OnboardingItem(
      image: 'assets/images/os_p2.png',
      title: 'Everything You Need\nin One App',
      subtitle:
          'Get real-time alerts, discover blood donation opportunities, schedule appointments, and learn helpful guides—all in one app.',
    ),
    _OnboardingItem(
      image: 'assets/images/os_p3.png',
      title: 'Be Part of Something\nThat Saves Lives',
      subtitle:
          'Discover features that make blood donation faster and engaging. Continue as a guest, or register to unlock the full experience.',
    ),
  ];

  bool get _isLastPage => _currentPage == 2;

  void _goToPage(int index) {
    _pageController.animateToPage(
      index,
      duration: const Duration(milliseconds: 350),
      curve: Curves.easeInOut,
    );
  }

  void _nextPage() {
    if (_currentPage < _pages.length - 1) {
      _goToPage(_currentPage + 1);
    }
  }

  void _skipToLastPage() {
    _goToPage(2);
  }

  void _goToPreviousPage() {
    if (_currentPage > 0) {
      _goToPage(_currentPage - 1);
    }
  }

  // STANDBY GUEST MODE BUTTON (FOR FUTURE USE)
  // void _goGuestMode() {
  //   Navigator.pushAndRemoveUntil(
  //     context,
  //     MaterialPageRoute(builder: (context) => const DashboardScreen()),
  //     (route) => false,
  //   );
  // }

  Future<void> _goRegister() async {
    // Kung may aktibong session pa, huwag payagang makapasok ulit sa
    // registration flow — deretso sa dashboard hanggang mag-logout.
    if (await AuthService.isSignedIn()) {
      if (!mounted) return;
      try {
        await AuthService.restoreSession();
      } catch (_) {
        // Offline — huwag i-Dashboard nang walang user data; ipakita ang
        // "No Internet" screen sa halip.
        if (!mounted) return;
        Navigator.pushAndRemoveUntil(
          context,
          MaterialPageRoute(builder: (_) => const NoInternetScreen()),
          (route) => false,
        );
        return;
      }
      if (!mounted) return;
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (_) => const DashboardScreen()),
        (route) => false,
      );
      return;
    }

    if (!mounted) return;
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const RegistrationScreen()),
    );
  }

  void _goLogin() {
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const LoginScreen()),
    );
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        width: double.infinity,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              Color(0xFFFFB9C7),
              Color(0xFFFFFFFF),
              Color(0xFFFFFFFF),
              Color(0xFFFFFFFF),
            ],
            stops: [0.0, 0.5, 0.75, 1.0],
          ),
        ),
        child: SafeArea(
          child: Column(
            children: [
              Expanded(
                child: PageView.builder(
                  controller: _pageController,
                  physics: const BouncingScrollPhysics(),
                  itemCount: _pages.length,
                  onPageChanged: (index) {
                    setState(() {
                      _currentPage = index;
                    });
                  },
                  itemBuilder: (context, index) {
                    return _OnboardingPage(item: _pages[index]);
                  },
                ),
              ),

              const SizedBox(height: 8),

              _PageIndicator(currentIndex: _currentPage),

              const SizedBox(height: 22),

              Padding(
                padding: const EdgeInsets.fromLTRB(24, 0, 24, 28),
                child: SizedBox(
                  height: 60,
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      // SCREEN 1 & 2 CONTROLS
                      AnimatedOpacity(
                        opacity: _isLastPage ? 0.0 : 1.0,
                        duration: const Duration(milliseconds: 350),
                        curve: Curves.easeInOut,
                        child: IgnorePointer(
                          ignoring: _isLastPage,
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              TextButton(
                                onPressed: _currentPage == 0
                                    ? _skipToLastPage
                                    : _goToPreviousPage,
                                style: TextButton.styleFrom(
                                  padding: EdgeInsets.zero,
                                  minimumSize: const Size(70, 36),
                                  tapTargetSize:
                                      MaterialTapTargetSize.shrinkWrap,
                                ),
                                child: Text(
                                  _currentPage == 0 ? 'Skip' : 'Previous',
                                  style: const TextStyle(
                                    fontFamily: 'GoogleSans',
                                    fontSize:
                                        13, // Pinaliit din ang button text
                                    fontWeight: FontWeight.w500,
                                    color: Color(0xFFA0A0A0),
                                  ),
                                ),
                              ),
                              _NextCircleButton(onTap: _nextPage),
                            ],
                          ),
                        ),
                      ),

                      // SCREEN 3 CONTROLS
                      AnimatedOpacity(
                        opacity: _isLastPage ? 1.0 : 0.0,
                        duration: const Duration(milliseconds: 350),
                        curve: Curves.easeInOut,
                        child: IgnorePointer(
                          ignoring: !_isLastPage,
                          child: Row(
                            children: [
                              Expanded(
                                child: SizedBox(
                                  height: 48,
                                  child: ElevatedButton(
                                    onPressed: _goLogin,
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: const Color(0xFFF2F2F2),
                                      foregroundColor: const Color(0xFF8A8A8A),
                                      elevation: 0,
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(14),
                                      ),
                                    ),
                                    child: const Text(
                                      'Log In',
                                      style: TextStyle(
                                        fontFamily: 'GoogleSans',
                                        fontSize: 14,
                                        fontWeight: FontWeight.w500,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 16),
                              Expanded(
                                child: SizedBox(
                                  height: 48,
                                  child: AccentGradientButton(
                                    text: 'Register',
                                    height: 48,
                                    borderRadius: 14,
                                    onPressed: _goRegister,
                                    textStyle: const TextStyle(
                                      fontFamily: 'GoogleSans',
                                      fontSize: 14,
                                      fontWeight: FontWeight.w500,
                                    ),
                                    boxShadow: [
                                      BoxShadow(
                                        color: Colors.black.withValues(
                                          alpha: 0.14,
                                        ),
                                        blurRadius: 8,
                                        offset: const Offset(0, 3),
                                      ),
                                    ],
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
            ],
          ),
        ),
      ),
    );
  }
}

class _OnboardingPage extends StatelessWidget {
  final _OnboardingItem item;

  const _OnboardingPage({required this.item});

  @override
  Widget build(BuildContext context) {
    final double screenWidth = MediaQuery.of(context).size.width;

    // Mas pinaliit na clamp values para sakto sa 360dp Android screens
    final double titleFontSize = (screenWidth * 0.052).clamp(20.0, 22.0);
    final double subtitleFontSize = (screenWidth * 0.035).clamp(12.0, 13.0);

    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 10, 24, 0),
      child: Column(
        children: [
          const SizedBox(height: 18),

          Expanded(
            flex: 6,
            child: Center(child: Image.asset(item.image, fit: BoxFit.contain)),
          ),

          const SizedBox(height: 16),

          Expanded(
            flex: 3,
            child: SingleChildScrollView(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.start,
                children: [
                  Text(
                    item.title,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: titleFontSize,
                      height: 1.35,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF2B2B2B),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    item.subtitle,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: subtitleFontSize,
                      height: 1.5,
                      fontWeight: FontWeight.w400,
                      color: const Color(0xFF555555),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _PageIndicator extends StatelessWidget {
  final int currentIndex;

  const _PageIndicator({required this.currentIndex});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: List.generate(3, (index) {
        final bool isActive = currentIndex == index;
        return AnimatedContainer(
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeInOut,
          margin: const EdgeInsets.symmetric(horizontal: 4),
          width: isActive ? 18 : 6,
          height: 6,
          decoration: BoxDecoration(
            color: isActive ? AppColors.accent_color : const Color(0xFFD6D6D6),
            borderRadius: BorderRadius.circular(20),
          ),
        );
      }),
    );
  }
}

class _NextCircleButton extends StatelessWidget {
  final VoidCallback onTap;

  const _NextCircleButton({required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 52,
      height: 52,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        gradient: AppColors.accentLinearGradient,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.15),
            blurRadius: 8,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        shape: const CircleBorder(),
        child: InkWell(
          onTap: onTap,
          customBorder: const CircleBorder(),
          child: const Icon(
            Icons.arrow_forward_ios_rounded,
            color: Colors.white,
            size: 20,
          ),
        ),
      ),
    );
  }
}

class _OnboardingItem {
  final String image;
  final String title;
  final String subtitle;

  const _OnboardingItem({
    required this.image,
    required this.title,
    required this.subtitle,
  });
}
