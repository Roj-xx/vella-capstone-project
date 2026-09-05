import 'package:flutter/material.dart';
import '../profile/donor_status.dart';
import 'side_menu_account_section.dart';
import 'side_menu_logout_button.dart';
import 'side_menu_profile_card.dart';
import 'side_menu_support_section.dart';

void showAppSideMenu({
  required BuildContext context,
  required String name,
  required String donorId,
  required String bloodType,
  required String donorType,
  required DonorStatus status,
  required String imageUrl,
  VoidCallback? onLogout,
}) {
  showGeneralDialog(
    context: context,
    barrierDismissible: true, // Napipindot ang background para mag-close
    barrierLabel: 'SideMenuBarrier',
    barrierColor: Colors.black.withValues(alpha: 0.35), // Dark transparent overlay lang (walang blur)
    transitionDuration: const Duration(milliseconds: 280),
    pageBuilder: (context, anim1, anim2) {
      return Align(
        alignment: Alignment.centerRight,
        child: AppSideMenu(
          name: name,
          donorId: donorId,
          bloodType: bloodType,
          donorType: donorType,
          status: status,
          imageUrl: imageUrl,
          onLogout: onLogout,
        ),
      );
    },
    transitionBuilder: (context, anim1, anim2, child) {
      return SlideTransition(
        position: Tween<Offset>(
          begin: const Offset(1.0, 0.0),
          end: Offset.zero,
        ).animate(CurvedAnimation(
          parent: anim1,
          curve: Curves.easeOutCubic,
        )),
        child: child,
      );
    },
  );
}

class AppSideMenu extends StatelessWidget {
  final String name;
  final String donorId;
  final String bloodType;
  final String donorType;
  final DonorStatus status;
  final String imageUrl;
  final VoidCallback? onLogout;

  const AppSideMenu({
    super.key,
    required this.name,
    required this.donorId,
    required this.bloodType,
    required this.donorType,
    required this.status,
    required this.imageUrl,
    this.onLogout,
  });

  @override
  Widget build(BuildContext context) {
    final mediaWidth = MediaQuery.of(context).size.width;

    // 📏 RESPONSIVE SIZING PASS:
    // - Tamang lapad ng panel (75%-78% ng screen width)
    // - Naka-clamp sa (260dp, 310dp) para angkop sa kahit anong Android ratio/density
    final menuWidth = (mediaWidth * 0.78).clamp(260.0, 310.0);
    final scale = (mediaWidth / 375.0).clamp(0.85, 1.0);
    double s(double v) => v * scale;

    return Material(
      color: Colors.transparent,
      child: Container(
        width: menuWidth,
        height: double.infinity,
        decoration: BoxDecoration(
          color: const Color(0xFFF8F9FA),
          // Sakto at hindi masyadong pabilog ang radius (20dp) para malinis tingnan habang nag-i-scroll
          borderRadius: BorderRadius.horizontal(
            left: Radius.circular(s(20)),
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.12),
              blurRadius: s(16),
              offset: const Offset(-4, 0),
            ),
          ],
        ),
        child: SafeArea(
          child: SingleChildScrollView(
            physics: const BouncingScrollPhysics(),
            padding: EdgeInsets.symmetric(
              horizontal: s(16),
              vertical: s(12),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(height: s(6)),
                SideMenuProfileCard(
                  name: name,
                  donorId: donorId,
                  bloodType: bloodType,
                  donorType: donorType,
                  status: status,
                  imageUrl: imageUrl,
                ),
                SizedBox(height: s(18)),
                const SideMenuAccountSection(),
                SizedBox(height: s(18)),
                const SideMenuSupportSection(),
                SizedBox(height: s(18)),
                SideMenuLogoutButton(onLogout: onLogout),
                SizedBox(height: s(16)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}