import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/screens/dashboard_screen.dart';
import 'package:vella_mobileapp/widgets/home/home_learn_overview.dart';
import 'package:vella_mobileapp/widgets/learn/learn_daily_insight.dart';
import 'package:vella_mobileapp/widgets/learn/learn_featured_topics.dart';
import 'package:vella_mobileapp/widgets/navigation/liquid_glass_navbar.dart';

void main() {
  testWidgets('Home Learn overview ends with Featured Topics and keeps peek', (
    tester,
  ) async {
    addTearDown(tester.view.reset);
    for (final (size, textScale) in [
      (const Size(320, 760), 1.3),
      (const Size(360, 820), 1.0),
    ]) {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = size;
      await tester.pumpWidget(
        MaterialApp(
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(
              context,
            ).copyWith(textScaler: TextScaler.linear(textScale)),
            child: child!,
          ),
          home: Scaffold(
            body: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: HomeLearnOverview(onOpenLearn: () {}),
            ),
          ),
        ),
      );

      expect(find.text('Featured Topics'), findsOneWidget);
      expect(find.byType(LearnDailyInsight), findsNothing);
      final carousel = find.descendant(
        of: find.byType(LearnFeaturedTopics),
        matching: find.byType(ListView),
      );
      expect(
        tester.widget<ListView>(carousel).scrollDirection,
        Axis.horizontal,
      );
      final topics = find.descendant(
        of: carousel,
        matching: find.byType(AnimatedScale),
      );
      final viewport = tester.getRect(carousel);
      final secondTopic = tester.getRect(topics.at(1));
      expect(secondTopic.left, lessThan(viewport.right));
      expect(secondTopic.right, greaterThan(viewport.right));
      expect(tester.takeException(), isNull);
    }
  });

  testWidgets('Home clearance counts the nav once and keeps a 20 dp margin', (
    tester,
  ) async {
    double? clearance;
    await tester.pumpWidget(
      MaterialApp(
        home: MediaQuery(
          data: const MediaQueryData(
            size: Size(375, 800),
            padding: EdgeInsets.only(bottom: LiquidGlassNavBar.layoutHeight),
            viewPadding: EdgeInsets.zero,
          ),
          child: Builder(
            builder: (context) {
              clearance = DashboardNavBar.clearance(context);
              return const SizedBox.shrink();
            },
          ),
        ),
      ),
    );

    expect(
      clearance,
      LiquidGlassNavBar.heightForWidth(375) +
          DashboardNavBar.extraBreathingRoom,
    );
  });
}
