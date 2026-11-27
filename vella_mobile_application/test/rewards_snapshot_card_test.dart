import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/core/models/rewards_models.dart';
import 'package:vella_mobileapp/mocks/rewards_overview_mock.dart';
import 'package:vella_mobileapp/screens/rewards_screen.dart';
import 'package:vella_mobileapp/widgets/rewards/gallooner_card.dart';
import 'package:vella_mobileapp/widgets/rewards/rewards_progress_bar.dart';
import 'package:vella_mobileapp/widgets/rewards/rewards_snapshot_card.dart';
import 'package:vella_mobileapp/widgets/rewards/rewards_summary_card.dart';
import 'package:vella_mobileapp/widgets/rewards/rewards_tokens.dart';

Widget home(
  RewardsSnapshotData rewards, {
  bool reducedMotion = false,
  double textScale = 1,
  double precedingHeight = 0,
  bool showGallooner = true,
}) => MaterialApp(
  builder: (context, child) => MediaQuery(
    data: MediaQuery.of(context).copyWith(
      disableAnimations: reducedMotion,
      textScaler: TextScaler.linear(textScale),
    ),
    child: child!,
  ),
  home: Scaffold(
    body: Builder(
      builder: (context) {
        void openRewards() {
          Navigator.of(context).push<void>(
            MaterialPageRoute(
              builder: (_) => RewardsScreen(
                overview: rewards.toOverview(),
                galloonerRecognition: homeRewardsMockJourney(rewards),
              ),
            ),
          );
        }

        return SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            children: [
              SizedBox(height: precedingHeight),
              RewardsSnapshotCard(
                overview: rewards,
                onOpen: openRewards,
                showGallooner: showGallooner,
              ),
            ],
          ),
        );
      },
    ),
  ),
);

void main() {
  void setViewport(WidgetTester tester, Size size) {
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = size;
    addTearDown(tester.view.reset);
  }

  final card = find.byType(RewardsSnapshotCard);
  final bar = find.byType(RewardsProgressBar);
  final knob = find.descendant(
    of: bar,
    matching: find.byWidgetPredicate(
      (widget) =>
          widget is Container &&
          widget.decoration is BoxDecoration &&
          (widget.decoration as BoxDecoration).shape == BoxShape.circle,
    ),
  );
  final filled = find.descendant(
    of: find.byType(GalloonerDonationProgress),
    matching: find.byWidgetPredicate(
      (widget) =>
          widget is Container &&
          widget.decoration is BoxDecoration &&
          (widget.decoration as BoxDecoration).gradient ==
              RewardsTokens.galloonerProgressGradient,
    ),
  );

  test('the snapshot derives 68% progress from the local fixture', () {
    final rewards = homeRewardsOverview();
    expect(rewards, rewardsOverviewMock);
    expect(rewards.levelProgress, closeTo(.68, .0001));
    expect(rewards.milestone, (
      name: 'Gallooner',
      verifiedDonations: 3,
      targetDonations: 8,
    ));
  });

  testWidgets('the zero-donations fixture keeps XP progress visible', (
    tester,
  ) async {
    setViewport(tester, const Size(320, 640));
    await tester.pumpWidget(
      home(zeroDonationsRewardsOverviewMock, reducedMotion: true),
    );
    expect(find.text('420  XP'), findsOneWidget);
    expect(find.text('0 of 8 verified donations'), findsOneWidget);
    expect(
      tester.widget<RewardsProgressBar>(bar).progress,
      closeTo(.68, .0001),
    );
    expect(filled, findsNothing);
  });

  testWidgets('home Gallooner uses the detailed-view seal and progress style', (
    tester,
  ) async {
    setViewport(tester, const Size(390, 760));
    await tester.pumpWidget(home(homeRewardsOverview(), reducedMotion: true));

    final seal = tester.widget<Image>(
      find.descendant(of: card, matching: find.byType(Image)),
    );
    expect(
      seal.image,
      isA<AssetImage>().having(
        (asset) => asset.assetName,
        'asset name',
        RewardsTokens.galloonerSealAsset,
      ),
    );
    final progress = tester.widget<GalloonerDonationProgress>(
      find.descendant(
        of: card,
        matching: find.byType(GalloonerDonationProgress),
      ),
    );
    expect(progress.height, 8);
    expect(progress.spacing, 6);
  });

  testWidgets('Home can hide the Gallooner row without leaving a divider', (
    tester,
  ) async {
    setViewport(tester, const Size(320, 640));
    await tester.pumpWidget(
      home(
        homeRewardsOverview(),
        reducedMotion: true,
        textScale: 1.3,
        showGallooner: false,
      ),
    );

    expect(find.text('Level 3'), findsOneWidget);
    expect(find.text('420  XP'), findsOneWidget);
    expect(find.text('250 XP'), findsOneWidget);
    expect(find.text('500 XP'), findsOneWidget);
    expect(find.text('Gallooner'), findsNothing);
    expect(find.byType(GalloonerDonationProgress), findsNothing);
    expect(find.byType(Divider), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('the snapshot animates on first view and responds to a press', (
    tester,
  ) async {
    setViewport(tester, const Size(390, 760));
    final medal = find.ancestor(
      of: find.descendant(of: card, matching: find.byType(Image)),
      matching: find.byType(Opacity),
    );
    await tester.pumpWidget(home(homeRewardsOverview(), precedingHeight: 840));
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('0  XP'), findsOneWidget);
    expect(tester.widget<RewardsProgressBar>(bar).progress, 0);
    expect(filled, findsNothing);

    await tester.ensureVisible(card);
    await tester.pump();
    await tester.pump();
    expect(tester.widget<Opacity>(medal.first).opacity, lessThan(1));
    final initialKnob = tester.getCenter(knob).dx;
    await tester.pump(const Duration(milliseconds: 450));
    expect(find.text('0  XP'), findsNothing);
    expect(tester.getCenter(knob).dx, greaterThan(initialKnob));
    expect(
      find.descendant(of: bar, matching: find.byType(FractionalTranslation)),
      findsOneWidget,
    );
    expect(
      tester.widget<RewardsProgressBar>(bar).progress,
      inExclusiveRange(0, .68),
    );
    expect(filled, findsOneWidget);

    await tester.pump(const Duration(milliseconds: 400));
    expect(find.text('420  XP'), findsOneWidget);
    expect(tester.widget<Opacity>(medal.first).opacity, 1);
    expect(
      find.descendant(of: bar, matching: find.byType(FractionalTranslation)),
      findsNothing,
    );
    expect(
      tester.widget<RewardsProgressBar>(bar).progress,
      closeTo(.68, .0001),
    );
    expect(filled, findsNWidgets(3));
    await tester.pump(const Duration(seconds: 4));
    expect(
      find.descendant(of: bar, matching: find.byType(FractionalTranslation)),
      findsNothing,
    );

    final press = await tester.startGesture(
      tester.getCenter(find.text('Gallooner')),
    );
    await tester.pump(const Duration(milliseconds: 150));
    expect(
      tester
          .widget<AnimatedScale>(
            find.descendant(of: card, matching: find.byType(AnimatedScale)),
          )
          .scale,
      .98,
    );
    await press.cancel();
    await tester.pump();
    expect(
      tester
          .widget<AnimatedScale>(
            find.descendant(of: card, matching: find.byType(AnimatedScale)),
          )
          .scale,
      1,
    );
  });

  testWidgets('zero XP and max level render immediately with reduced motion', (
    tester,
  ) async {
    setViewport(tester, const Size(320, 640));
    await tester.pumpWidget(
      home(zeroXpRewardsOverviewMock, reducedMotion: true, textScale: 2),
    );
    expect(find.text('Level 1'), findsOneWidget);
    expect(find.text('0  XP'), findsOneWidget);
    expect(find.text('100 XP to Level 2'), findsOneWidget);
    expect(tester.widget<RewardsProgressBar>(bar).progress, 0);
    expect(filled, findsNothing);
    await tester.pumpWidget(
      home(maxLevelRewardsOverviewMock, reducedMotion: true, textScale: 2),
    );
    expect(find.text('Top level reached'), findsOneWidget);
    expect(tester.widget<RewardsProgressBar>(bar).progress, 1);
    expect(filled, findsNWidgets(8));
    expect(
      find.descendant(of: bar, matching: find.byType(FractionalTranslation)),
      findsNothing,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('only the bottom row opens the full Rewards screen at the top', (
    tester,
  ) async {
    setViewport(tester, const Size(320, 640));
    await tester.pumpWidget(
      home(homeRewardsOverview(), reducedMotion: true, textScale: 2),
    );
    final chevron = find.descendant(
      of: card,
      matching: find.byIcon(Icons.chevron_right_rounded),
    );
    final target = find.descendant(of: card, matching: find.byType(InkWell));
    expect(chevron, findsOneWidget);
    expect(target, findsOneWidget);
    expect(tester.getSize(target).height, greaterThanOrEqualTo(44));
    expect(tester.getRect(target).contains(tester.getCenter(chevron)), isTrue);
    await tester.tap(find.text('Level 3'));
    await tester.pump();
    expect(find.byType(RewardsScreen), findsNothing);

    await tester.tap(chevron);
    await tester.pumpAndSettle();
    expect(find.byType(RewardsScreen), findsOneWidget);
    expect(find.byType(RewardsSummaryCard).hitTestable(), findsOneWidget);
    expect(find.text('80 XP to Level 4'), findsOneWidget);
    final scrollable = find.descendant(
      of: find.byType(RewardsScreen),
      matching: find.byType(Scrollable),
    );
    expect(tester.state<ScrollableState>(scrollable).position.pixels, 0);
    final milestone = find.byType(GalloonerCard);
    await tester.scrollUntilVisible(milestone, 120, scrollable: scrollable);
    await tester.pumpAndSettle();
    expect(milestone.hitTestable(), findsOneWidget);
    expect(find.text('3 of 8 verified donations'), findsOneWidget);
    await tester.tap(milestone);
    await tester.pumpAndSettle();
    expect(find.text('Donation journey'), findsOneWidget);
    expect(find.text('Awaiting verification'), findsOneWidget);
    expect(find.text('Mogpog Blood Drive'), findsOneWidget);

    final unlock = find.text('Demo: unlock certificate');
    expect(unlock, findsOneWidget);
    expect(find.text('DEV ONLY'), findsOneWidget);
    await tester.ensureVisible(unlock);
    await tester.pumpAndSettle();
    await tester.tap(unlock);
    await tester.pumpAndSettle();
    expect(find.text('Download certificate'), findsOneWidget);
    expect(find.text('Reset demo'), findsOneWidget);
  });
}
