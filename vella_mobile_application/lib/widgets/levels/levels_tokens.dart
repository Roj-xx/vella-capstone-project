import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../rewards/rewards_tokens.dart';

abstract final class LevelsTokens {
  static const background = AppColors.background;
  static const crimson = Color(0xFFA31535);
  static const burgundy = Color(0xFF7A0F28);
  static const goldText = Color(0xFFFFDC73);
  static const bannerSuffix = Color(0xB8FFFFFF);
  static const goldPale = Color(0xFFFFE8A1);
  static const chipInk = Color(0xFF6B4E00);
  static const ink = Color(0xFF2B0E16);
  static const muted = Color(0xFF6F6468);
  static const track = Color(0xFFF3C7D0);
  static const lockedText = Color(0xFF847074);
  static const cardBorder = Color(0xFFF0DDD7);
  static const activeTab = Color(0xFFFFE9ED);
  static const inactiveTab = Color(0xFFF3F2F4);
  static const white = Colors.white;

  static const side = 16.0;
  static const cardInset = 16.0;
  static const gap = 10.0;
  static const radius = 20.0;

  static const shadows = [
    BoxShadow(color: Color(0x122B0E16), blurRadius: 2, offset: Offset(0, 1)),
    BoxShadow(color: Color(0x192B0E16), blurRadius: 16, offset: Offset(0, 8)),
  ];
  static const bannerShadow = RewardsTokens.cardShadow;
  static const cardShadow = RewardsTokens.cardShadow;

  static const bannerGradient = LinearGradient(
    colors: [Color(0xFFA21A43), Color(0xFF750C28), Color(0xFF510B1D)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
  static const currentGradient = LinearGradient(
    colors: [Color(0xFFFFF0F2), Color(0xFFFDE5E9)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
  static const progressGradient = LinearGradient(
    colors: [Color(0xFFC30D42), Color(0xFF7A0D2A)],
  );

  static TextStyle text(
    double size, {
    Color color = ink,
    FontWeight weight = FontWeight.w400,
    bool caps = false,
    double height = 1.25,
  }) => RewardsTokens.text(
    size,
    color: color,
    weight: weight,
    caps: caps,
    height: height,
  );
}
