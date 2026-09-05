import 'dart:ui';
import 'package:flutter/material.dart';
import '../../screens/login_screen.dart';
import '../../services/auth_service.dart';

class SideMenuLogoutButton extends StatelessWidget {
  final VoidCallback? onLogout;

  const SideMenuLogoutButton({super.key, this.onLogout});

  void _showLogoutConfirmation(BuildContext context) {
    showGeneralDialog(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'LogoutConfirmationBarrier',
      barrierColor: Colors.black.withValues(alpha: 0.35),
      transitionDuration: const Duration(milliseconds: 300),
      pageBuilder: (dialogContext, animation1, animation2) {
        return BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 5.0, sigmaY: 5.0),
          child: Align(
            alignment: Alignment.center,
            child: Material(
              color: Colors.transparent,
              child: Container(
                width: MediaQuery.of(context).size.width * 0.82,
                constraints: const BoxConstraints(maxWidth: 340),
                padding: const EdgeInsets.fromLTRB(24, 24, 24, 20),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFF5F5),
                  borderRadius: BorderRadius.circular(24),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.12),
                      blurRadius: 20,
                      offset: const Offset(0, 10),
                    ),
                  ],
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text(
                      'Confirm Logout',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: 18,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF101828),
                      ),
                    ),
                    const SizedBox(height: 12),
                    const Text(
                      'Are you sure you want to log out of your VELLA account?',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: 13.5,
                        height: 1.4,
                        color: Color(0xFF667085),
                      ),
                    ),
                    const SizedBox(height: 20),
                    Row(
                      children: [
                        // Cancel Button
                        Expanded(
                          child: TextButton(
                            onPressed: () => Navigator.pop(dialogContext),
                            child: const Text(
                              'Cancel',
                              style: TextStyle(
                                fontFamily: 'GoogleSans',
                                fontSize: 14,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFF475467),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),

                        // 🔴 LOGOUT BUTTON (Direct to LoginScreen)
                        Expanded(
                          child: ElevatedButton(
                            onPressed: () async {
                              // 1. Isara muna ang modal dialog
                              Navigator.pop(dialogContext);

                              // 2. Isara ang Side Menu Drawer overlay
                              Navigator.of(context, rootNavigator: true).pop();

                              if (onLogout != null) {
                                onLogout!();
                                return;
                              }

                              // 3. Totoong logout: tanggalin ang Firebase
                              //    session + i-clear ang local session para
                              //    hindi na dumiretso ulit sa dashboard.
                              await AuthService.signOut();

                              if (!context.mounted) return;

                              // 4. Direktang lilipat sa LoginScreen at tatanggalin ang buong history stack
                              Navigator.pushAndRemoveUntil(
                                context,
                                MaterialPageRoute(
                                  builder: (context) => const LoginScreen(),
                                ),
                                (route) => false,
                              );
                            },
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF800000),
                              elevation: 0,
                              padding: const EdgeInsets.symmetric(vertical: 12),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(14),
                              ),
                            ),
                            child: const Text(
                              'Logout',
                              style: TextStyle(
                                fontFamily: 'GoogleSans',
                                fontSize: 14,
                                fontWeight: FontWeight.w700,
                                color: Colors.white,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
      // 🌟 COMBINED SLIDE UP + FADE IN TRANSITION ANIMATION
      transitionBuilder: (context, animation, secondaryAnimation, child) {
        final slideTween = Tween<Offset>(
          begin: const Offset(0.0, 0.25), // Bahagyang slide up mula sa ibaba
          end: Offset.zero,
        ).chain(CurveTween(curve: Curves.easeOutCubic));

        return FadeTransition(
          opacity: animation,
          child: SlideTransition(
            position: animation.drive(slideTween),
            child: child,
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      height: 48,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFF2D2BD), width: 1),
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: () => _showLogoutConfirmation(context),
          borderRadius: BorderRadius.circular(16),
          child: const Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                Icons.logout_rounded,
                color: Color(0xFF800000),
                size: 20,
              ),
              SizedBox(width: 8),
              Text(
                'Logout',
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF800000),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}