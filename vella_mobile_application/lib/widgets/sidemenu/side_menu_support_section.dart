import 'package:flutter/material.dart';
import 'about_vella_screen.dart';
import 'feedback_screen.dart';
import 'help_center_screen.dart';
import 'side_menu_item_tile.dart';

class SideMenuSupportSection extends StatelessWidget {
  const SideMenuSupportSection({super.key});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'SUPPORT',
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
                icon: Icons.help_outline_rounded,
                iconBgColor: const Color(0xFFF0F9FF),
                iconColor: const Color(0xFF026AA2),
                title: 'Help Center',
                subtitle: 'Browse FAQs and support resources',
                onTap: () {
                  Navigator.pop(context); // Isara ang Side Menu Drawer
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (context) => const HelpCenterScreen(),
                    ),
                  );
                },
              ),
              const Divider(height: 1, color: Color(0xFFF2F4F7)),
              SideMenuItemTile(
                icon: Icons.chat_bubble_outline_rounded,
                iconBgColor: const Color(0xFFECFDF3),
                iconColor: const Color(0xFF027A48),
                title: 'Send Feedback',
                subtitle: 'Report issues or submit suggestions',
                onTap: () {
                  Navigator.pop(context); // Isara ang Side Menu Drawer
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (context) => const FeedbackScreen(),
                    ),
                  );
                },
              ),
              const Divider(height: 1, color: Color(0xFFF2F4F7)),
              SideMenuItemTile(
                icon: Icons.info_outline_rounded,
                iconBgColor: const Color(0xFFF2F4F7),
                iconColor: const Color(0xFF475467),
                title: 'About VELLA',
                subtitle: 'App info, version and developers',
                onTap: () {
                  Navigator.pop(context); // Isara ang Side Menu Drawer
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (context) => const AboutVellaScreen(),
                    ),
                  );
                },
              ),
            ],
          ),
        ),
      ],
    );
  }
}