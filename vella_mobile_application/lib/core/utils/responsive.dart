import 'dart:math' as math;

import 'package:flutter/widgets.dart';

extension ResponsiveBuildContext on BuildContext {
  Size get _screenSize => MediaQuery.sizeOf(this);

  double get screenWidth => _screenSize.width;

  double get screenHeight => _screenSize.height;

  /// Width percentage helper.
  double wp(double percent) => screenWidth * (percent / 100);

  /// Height percentage helper.
  double hp(double percent) => screenHeight * (percent / 100);

  /// Responsive size helper for padding, spacing, radii, icons, and heights.
  ///
  /// Uses a 390dp design baseline and clamps the multiplier so small phones do
  /// not become too cramped and larger phones/tablets do not inflate the UI too
  /// aggressively.
  double rs(double value) {
    final shortestSide = math.min(screenWidth, screenHeight);
    final scale = (shortestSide / 390).clamp(0.82, 1.0);
    return value * scale;
  }

  /// Responsive font helper. Slightly tighter clamp than [rs] to preserve the
  /// hierarchy while preventing text overflow on compact widths.
  double rf(double value) {
    final shortestSide = math.min(screenWidth, screenHeight);
    final scale = (shortestSide / 390).clamp(0.84, 1.0);
    return value * scale;
  }
}
