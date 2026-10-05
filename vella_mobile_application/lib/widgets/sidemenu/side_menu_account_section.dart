import 'package:flutter/material.dart';
import 'privacy_security_screen.dart';
import 'side_menu_item_tile.dart';
import 'side_menu_placeholder_screen.dart';

class SideMenuAccountSection extends StatelessWidget {
  const SideMenuAccountSection({super.key});

  void _navigateTo(BuildContext context, String title) {
    Navigator.pop(context); // Isara muna ang Side Menu Drawer
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => SideMenuPlaceholderScreen(title: title),
      ),
    );
  }

  void _openPrivacySecurity(BuildContext context) {
    Navigator.pop(context); // Isara muna ang Side Menu Drawer
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => const PrivacySecurityScreen(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'ACCOUNT',
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: 11,
            fontWeight: FontWeight.w700,
            color: Color(0xFF98A2B3),
            letterSpacing: 0.8,
          ),
        ),
        const SizedBox(height: 10),
        Container(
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
              SideMenuItemTile(
                icon: Icons.settings_outlined,
                iconBgColor: const Color(0xFFFFF1F1),
                iconColor: const Color(0xFFB42318),
                title: 'Settings',
                subtitle: 'App preferences and configurations',
                onTap: () => _navigateTo(context, 'Settings'),
              ),
              const Divider(height: 1, color: Color(0xFFF2F4F7)),
              SideMenuItemTile(
                icon: Icons.shield_outlined,
                iconBgColor: const Color(0xFFFFF1F1),
                iconColor: const Color(0xFFB42318),
                title: 'Privacy & Security',
                subtitle: 'Password, security and privacy',
                onTap: () => _openPrivacySecurity(context),
              ),
            ],
          ),
        ),
      ],
    );
  }
}