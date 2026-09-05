import 'package:flutter/material.dart';

class AppColors {
  const AppColors._();

  // ignore: constant_identifier_names
  static const Color accent_color = Color(0xFF870013);
  static const Color accentStart = Color(0xFFC80017);
  static const Color accentEnd = Color(0xFF6B0101);
  static const List<Color> accentGradient = [
    accentStart,
    accent_color,
    accentEnd,
  ];
  static const List<double> accentGradientStops = [0.0, 0.51, 1.0];
  static const LinearGradient accentLinearGradient = LinearGradient(
    colors: accentGradient,
    stops: accentGradientStops,
    begin: Alignment.centerLeft,
    end: Alignment.centerRight,
  );

  static const Color brandRed = accent_color;
  static const Color brandRedDark = Color(0xFF7D0710);
  static const Color brandRedDeep = accent_color;

  // "MOBILE-KPI" gradient — ginagamit ng RequestMetricCard (stat cards).
  // White (0%) -> Red (49%) -> Deep Red (100%), diagonal (topLeft -> bottomRight).
  static const Color metricGradientStart = Color(0xFFFFFFFF);
  static const Color metricGradientMid = Color(0xFFE00040);
  static const Color metricGradientEnd = Color(0xFFB2041B);
  static const List<Color> metricGradientColors = [
    metricGradientStart,
    metricGradientMid,
    metricGradientEnd,
  ];
  static const List<double> metricGradientStops = [0.0, 0.49, 1.0];
  static const LinearGradient metricCardGradient = LinearGradient(
    colors: metricGradientColors,
    stops: metricGradientStops,
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  // Red gradient scrim para sa mga cover photo (hal. larawan sa donation
  // drive card) — halos transparent sa taas, papuntang malalim na red sa
  // ibaba, para mas madaling mabasa ang badge/text at bumagay sa red theme.
  static const Color imageOverlayMid = Color(0xFFFF1B1B); // 51% stop
  static const Color imageOverlayDeep = Color(0xFF9C0010); // 94% stop
  static const LinearGradient imageOverlayGradient = LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    stops: [0.0, 0.51, 0.94, 1.0],
    colors: [
      Colors.transparent,
      Color(0x05FF1B1B), // 51% stop, ~2% opacity
      Color(0xB39C0010), // 94% stop, ~70% opacity
      Color(0xB39C0010), // hawak ang parehong intensity hanggang sa ilalim
    ],
  );

  static const Color background = Color(0xFFF7F7F7);
  static const Color setupBackground = Color(0xFFF6F6F7);
  static const Color surface = Colors.white;
  static const Color inputFill = Color(0xFFEDEDEF);
  static const Color softInputFill = Color(0xFFF7F7F7);

  static const Color textPrimary = Color(0xFF222222);
  static const Color textBody = Color(0xFF344054);
  static const Color textSecondary = Color(0xFF6B7280);
  static const Color textMuted = Color(0xFF8B90A0);
  static const Color textSubtle = Color(0xFF98A2B3);

  static const Color divider = Color(0xFFD9DDE3);
  static const Color disabled = Color(0xFFE0E3E9);
  static const Color error = Color(0xFFD92D20);
  static const Color success = Color(0xFF16C15D);
  static const Color info = Color(0xFF2F80ED);

  static const Color alertBackground = Color(0xFFFFF1F1);
  static const Color alertBorder = Color(0xFFFFCACA);
  static const Color infoBackground = Color(0xFFEFF5FF);
  static const Color infoBorder = Color(0xFFB8D2FF);
}