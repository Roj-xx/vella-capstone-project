import 'dart:ui';
import 'package:flutter/material.dart';

import 'package:vella_mobileapp/core/theme/theme.dart';

/// 🩸 LiquidGlassNavBar
///
/// Standalone bottom navigation bar widget para sa Vella, gamit ang
/// "Liquid Glass" style (iOS 26 inspired): frosted blur + translucent
/// gradient tint + gradient border + specular sheen sa taas.
///
/// Hiwalay na file ito mula sa DashboardScreen para:
///  - Mas madaling ma-debug (walang malalim na bracket nesting)
///  - Ma-reuse kung sakaling kailangan sa ibang screen
///  - Mas malinis na separation of concerns
class LiquidGlassNavBar extends StatelessWidget {
  static const double layoutHeight = 100;
  static const double designWidth = 375;
  static const double minScale = 0.85;
  static const double maxScale = 1.10;

  static double scaleForWidth(double screenWidth) =>
      (screenWidth / designWidth).clamp(minScale, maxScale);

  static double heightForWidth(double screenWidth) =>
      layoutHeight * scaleForWidth(screenWidth);

  final int selectedIndex;
  final ValueChanged<int> onTap;

  const LiquidGlassNavBar({
    super.key,
    required this.selectedIndex,
    required this.onTap,
  });

  static const Color _activeColor = AppColors.accent_color;
  static const Color _inactiveColor = Color(0xFF2C2C2E);

  /// Kinokompute ang left offset ng sliding liquid glass capsule pill
  double _calculateIndicatorLeft(double barWidth) {
    final double tabSlotWidth = barWidth / 5;
    return (selectedIndex * tabSlotWidth) + 4;
  }

  @override
  Widget build(BuildContext context) {
    final mq = MediaQuery.of(context);
    final screenWidth = mq.size.width;
    final scale = scaleForWidth(screenWidth);

    final double navBarWidth = screenWidth - 32;
    final double tabSlotWidth = navBarWidth / 5;

    // 🚫 Material(type: transparency, elevation: 0) para matanggal yung
    // default Scaffold drop-shadow (yung flat na parihabang anino na
    // "natatabon" sa itaas ng navbar kapag ito ang ginamit bilang
    // bottomNavigationBar). Ang tanging shadow na dapat makita ay yung
    // galing mismo sa glass container natin sa baba, hindi flat na rectangle.
    return Material(
      type: MaterialType.transparency,
      elevation: 0,
      child: SizedBox(
        height: layoutHeight * scale,
        child: Stack(
          alignment: Alignment.bottomCenter,
          clipBehavior: Clip.none, // Pinapayagang lumabas ang center button nang buo
          children: [
            _buildGlassBar(scale: scale, navBarWidth: navBarWidth, tabSlotWidth: tabSlotWidth),
            _buildCtaButton(scale: scale),
          ],
        ),
      ),
    );
  }

  // ─────────────────────────────────────────────────────────
  // OUTER LIQUID GLASS BAR
  // ─────────────────────────────────────────────────────────
  Widget _buildGlassBar({
    required double scale,
    required double navBarWidth,
    required double tabSlotWidth,
  }) {
    return Positioned(
      left: 16,
      right: 16,
      bottom: 12,
      child: Container(
        // 🔮 GRADIENT BORDER TRICK - mas maliwanag sa taas, parang natatamaan ng ilaw
        padding: const EdgeInsets.all(1.3),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(50),
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              Colors.white.withValues(alpha: 0.95),
              Colors.white.withValues(alpha: 0.15),
            ],
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.14),
              blurRadius: 24,
              offset: const Offset(0, 10),
            ),
          ],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(48.7),
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 30, sigmaY: 30),
            child: SizedBox(
              height: 58 * scale,
              child: Stack(
                children: [
                  _buildGlassBase(),
                  _buildSpecularHighlight(scale: scale),
                  if (selectedIndex != 2)
                    _buildActivePill(scale: scale, navBarWidth: navBarWidth, tabSlotWidth: tabSlotWidth),
                  _buildNavItemsRow(scale: scale, tabSlotWidth: tabSlotWidth),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  // 🌫️ GLASS BASE - mas manipis/mas translucent, hindi na "frosted plastic"
  Widget _buildGlassBase() {
    return Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            Colors.white.withValues(alpha: 0.42),
            Colors.white.withValues(alpha: 0.22),
          ],
        ),
      ),
    );
  }

  // ✨ SPECULAR HIGHLIGHT - yung "sheen" sa taas ng bar.
  // NOTE: walang sariling borderRadius dito dahil naka-clip na ito ng outer
  // ClipRRect. Kapag may radius pa dito na mas malaki sa height ng strip,
  // na-squish/nagiging pill shape ito at parang hiwalay na extra container
  // na lumulutang sa ibabaw ng bar.
  Widget _buildSpecularHighlight({required double scale}) {
    return Positioned(
      top: 0,
      left: 0,
      right: 0,
      height: (58 * scale) * 0.45,
      child: IgnorePointer(
        child: Container(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [
                Colors.white.withValues(alpha: 0.40),
                Colors.white.withValues(alpha: 0.0),
              ],
            ),
          ),
        ),
      ),
    );
  }

  // 💊 GLASSY ACTIVE PILL - translucent na rin, hindi solid white
  Widget _buildActivePill({
    required double scale,
    required double navBarWidth,
    required double tabSlotWidth,
  }) {
    return AnimatedPositioned(
      duration: const Duration(milliseconds: 280),
      curve: Curves.easeOutCubic,
      left: _calculateIndicatorLeft(navBarWidth),
      top: 4 * scale,
      bottom: 4 * scale,
      width: tabSlotWidth - 8,
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.75),
          borderRadius: BorderRadius.circular(30),
          border: Border.all(
            color: Colors.white.withValues(alpha: 0.9),
            width: 1,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.06),
              blurRadius: 6,
              offset: const Offset(0, 2),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildNavItemsRow({required double scale, required double tabSlotWidth}) {
    return SafeArea(
      top: false,
      child: Row(
        children: [
          Expanded(
            child: _NavItem(
              label: 'Home',
              icon: Icons.home_outlined,
              activeIcon: Icons.home_rounded,
              isActive: selectedIndex == 0,
              activeColor: _activeColor,
              inactiveColor: _inactiveColor,
              scale: scale,
              onTap: () => onTap(0),
            ),
          ),
          Expanded(
            child: _NavItem(
              label: 'Request',
              icon: Icons.volunteer_activism_outlined,
              activeIcon: Icons.volunteer_activism_rounded,
              isActive: selectedIndex == 1,
              activeColor: _activeColor,
              inactiveColor: _inactiveColor,
              scale: scale,
              onTap: () => onTap(1),
            ),
          ),

          // Slot Space para sa Floating Center Blood Button
          SizedBox(width: tabSlotWidth),

          Expanded(
            child: _NavItem(
              label: 'Learn',
              icon: Icons.menu_book_outlined,
              activeIcon: Icons.menu_book_rounded,
              isActive: selectedIndex == 3,
              activeColor: _activeColor,
              inactiveColor: _inactiveColor,
              scale: scale,
              onTap: () => onTap(3),
            ),
          ),
          Expanded(
            child: _NavItem(
              label: 'Profile',
              icon: Icons.person_outline,
              activeIcon: Icons.person_rounded,
              isActive: selectedIndex == 4,
              activeColor: _activeColor,
              inactiveColor: _inactiveColor,
              scale: scale,
              onTap: () => onTap(4),
            ),
          ),
        ],
      ),
    );
  }

  // ─────────────────────────────────────────────────────────
  // 🔴 FLOATING CENTER CTA BLOOD BUTTON — HINDI GALAW, SAME PA RIN
  // ─────────────────────────────────────────────────────────
  Widget _buildCtaButton({required double scale}) {
    return Positioned(
      bottom: 20 * scale,
      child: GestureDetector(
        onTap: () => onTap(2),
        behavior: HitTestBehavior.opaque,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 260),
          curve: Curves.easeOutCubic,
          width: (selectedIndex == 2 ? 66 : 62) * scale,
          height: (selectedIndex == 2 ? 66 : 62) * scale,
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                Colors.white.withValues(alpha: 0.95),
                Colors.white.withValues(alpha: 0.65),
              ],
            ),
            border: Border.all(
              color: Colors.white,
              width: 1.5,
            ),
            boxShadow: [
              BoxShadow(
                color: AppColors.accent_color.withValues(alpha: 0.38),
                blurRadius: 22,
                spreadRadius: 2,
                offset: const Offset(0, 8),
              ),
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.12),
                blurRadius: 10,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Container(
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: AppColors.accentLinearGradient,
              boxShadow: [
                BoxShadow(
                  color: AppColors.accent_color.withValues(alpha: 0.30),
                  blurRadius: 12,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Center(
              child: Padding(
                padding: EdgeInsets.all(9.5 * scale),
                child: Image.asset(
                  'assets/images/blood_button.png',
                  fit: BoxFit.contain,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _NavItem extends StatelessWidget {
  const _NavItem({
    required this.label,
    required this.icon,
    required this.activeIcon,
    required this.isActive,
    required this.activeColor,
    required this.inactiveColor,
    required this.scale,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final IconData activeIcon;
  final bool isActive;
  final Color activeColor;
  final Color inactiveColor;
  final double scale;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = isActive ? activeColor : inactiveColor;

    return InkWell(
      onTap: onTap,
      splashColor: Colors.transparent,
      highlightColor: Colors.transparent,
      child: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          mainAxisSize: MainAxisSize.min,
          children: [
            AnimatedSwitcher(
              duration: const Duration(milliseconds: 200),
              child: Icon(
                isActive ? activeIcon : icon,
                key: ValueKey('$label-$isActive'),
                size: 18 * scale,
                color: color,
              ),
            ),
            SizedBox(height: 2 * scale),
            Text(
              label,
              maxLines: 1,
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 9.5 * scale,
                fontWeight: isActive ? FontWeight.w800 : FontWeight.w500,
                color: color,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
