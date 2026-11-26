import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../rewards/rewards_tokens.dart';

class GalloonerTokens {
  const GalloonerTokens._({
    required this.brightness,
    required this.bg,
    required this.surface,
    required this.ink,
    required this.inkSecondary,
    required this.inkTertiary,
    required this.line,
    required this.brand,
    required this.gold,
    required this.goldDeep,
    required this.goldBar,
    required this.goldWash,
    required this.goldLine,
    required this.success,
    required this.successSoft,
    required this.track,
    required this.chip,
    required this.pending,
    required this.pendingSoft,
  });

  static const light = GalloonerTokens._(
    brightness: Brightness.light,
    bg: AppColors.background,
    surface: RewardsTokens.white,
    ink: Color(0xFF31282C),
    inkSecondary: RewardsTokens.leaderboardMuted,
    inkTertiary: Color(0xFF887B83),
    line: Color(0xFFEEDFDA),
    brand: AppColors.accent_color,
    gold: RewardsTokens.galloonerLabel,
    goldDeep: RewardsTokens.goldDark,
    goldBar: RewardsTokens.gold,
    goldWash: RewardsTokens.creamChip,
    goldLine: RewardsTokens.creamEdge,
    success: Color(0xFF177552),
    successSoft: Color(0xFFE4F3EC),
    track: RewardsTokens.track,
    chip: RewardsTokens.lockedFill,
    pending: Color(0xFF244FC8),
    pendingSoft: Color(0xFFF1F5FD),
  );

  static const dark = GalloonerTokens._(
    brightness: Brightness.dark,
    bg: Color(0xFF150A0E),
    surface: Color(0xFF1F1217),
    ink: Color(0xFFF7ECEE),
    inkSecondary: Color(0xFFBBA6AC),
    inkTertiary: Color(0xFF8A767C),
    line: Color(0xFF33222A),
    brand: Color(0xFFF0839F),
    gold: Color(0xFFE3B04B),
    goldDeep: Color(0xFFF0C874),
    goldBar: Color(0xFFE3B04B),
    goldWash: Color(0xFF2A2112),
    goldLine: Color(0xFF4A3A1A),
    success: Color(0xFF6FD39E),
    successSoft: Color(0xFF15301F),
    track: Color(0xFF35262C),
    chip: Color(0xFF2B1D23),
    pending: Color(0xFFEED08E),
    pendingSoft: Color(0xFF352710),
  );

  static GalloonerTokens of(BuildContext context) =>
      Theme.of(context).brightness == Brightness.dark ? dark : light;

  final Brightness brightness;
  final Color bg;
  final Color surface;
  final Color ink;
  final Color inkSecondary;
  final Color inkTertiary;
  final Color line;
  final Color brand;
  final Color gold;
  final Color goldDeep;
  final Color goldBar;
  final Color goldWash;
  final Color goldLine;
  final Color success;
  final Color successSoft;
  final Color track;
  final Color chip;
  final Color pending;
  final Color pendingSoft;

  bool get isDark => brightness == Brightness.dark;
  Color get onBrand => isDark ? bg : surface;
  Color get tertiaryText =>
      isDark ? Color.lerp(inkTertiary, ink, .12)! : inkTertiary;
  Color get goldLabel => isDark ? gold : Color.lerp(gold, goldDeep, .5)!;
  static const roseSurface = Color(0xFFFFF0EE);

  static const radius = 24.0;
  static const cardPadding = EdgeInsets.all(20);
  static const columnGap = 12.0;
  static const nodeTop = 5.0;
  static const nodeSize = 30.0;
  static const journeyInset = nodeSize + columnGap;
  static const sealSize = 72.0;

  static const cardShadow = RewardsTokens.cardShadow;

  BoxDecoration card({Color? border, Color? fill, Gradient? gradient}) =>
      BoxDecoration(
        color: fill ?? surface,
        gradient: gradient,
        border: Border.all(color: border ?? line),
        borderRadius: BorderRadius.circular(radius),
        boxShadow: isDark ? null : cardShadow,
      );

  TextStyle _text(
    double size, {
    Color? color,
    FontWeight weight = FontWeight.w400,
    double height = 1.4,
    double tracking = 0,
  }) => RewardsTokens.text(
    size,
    color: color ?? ink,
    weight: weight,
    height: height,
    letterSpacing: tracking,
  );

  TextStyle _heading(double size, double line) =>
      _text(size, weight: FontWeight.w600, height: line / size);
  TextStyle get pageTitle => _heading(19, 25).copyWith(letterSpacing: -.3);
  TextStyle get sectionTitle => _heading(
    20,
    25,
  ).copyWith(letterSpacing: -.35, fontWeight: FontWeight.w700);
  TextStyle get milestoneName =>
      _heading(24, 29).copyWith(fontWeight: FontWeight.w700);
  TextStyle get count => _heading(13, 18).copyWith(
    color: inkSecondary,
    fontWeight: FontWeight.w600,
    fontFeatures: const [FontFeature.tabularFigures()],
  );
  TextStyle get milestoneLabel => _text(
    11,
    height: 16 / 11,
    weight: FontWeight.w700,
    tracking: 1.1,
    color: brand,
  );
  TextStyle get donationTitle => _heading(14, 19);
  TextStyle get venue => _text(13, height: 18 / 13);
  TextStyle get location => caption;
  TextStyle chipLabel(Color color) =>
      _text(12, height: 16 / 12, weight: FontWeight.w500, color: color);
  TextStyle get body => venue;
  TextStyle get mutedBody => _text(14, height: 20 / 14, color: inkSecondary);
  TextStyle get supporting => _text(13, height: 18 / 13, color: inkSecondary);
  TextStyle get journeyDate => _text(13, height: 18 / 13, color: inkSecondary);
  TextStyle get supportingTitle =>
      _heading(14, 20).copyWith(fontWeight: FontWeight.w500);
  TextStyle get caption => _text(12, height: 16 / 12, color: inkSecondary);
  TextStyle get awardTitle => sectionTitle;
  TextStyle get recognitionTitle => donationTitle;
  TextStyle get action => _heading(14, 20);
}
