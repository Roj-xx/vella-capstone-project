import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/core/models/level_roadmap.dart';
import 'package:vella_mobileapp/screens/levels_screen.dart';

void main() {
  Widget testApp({
    int totalXp = levelsPreviewXp,
    bool reducedMotion = false,
    double textScale = 1,
  }) => MaterialApp(
    builder: (context, child) => MediaQuery(
      data: MediaQuery.of(context).copyWith(
        disableAnimations: reducedMotion,
        textScaler: TextScaler.linear(textScale),
      ),
      child: child!,
    ),
    home: LevelsScreen(totalXp: totalXp),
  );

  final scrollable = find.byWidgetPredicate(
    (widget) =>
        widget is Scrollable && widget.axisDirection == AxisDirection.down,
  );

  void viewport(WidgetTester tester, Size size) {
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = size;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
  }

  test('Levels and progress use thresholds and support appended levels', () {
    final preview = RoadmapProgress(levelRoadmap, totalXp: 385);
    expect(preview.current.level, 3);
    expect(preview.next?.level, 4);
    expect(preview.progress, closeTo(.54, .0001));
    expect(preview.xpToNextLevel, 115);
    expect(RoadmapProgress(levelRoadmap, totalXp: 500).current.level, 4);
    expect(RoadmapProgress(levelRoadmap, totalXp: 1000).next, isNull);

    final extended = RoadmapProgress([
      ...levelRoadmap,
      const RoadmapLevel(level: 6, minXp: 2000, maxXp: null),
    ], totalXp: 23800);
    expect(extended.current.level, 6);
  });

  testWidgets('Levels previews five levels and opens the full roadmap', (
    tester,
  ) async {
    viewport(tester, const Size(390, 844));
    await tester.pumpWidget(testApp());
    await tester.pumpAndSettle();

    final current = find.text('You are here');
    final jump = find.byTooltip('Jump to current');
    expect(current.hitTestable(), findsOneWidget);
    expect(find.text('Your progress'), findsOneWidget);
    expect(find.text('Your levels'), findsOneWidget);
    expect(find.text('2 of 5 completed'), findsOneWidget);
    expect(find.text('385 XP'), findsOneWidget);
    expect(find.text('385 / 500 XP'), findsOneWidget);
    expect(find.text('115 XP to Level 4'), findsOneWidget);
    expect(jump, findsNothing);
    expect(find.text('Level 6'), findsNothing);

    expect(find.text('View all levels'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Locked level opens the proposed XP detail sheet', (
    tester,
  ) async {
    viewport(tester, const Size(390, 844));
    await tester.pumpWidget(testApp(reducedMotion: true));
    await tester.pumpAndSettle();

    await tester.tap(find.text('500 XP').hitTestable());
    await tester.pumpAndSettle();
    expect(find.text('You need 115 more XP'), findsOneWidget);
    expect(find.text('Verified donation'), findsOneWidget);
    expect(find.text('+100 XP'), findsOneWidget);
    expect(find.text('Successful referral'), findsOneWidget);
    expect(find.text('+25 XP'), findsOneWidget);
    expect(find.text('Passed quiz'), findsOneWidget);
    expect(find.text('+10 XP'), findsOneWidget);
    expect(
      find.text('XP values are proposed and subject to approval.'),
      findsOneWidget,
    );
  });

  testWidgets('Max level has no next level', (tester) async {
    viewport(tester, const Size(390, 844));
    await tester.pumpWidget(testApp(totalXp: 1505, reducedMotion: true));
    await tester.pumpAndSettle();
    expect(RoadmapProgress(levelRoadmap, totalXp: 1505).current.level, 5);
    expect(find.textContaining('Reached'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Small layout reaches the end without bottom navigation', (
    tester,
  ) async {
    viewport(tester, const Size(320, 640));
    await tester.pumpWidget(testApp(reducedMotion: true, textScale: 2));
    await tester.pumpAndSettle();

    final end = find.text('Level 5');
    await tester.scrollUntilVisible(end, 180, scrollable: scrollable);
    await tester.pumpAndSettle();
    expect(end.hitTestable(), findsWidgets);
    for (final tab in ['Hub', 'Rewards', 'Drives', 'Profile']) {
      expect(find.text(tab), findsNothing);
    }
    expect(tester.takeException(), isNull);
  });
}
