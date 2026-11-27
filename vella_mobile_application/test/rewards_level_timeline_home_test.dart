import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/core/models/rewards_models.dart';
import 'package:vella_mobileapp/mocks/rewards_overview_mock.dart';
import 'package:vella_mobileapp/widgets/rewards/rewards_level_timeline.dart';

void main() {
  testWidgets('Home timeline variant fits small screens and opens Levels', (
    tester,
  ) async {
    var opened = false;
    addTearDown(tester.view.reset);

    for (final (size, textScale) in [
      (const Size(320, 700), 1.3),
      (const Size(360, 800), 1.0),
    ]) {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = size;
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Center(
              child: MediaQuery(
                data: MediaQueryData(textScaler: TextScaler.linear(textScale)),
                child: SizedBox(
                  width: size.width - 40,
                  child: RewardsLevelTimeline(
                    overview: homeRewardsOverview().toOverview(),
                    showSectionHeader: false,
                    onTap: () => opened = true,
                  ),
                ),
              ),
            ),
          ),
        ),
      );

      expect(find.text('Level 3 of 5'), findsOneWidget);
      expect(find.text('Your levels'), findsNothing);
      expect(find.text('1,000 XP'), findsOneWidget);
      expect(
        find.byWidgetPredicate(
          (widget) =>
              widget is Semantics &&
              widget.properties.label == 'Level 3 of 5, 420 XP. Opens levels' &&
              widget.properties.button == true &&
              widget.properties.onTap != null,
        ),
        findsOneWidget,
      );
      expect(
        tester.getSize(find.byType(RewardsLevelTimeline)).height,
        greaterThanOrEqualTo(44),
      );
      expect(tester.takeException(), isNull);

      await tester.tap(find.byType(RewardsLevelTimeline));
      expect(opened, isTrue);
    }
  });

  testWidgets('Rewards timeline keeps its default section header', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: RewardsLevelTimeline(
            overview: homeRewardsOverview().toOverview(),
            onSeeAll: () {},
          ),
        ),
      ),
    );

    expect(find.text('Your levels'), findsOneWidget);
    expect(find.byKey(const Key('levels-see-all')), findsOneWidget);
  });
}
