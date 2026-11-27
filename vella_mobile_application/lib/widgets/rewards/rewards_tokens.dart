import 'package:flutter/material.dart';

import '../../core/models/rewards_models.dart';

abstract final class RewardsTokens {
  static const fontFamily = 'GoogleSans';

  static const ivory = Color(0xFFFBF6F3);
  static const ink = Color(0xFF2A1418);
  static const muted = Color(0xFF6B6F80);
  static const hairline = Color(0xFFEFE5E3);
  static const chevron = Color(0xFFB8A9AD);
  static const crimson = Color(0xFFB5162F);
  static const crimsonBright = Color(0xFFC21A36);
  static const burgundy = Color(0xFF8F0F27);
  static const deep = Color(0xFF6A0A1E);
  static const wine = Color(0xFF5A0613);
  static const burgundyDark = Color(0xFF7A0A1E);
  static const gold = Color(0xFFE3A72F);
  static const goldLight = Color(0xFFF6C453);
  static const goldPale = Color(0xFFFFE9A8);
  static const goldDark = Color(0xFFB8801A);
  static const cream = Color(0xFFFFF7E2);
  static const creamEdge = Color(0xFFF3DFA6);
  static const creamChip = Color(0xFFFFF3D6);
  static const chipText = Color(0xFF8A5A00);
  static const pink = Color(0xFFFFE3E7);
  static const snapshotMascotGlow = Color(0x45FF6B81);
  static const lavender = Color(0xFFF1E8F5);
  static const purple = Color(0xFF6E5A8A);
  static const lockedFill = Color(0xFFF0EAEB);
  static const lockedInk = Color(0xFF9A9AA5);
  static const lockedNumberInk = Color(0xFF5F6475);
  static const track = Color(0xFFEFE6E7);
  static const levelStartXp = RewardsOverview.levelStarts;
  static const levelCardBorder = Color(0xFFF0E4E3);
  static const galloonerBorder = Color(0xFFF8EFEF);
  static const galloonerSealAsset = 'assets/images/gallooner_seal.png';
  static const galloonerCardRadius = BorderRadius.all(Radius.circular(24));
  static const galloonerLabel = Color(0xFF946B2D);
  static const galloonerRingTrack = Color(0xFFEADFC9);
  static const galloonerTrack = Color(0xFFF3EBDD);
  static const galloonerProgressHeight = 8.0;
  static const galloonerProgressSpacing = 6.0;
  static const white = Colors.white;
  static const cardBottom = Color(0xFFFFFCFA);
  static const historyTop = Color(0xFFFFF3F0);
  static const barHighlight = Color(0xFFFFD86B);
  static const darkCaption = Color(0xB3FFFFFF);
  static const heroCaption = Color(0xD9FFFFFF);
  static const darkPill = Color(0x1AFFFFFF);
  static const darkRow = Color(0x14FFFFFF);
  static const darkAvatarBorder = Color(0x66FFFFFF);
  static const darkRing = Color(0x0FFFFFFF);
  static const heroTrack = Color(0x2EFFFFFF);

  static const leaderboardPage = Color(0xFFFAF6F3);
  static const leaderboardDeepCrimson = Color(0xFF5E1020);
  static const leaderboardAccent = Color(0xFF8E1B2E);
  static const leaderboardInk = Color(0xFF2A1518);
  static const leaderboardMuted = Color(0xFF6F6360);
  static const leaderboardGold = Color(0xFFF2BC3F);
  static const leaderboardGoldInk = Color(0xFF8A5A00);
  static const leaderboardTrack = Color(0xFFF7F1EE);
  static const leaderboardHairline = Color(0xFFF0E8E4);
  static const leaderboardDivider = Color(0xFFF0E8E4);
  static const leaderboardSilverFill = Color(0xFFF1F4F8);
  static const leaderboardSoftPink = Color(0xFFFDF0F2);
  static const leaderboardAvatarRing = Color(0xFFE3D7DA);
  static const leaderboardAvatarInk = Color(0xFF5E1020);
  static const leaderboardYouBorder = Color(0xFFF0E8E4);
  static const leaderboardBronzeLight = Color(0xFFF2B27C);
  static const leaderboardBronzeDark = Color(0xFFB9683A);
  static const leaderboardSilverLight = Color(0xFFF1F4F8);
  static const leaderboardSilverDark = Color(0xFFAEB8C6);
  static const leaderboardGoldLight = Color(0xFFFFE08A);
  static const leaderboardGoldDark = Color(0xFFD9A426);
  static const leaderboardSilverInk = Color(0xFF3C4652);
  static const leaderboardGoldPodiumInk = Color(0xFF5A3A00);
  static const leaderboardBronzeInk = Color(0xFF1A0D0F);
  static const leaderboardPageInset = 16.0;
  static const leaderboardPodiumGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [leaderboardAccent, leaderboardDeepCrimson],
  );
  static const leaderboardPodiumShadow = [
    BoxShadow(color: Color(0x2E8E1B2E), blurRadius: 24, offset: Offset(0, 8)),
  ];
  static const leaderboardCardShadow = [
    BoxShadow(color: Color(0x0A2A1518), blurRadius: 2, offset: Offset(0, 1)),
    BoxShadow(color: Color(0x0F2A1518), blurRadius: 24, offset: Offset(0, 8)),
  ];
  static const leaderboardGlassBorder = Color(0x1FFFFFFF);
  static const leaderboardPreviewAvatarBorder = Color(0xFFEED3D7);
  static const leaderboardPreviewPeriodGradient = LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [Color(0xFFFFEBAF), Color(0xFFF7CA63)],
  );
  static const leaderboardCrimsonGradient = leaderboardPodiumGradient;
  static const leaderboardSurfaceRadius = 20.0;

  static BoxDecoration leaderboardCard({
    double radius = leaderboardSurfaceRadius,
    Color fill = white,
    Color border = leaderboardHairline,
    bool elevated = true,
  }) => BoxDecoration(
    color: fill,
    border: Border.all(color: border),
    borderRadius: BorderRadius.circular(radius),
    boxShadow: elevated ? leaderboardCardShadow : null,
  );

  static const leaderboardFontFamily = 'PlusJakartaSans';

  static TextStyle leaderboardText(
    double size, {
    Color color = leaderboardInk,
    FontWeight weight = FontWeight.w600,
    double height = 1.25,
  }) => TextStyle(
    fontFamily: leaderboardFontFamily,
    fontSize: size,
    fontWeight: weight,
    fontVariations: [FontVariation('wght', weight.value.toDouble())],
    color: color,
    height: height,
  );

  static const bronzeLight = Color(0xFFF0B58A);
  static const bronzeDark = Color(0xFFA8622F);
  static const silverLight = Color(0xFFF2F5F9);
  static const silverDark = Color(0xFF8893A4);
  static const goldMedalDark = Color(0xFFD9931A);
  static const medalLockedFace = Color(0xFFEEE8E8);
  static const medalLockedRim = Color(0xFFE3DCDD);
  static const silverPodiumLight = Color(0xFFE6EAF2);
  static const silverPodiumDark = Color(0xFFAEB6C6);
  static const silverPodiumRing = Color(0xFFC9D0DA);
  static const silverPodiumInk = Color(0xFF5A6272);
  static const bronzePodiumLight = Color(0xFFF0B48A);
  static const bronzePodiumDark = Color(0xFFB8693A);
  static const bronzePodiumRing = Color(0xFFD9936A);
  static const bronzePodiumInk = Color(0xFF50200D);
  static const goldPodiumInk = Color(0xFF5A3A00);
  static const bloodBag = Color(0xFFC81E3A);
  static const ribbonLight = Color(0xFFC17986);
  static const ribbonDark = Color(0xFFAA6173);

  static const pageInset = 20.0;
  static const sectionGap = 28.0;
  static const bottomInset = 120.0;
  static const cardRadius = 22.0;
  static const heroRadius = 28.0;
  static const leaderboardRadius = 24.0;
  static const ticketRadius = 18.0;
  static const buttonRadius = 16.0;
  static const chipRadius = 14.0;
  static const tileRadius = 12.0;
  static const tapSize = 44.0;
  static const cardPadding = 16.0;

  static const cardGradient = LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [white, cardBottom],
  );
  static const goldGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [goldLight, goldMedalDark],
  );
  static const galloonerProgressGradient = LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [goldLight, goldMedalDark],
  );
  static const cardShadow = [
    BoxShadow(color: Color(0x0A2A1418), blurRadius: 2, offset: Offset(0, 1)),
    BoxShadow(color: Color(0x0F2A1418), blurRadius: 12, offset: Offset(0, 4)),
  ];
  static const galloonerCardDecoration = BoxDecoration(
    color: white,
    border: Border.fromBorderSide(BorderSide(color: galloonerBorder)),
    borderRadius: galloonerCardRadius,
    boxShadow: cardShadow,
  );
  static const galloonerShadow = <BoxShadow>[];
  static const headerButtonShadow = [
    BoxShadow(color: Color(0x0F2A1418), blurRadius: 2, offset: Offset(0, 1)),
  ];
  static const mascotShadow = [
    BoxShadow(color: Color(0x2E000000), blurRadius: 8, offset: Offset(0, 2)),
  ];
  static const knobShadow = [
    BoxShadow(color: Color(0x40000000), blurRadius: 3, offset: Offset(0, 1)),
  ];
  static const buttonShadow = [
    BoxShadow(color: Color(0x387A0A1E), blurRadius: 10, offset: Offset(0, 4)),
  ];
  static const youRowShadow = [
    BoxShadow(color: Color(0x1F000000), blurRadius: 6, offset: Offset(0, 2)),
  ];

  static BoxDecoration card({bool border = true}) => BoxDecoration(
    gradient: cardGradient,
    borderRadius: BorderRadius.circular(cardRadius),
    border: border ? Border.all(color: hairline) : null,
    boxShadow: cardShadow,
  );

  static TextStyle text(
    double size, {
    Color color = ink,
    FontWeight weight = FontWeight.w400,
    double height = 1.25,
    bool caps = false,
    double letterSpacing = 0,
  }) => TextStyle(
    fontFamily: fontFamily,
    fontSize: size,
    color: color,
    fontWeight: weight,
    letterSpacing: caps ? 1 : letterSpacing,
    height: height,
  );
}
