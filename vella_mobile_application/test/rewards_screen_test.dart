import 'dart:ui' show SemanticsRole;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/core/models/rewards_models.dart';
import 'package:vella_mobileapp/core/models/leaderboard.dart';
import 'package:vella_mobileapp/core/theme/app_colors.dart';
import 'package:vella_mobileapp/screens/gallooner_recognition_screen.dart';
import 'package:vella_mobileapp/screens/leaderboards_screen.dart';
import 'package:vella_mobileapp/screens/rewards_screen.dart';
import 'package:vella_mobileapp/services/leaderboard_service.dart';
import 'package:vella_mobileapp/widgets/levels/level_badge.dart';
import 'package:vella_mobileapp/widgets/rewards/badge_artwork.dart';
import 'package:vella_mobileapp/widgets/rewards/rewards_widgets.dart';
import 'package:vella_mobileapp/widgets/rewards/special_badges.dart';

void main() {
  Widget createTestWidget({
    TextScaler textScaler = TextScaler.noScaling,
    bool reduceMotion = false,
    Widget? child,
  }) {
    return MaterialApp(
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(
          context,
        ).copyWith(textScaler: textScaler, disableAnimations: reduceMotion),
        child: child!,
      ),
      home: child ?? const RewardsScreen(),
    );
  }

  final verticalScroll = find.byWidgetPredicate(
    (widget) =>
        widget is Scrollable && widget.axisDirection == AxisDirection.down,
  );
  final galloonerCue = find.descendant(
    of: find.byType(GalloonerCard),
    matching: find.byIcon(Icons.chevron_right_rounded),
  );

  void setViewport(WidgetTester tester, Size size) {
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = size;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
  }

  RewardsOverview previewOverview({int totalXp = 420, int donations = 5}) =>
      RewardsOverview.fromXp(
        totalXp: totalXp,
        verifiedCompletedDonations: donations,
        galloonerRequiredDonations: 8,
        galloonerStatus: 'In Progress',
        achievements: const [],
        recognitions: const [],
        leaderboard: const LeaderboardPreview(
          category: 'Overall XP',
          period: 'Monthly',
          rank: 0,
          totalParticipants: 0,
          xp: 0,
        ),
      );

  testWidgets(
    'Rewards renders immediately and places leaderboard below Gallooner',
    (tester) async {
      setViewport(tester, const Size(375, 812));
      await tester.pumpWidget(createTestWidget(reduceMotion: true));

      expect(
        tester.widget<Scaffold>(find.byType(Scaffold).first).backgroundColor,
        AppColors.background,
      );
      final levelSurface = tester.widget<Container>(
        find
            .descendant(
              of: find.byType(RewardsLevelTimeline),
              matching: find.byType(Container),
            )
            .first,
      );
      final levelDecoration = levelSurface.decoration as BoxDecoration;
      expect(levelDecoration.color, RewardsTokens.white);
      expect(levelDecoration.boxShadow, RewardsTokens.cardShadow);

      final galloonerSurface = tester.widget<DecoratedBox>(
        find
            .descendant(
              of: find.byType(GalloonerCard),
              matching: find.byType(DecoratedBox),
            )
            .first,
      );
      final galloonerDecoration = galloonerSurface.decoration as BoxDecoration;
      expect(galloonerDecoration.color, RewardsTokens.white);
      expect(galloonerDecoration.boxShadow, RewardsTokens.cardShadow);

      expect(find.text('Rewards'), findsOneWidget);
      expect(find.byKey(const Key('rewards-sections')), findsNothing);
      expect(find.byType(CircularProgressIndicator), findsNothing);
      expect(find.text('420'), findsOneWidget);
      expect(find.text('80 XP to Level 4'), findsOneWidget);
      expect(find.text('Your levels'), findsOneWidget);
      expect(find.text('Level 3 of 5'), findsOneWidget);
      expect(find.text('XP is never deducted'), findsOneWidget);
      expect(find.text('Gallooner'), findsOneWidget);
      expect(find.text('3 of 8 verified donations'), findsOneWidget);
      expect(find.text('In progress'), findsNothing);
      expect(find.text('MILESTONE'), findsOneWidget);
      expect(find.text('3 to go'), findsNothing);
      expect(find.text('Verified donations only, not XP.'), findsNothing);
      expect(find.text('Based on verified donations, not XP.'), findsOneWidget);
      expect(
        tester.getTopLeft(find.byType(RewardsSummaryCard)).dy,
        lessThan(tester.getTopLeft(find.byType(RewardsLevelTimeline)).dy),
      );
      expect(
        tester.getTopLeft(find.byType(RewardsLevelTimeline)).dy,
        lessThan(tester.getTopLeft(find.byType(GalloonerCard)).dy),
      );
      final leaderboard = find.byType(LeaderboardSection);
      await tester.scrollUntilVisible(
        leaderboard,
        120,
        scrollable: verticalScroll,
      );
      expect(leaderboard, findsOneWidget);
      expect(find.text('View all'), findsOneWidget);
      for (final period in ['Weekly', 'Monthly', 'All-Time']) {
        expect(find.text(period), findsNothing);
      }
      expect(find.text('Overall XP · Cumulative'), findsOneWidget);
      expect(
        tester.getTopLeft(find.byType(GalloonerCard)).dy,
        lessThan(tester.getTopLeft(leaderboard).dy),
      );
    },
  );

  testWidgets('Rewards reflows as a browser window is resized', (tester) async {
    setViewport(tester, const Size(1440, 1200));
    await tester.pumpWidget(createTestWidget(reduceMotion: true));

    final summary = find.byType(RewardsSummaryCard);
    final levels = find.byType(RewardsLevelTimeline);
    final milestone = find.byType(GalloonerCard);
    final leaderboard = find.byType(LeaderboardSection);
    final badges = find.byType(BadgesPreviewCard);
    final history = find.byType(PointsHistoryPreviewCard);
    final desktopSummary = tester.getRect(summary);
    final desktopLeaderboard = tester.getRect(leaderboard);

    expect(desktopSummary.top, desktopLeaderboard.top);
    expect(desktopSummary.right, lessThan(desktopLeaderboard.left));
    expect(desktopSummary.width, desktopLeaderboard.width);
    expect(desktopSummary.left, 1440 - desktopLeaderboard.right);
    expect(desktopSummary.width, greaterThan(500));
    expect(tester.getRect(levels).left, desktopSummary.left);
    expect(tester.getRect(milestone).left, desktopSummary.left);
    expect(tester.getRect(history).left, desktopSummary.left);
    expect(tester.getRect(badges).left, desktopLeaderboard.left);

    tester.view.physicalSize = const Size(820, 1200);
    await tester.pumpAndSettle();
    final tabletSummary = tester.getRect(summary);
    final tabletLeaderboard = tester.getRect(leaderboard);
    expect(tabletSummary.left, tabletLeaderboard.left);
    expect(tabletSummary.right, tabletLeaderboard.right);
    expect(tabletSummary.left, 820 - tabletSummary.right);
    expect(
      tabletLeaderboard.top,
      greaterThan(tester.getRect(milestone).bottom),
    );

    tester.view.physicalSize = const Size(375, 812);
    await tester.pumpAndSettle();
    expect(tester.getRect(summary).width, 375 - 2 * RewardsTokens.pageInset);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'Wide Rewards can scroll to every section with double text size',
    (tester) async {
      setViewport(tester, const Size(900, 640));
      await tester.pumpWidget(
        createTestWidget(
          reduceMotion: true,
          textScaler: TextScaler.linear(2),
          child: const RewardsScreen(showMilestone: true),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Gallooner').hitTestable(), findsOneWidget);
      expect(
        tester.getRect(find.byType(RewardsSummaryCard)).right,
        lessThan(tester.getRect(find.byType(LeaderboardSection)).left),
      );
      for (final target in [
        find.byKey(const Key('badges-see-all')),
        find.text('3 learning quizzes completed'),
      ]) {
        await tester.scrollUntilVisible(
          target,
          160,
          scrollable: verticalScroll,
        );
        await tester.pumpAndSettle();
        expect(target.hitTestable(), findsOneWidget);
      }
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('Wide Rewards builds below-fold sections as you scroll', (
    tester,
  ) async {
    setViewport(tester, const Size(900, 360));
    await tester.pumpWidget(createTestWidget());

    expect(find.byType(RewardsSummaryCard), findsOneWidget);
    expect(find.byType(LeaderboardSection), findsOneWidget);
    expect(find.byType(PointsHistoryPreviewCard), findsNothing);
    await tester.pumpAndSettle();
    expect(tester.hasRunningAnimations, isFalse);

    final entry = find.text('3 learning quizzes completed');
    await tester.scrollUntilVisible(entry, 160, scrollable: verticalScroll);
    await tester.pumpAndSettle();
    expect(entry.hitTestable(), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  for (final reducedMotion in [false, true]) {
    testWidgets('Rewards entrance honors reduced motion ($reducedMotion)', (
      tester,
    ) async {
      setViewport(tester, const Size(375, 812));
      await tester.pumpWidget(
        createTestWidget(
          reduceMotion: reducedMotion,
          child: Scaffold(
            body: Builder(
              builder: (context) => TextButton(
                onPressed: () => Navigator.of(context).push<void>(
                  PageRouteBuilder<void>(
                    transitionDuration: Duration.zero,
                    pageBuilder: (_, _, _) => const RewardsScreen(),
                  ),
                ),
                child: const Text('Open rewards'),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('Open rewards'));
      await tester.pump();

      final hero = find.byType(RewardsSummaryCard);
      final header = find.byType(RewardsHeader);
      final entrance = find.ancestor(of: hero, matching: find.byType(Opacity));
      final initialTop = tester.getTopLeft(hero).dy;
      final headerTop = tester.getTopLeft(header).dy;
      expect(tester.widget<Opacity>(entrance).opacity, reducedMotion ? 1 : .6);

      await tester.pump();
      await tester.pump(const Duration(milliseconds: 120));
      expect(
        tester.widget<Opacity>(entrance).opacity,
        reducedMotion ? equals(1) : inExclusiveRange(.6, 1),
      );

      await tester.pump(const Duration(milliseconds: 300));
      expect(tester.widget<Opacity>(entrance).opacity, 1);
      expect(
        initialTop - tester.getTopLeft(hero).dy,
        closeTo(reducedMotion ? 0 : 14, .01),
      );
      expect(tester.getTopLeft(header).dy, headerTop);
    });
  }

  testWidgets('View all ranks local mock scores and shares visibility', (
    tester,
  ) async {
    setViewport(tester, const Size(320, 640));
    final service = LeaderboardService();
    addTearDown(service.dispose);
    await tester.pumpWidget(
      createTestWidget(
        reduceMotion: true,
        textScaler: TextScaler.linear(2),
        child: RewardsScreen(leaderboardService: service),
      ),
    );
    final leaderboard = find.byType(LeaderboardSection);
    await tester.scrollUntilVisible(
      leaderboard,
      180,
      scrollable: verticalScroll,
    );
    final action = find.descendant(
      of: leaderboard,
      matching: find.text('View all'),
    );
    final previewJoin = find.descendant(
      of: leaderboard,
      matching: find.widgetWithText(TextButton, 'Join'),
    );
    await tester.ensureVisible(action);
    await tester.pumpAndSettle();
    expect(previewJoin, findsOneWidget);
    expect(find.byType(LeaderboardPodium), findsNothing);
    expect(find.text('SunnyDrop'), findsNothing);
    await tester.tap(action);
    await tester.pumpAndSettle();
    expect(tester.widget<Switch>(find.byType(Switch)).value, false);
    await tester.scrollUntilVisible(
      find.text('Join the leaderboard (optional)'),
      160,
      scrollable: find.descendant(
        of: find.byType(LeaderboardsScreen),
        matching: verticalScroll,
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byType(ImageFiltered), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();

    await tester.ensureVisible(previewJoin);
    await tester.pumpAndSettle();
    await tester.tap(previewJoin);
    await tester.pumpAndSettle();
    expect(service.results.visible, true);
    expect(previewJoin, findsNothing);
    expect(find.text('SunnyDrop'), findsOneWidget);
    expect(find.text('933 XP'), findsOneWidget);
    await tester.ensureVisible(action);
    await tester.pumpAndSettle();
    await tester.tap(action);
    await tester.pumpAndSettle();
    expect(find.byType(LeaderboardsScreen), findsOneWidget);
    expect(
      tester.widgetList<Scaffold>(find.byType(Scaffold)).last.backgroundColor,
      AppColors.background,
    );
    expect(tester.widget<Switch>(find.byType(Switch)).value, true);
    final podiumFinder = find.byType(LeaderboardPodium);
    await tester.scrollUntilVisible(
      podiumFinder,
      160,
      scrollable: find.descendant(
        of: find.byType(LeaderboardsScreen),
        matching: verticalScroll,
      ),
    );
    await tester.pumpAndSettle();
    Rect podiumStep(int rank) {
      final label = find.descendant(
        of: podiumFinder,
        matching: find.text('$rank'),
      );
      return tester.getRect(
        find.ancestor(of: label, matching: find.byType(Container)).first,
      );
    }

    final gold = podiumStep(1);
    final silver = podiumStep(2);
    final bronze = podiumStep(3);
    expect(silver.center.dx, lessThan(gold.center.dx));
    expect(bronze.center.dx, greaterThan(gold.center.dx));
    expect(gold.top, lessThan(silver.top));
    expect(silver.top, lessThan(bronze.top));
    expect(silver.bottom, closeTo(gold.bottom, .01));
    expect(bronze.bottom, closeTo(gold.bottom, .01));

    for (final period in ['Weekly', 'Monthly', 'All-Time']) {
      expect(find.text(period), findsNothing);
    }
    const expected = [
      (LeaderboardCategory.overallXp, 'SunnyDrop', 933, 'Ari_P', 12, 420),
      (LeaderboardCategory.bloodDonations, 'Maya_D', 11, 'Kai_R', 10, 3),
      (LeaderboardCategory.referrals, 'Nico_C', 27, 'Joel_M', 4, 10),
      (LeaderboardCategory.learning, 'Lena_V', 28, 'Tess_W', 16, 2),
    ];
    for (final (category, top, score, firstRow, ownRank, ownScore)
        in expected) {
      await tester.tap(find.text(category.label).last);
      await tester.pumpAndSettle();
      final leaderboardScroll = find
          .descendant(
            of: find.byType(LeaderboardsScreen),
            matching: verticalScroll,
          )
          .first;
      tester.state<ScrollableState>(leaderboardScroll).position.jumpTo(0);
      await tester.pumpAndSettle();
      await tester.scrollUntilVisible(
        podiumFinder,
        160,
        scrollable: leaderboardScroll,
      );
      await tester.pumpAndSettle();
      final podium = tester.widget<LeaderboardPodium>(podiumFinder);
      expect(podium.entries[1]?.displayName, top);
      expect(find.text('$score ${category.unit}'), findsOneWidget);
      final personalMarker = find.text('YOU');
      final personalCard = find
          .ancestor(of: personalMarker, matching: find.byType(Container))
          .first;
      expect(
        find.descendant(of: personalCard, matching: find.text('#$ownRank')),
        findsOneWidget,
      );
      expect(
        find.descendant(
          of: personalCard,
          matching: find.text('$ownScore ${category.unit}', findRichText: true),
        ),
        findsOneWidget,
      );
      final firstRowText = find.text(firstRow);
      await tester.scrollUntilVisible(
        firstRowText,
        160,
        scrollable: find.descendant(
          of: find.byType(LeaderboardsScreen),
          matching: verticalScroll,
        ),
      );
      await tester.pumpAndSettle();
      expect(firstRowText, findsOneWidget);
    }

    final seeAll = find.widgetWithText(OutlinedButton, 'See all');
    await tester.scrollUntilVisible(seeAll, 180, scrollable: verticalScroll);
    await tester.pumpAndSettle();
    expect(find.text('Nico_C'), findsOneWidget);
    expect(find.text('RedRiver27'), findsNothing);
    await tester.tap(seeAll);
    await tester.pumpAndSettle();

    final sheet = find.byType(BottomSheet);
    final sheetScroll = find.descendant(of: sheet, matching: verticalScroll);
    expect(find.text('Learning rankings'), findsOneWidget);
    expect(
      find.descendant(of: sheet, matching: find.text('Lena_V')),
      findsOneWidget,
    );
    final highlight = find.byKey(const ValueKey('leaderboard-current-user'));
    await tester.scrollUntilVisible(highlight, 180, scrollable: sheetScroll);
    expect(
      find.descendant(of: highlight, matching: find.text('Maria S.')),
      findsOneWidget,
    );
    await tester.tap(find.byTooltip('Close'));
    await tester.pumpAndSettle();
    expect(sheet, findsNothing);
    expect(seeAll, findsOneWidget);
    expect(highlight, findsNothing);

    final visibleLeaderboardScroll = find
        .descendant(
          of: find.byType(LeaderboardsScreen),
          matching: verticalScroll,
        )
        .first;
    tester.state<ScrollableState>(visibleLeaderboardScroll).position.jumpTo(0);
    await tester.pumpAndSettle();
    final visibilitySwitch = find.descendant(
      of: find.byType(LeaderboardsScreen),
      matching: find.byType(Switch),
    );
    expect(visibilitySwitch.hitTestable(), findsOneWidget);
    await tester.tap(visibilitySwitch);
    await tester.pumpAndSettle();
    expect(service.results.visible, false);
    expect(highlight, findsNothing);
    expect(seeAll, findsNothing);
    await tester.scrollUntilVisible(
      find.text('Join the leaderboard (optional)'),
      160,
      scrollable: visibleLeaderboardScroll,
    );
    await tester.pumpAndSettle();
    expect(find.byType(ImageFiltered), findsOneWidget);
    expect(find.text('Tess_W'), findsNothing);
    expect(find.text('YOU'), findsNothing);
    expect(find.text('Join the leaderboard (optional)'), findsOneWidget);

    await tester.pageBack();
    await tester.pumpAndSettle();
    final preview = tester.widget<LeaderboardSection>(leaderboard).leaderboard;
    expect(preview.topEntries.any((entry) => entry.isCurrentUser), false);
    expect(previewJoin, findsOneWidget);
    expect(find.byType(LeaderboardPodium), findsNothing);
    await tester.tap(action);
    await tester.pumpAndSettle();
    expect(tester.widget<Switch>(find.byType(Switch)).value, false);
    await tester.tap(find.text('Blood Donations').last);
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(
      find.text('Join the leaderboard (optional)'),
      160,
      scrollable: find.descendant(
        of: find.byType(LeaderboardsScreen),
        matching: verticalScroll,
      ),
    );
    await tester.pumpAndSettle();
    final join = find.widgetWithText(TextButton, 'Join');
    expect(find.byType(ImageFiltered), findsOneWidget);
    await tester.scrollUntilVisible(
      join,
      160,
      scrollable: find.descendant(
        of: find.byType(LeaderboardsScreen),
        matching: verticalScroll,
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(join);
    await tester.pumpAndSettle();
    expect(service.results.visible, true);
    final visibleScreenScroll = find
        .descendant(
          of: find.byType(LeaderboardsScreen),
          matching: verticalScroll,
        )
        .first;
    tester.state<ScrollableState>(visibleScreenScroll).position.jumpTo(0);
    await tester.pumpAndSettle();
    expect(tester.widget<Switch>(find.byType(Switch)).value, true);
    expect(find.byType(ImageFiltered), findsNothing);
    expect(join, findsNothing);
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(previewJoin, findsNothing);
    expect(find.text('933 XP'), findsOneWidget);
  });

  test('Mock standings use competition ranking for tied donor totals', () {
    final service = LeaderboardService();
    addTearDown(service.dispose);
    final rankings = service.results.categories[LeaderboardCategory.overallXp]!;
    expect(rankings.entries.take(6).map((entry) => entry.rank), [
      1,
      2,
      3,
      4,
      4,
      6,
    ]);
  });

  testWidgets('Leaderboard preview plays the center halo once', (tester) async {
    setViewport(tester, const Size(390, 760));
    final preview = Scaffold(
      body: SingleChildScrollView(
        child: Column(
          children: [
            LeaderboardSection(
              leaderboard: const LeaderboardPreview(
                category: 'Overall XP',
                period: 'Monthly',
                rank: 1,
                totalParticipants: 3,
                xp: 100,
                topEntries: [
                  LeaderboardEntry(
                    rank: 1,
                    displayName: 'Ana',
                    score: 100,
                    isCurrentUser: true,
                  ),
                  LeaderboardEntry(rank: 2, displayName: 'Bea', score: 80),
                  LeaderboardEntry(rank: 3, displayName: 'Carlos', score: 60),
                ],
              ),
              onViewAll: () {},
            ),
            const SizedBox(height: 1000),
          ],
        ),
      ),
    );
    Finder rise(int rank) =>
        find.byKey(ValueKey('leaderboard-podium-rise-$rank'));
    final shine = find.byKey(const ValueKey('leaderboard-podium-shine'));
    final firstRipple = find.byKey(
      const ValueKey('leaderboard-rank-one-ripple-0.08'),
    );
    final secondRipple = find.byKey(
      const ValueKey('leaderboard-rank-one-ripple-0.3'),
    );
    Offset position(Finder finder) =>
        tester.widget<SlideTransition>(finder).position.value;
    double scale(Finder finder) =>
        tester.widget<ScaleTransition>(finder).scale.value;
    await tester.pumpWidget(createTestWidget(child: preview));
    expect(position(rise(1)).dy, greaterThan(0));
    expect(position(shine).dx, -1);
    expect(
      tester.getCenter(firstRipple).dx,
      closeTo(tester.getCenter(rise(1)).dx, .01),
    );
    final initialScale = scale(firstRipple);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 180));
    expect(position(rise(1)).dy, lessThan(position(rise(2)).dy));
    expect(position(rise(2)).dy, lessThan(position(rise(3)).dy));
    await tester.pump(const Duration(milliseconds: 120));
    expect(scale(firstRipple), greaterThan(initialScale));
    expect(scale(secondRipple), initialScale);
    await tester.pump(const Duration(milliseconds: 310));
    expect(position(shine).dx, inExclusiveRange(-1, 1));
    await tester.pump(const Duration(milliseconds: 2090));
    expect(position(rise(3)), Offset.zero);
    expect(position(shine).dx, 1);
    expect(scale(firstRipple), 1);
    expect(tester.hasRunningAnimations, isFalse);

    final scroll = tester.state<ScrollableState>(verticalScroll).position;
    scroll.jumpTo(500);
    await tester.pump();
    scroll.jumpTo(0);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(scale(firstRipple), 1);
    expect(tester.hasRunningAnimations, isFalse);

    await tester.pumpWidget(
      createTestWidget(child: preview, reduceMotion: true),
    );
    expect(rise(1), findsNothing);
    expect(shine, findsNothing);
    expect(firstRipple, findsNothing);
    expect(find.text('Ana · You'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Badge and points samples render', (tester) async {
    setViewport(tester, const Size(320, 640));
    await tester.pumpWidget(
      createTestWidget(reduceMotion: true, textScaler: TextScaler.linear(2)),
    );
    await tester.pumpAndSettle();
    expect(find.text('Elena R.'), findsNothing);
    expect(find.text('653 XP'), findsNothing);
    for (final label in [
      'Next: Silver · 2 more verified donations',
      'Points history',
      '+155 XP earned',
      'Donations 65%',
      'Referrals 16%',
      'Quizzes 19%',
      '1 pending verification',
      '1 waiting for first donation',
      '3 learning quizzes completed',
    ]) {
      final text = find.text(label, findRichText: true);
      await tester.scrollUntilVisible(text, 180, scrollable: verticalScroll);
      expect(text, findsOneWidget);
    }

    final messenger = tester.binding.defaultBinaryMessenger;
    const shareChannel = MethodChannel('dev.fluttercommunity.plus/share');
    String? copiedCode;
    String? sharedCode;
    messenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
      if (call.method == 'Clipboard.setData') {
        copiedCode = (call.arguments as Map)['text'] as String;
      }
      return null;
    });
    messenger.setMockMethodCallHandler(shareChannel, (call) async {
      expect(call.method, 'share');
      sharedCode = (call.arguments as Map)['text'] as String;
      return 'shared';
    });
    addTearDown(() {
      messenger.setMockMethodCallHandler(SystemChannels.platform, null);
      messenger.setMockMethodCallHandler(shareChannel, null);
    });

    final details = find.byType(PointsHistorySection);
    final back = find.widgetWithText(TextButton, 'Points history');
    for (final (title, xp, hasPending, activities) in [
      (
        'Donations',
        100,
        true,
        ['Blood donation verified', 'Responded to request'],
      ),
      ('Referrals', 25, true, ['Referral completed', 'Ana registered']),
      (
        'Quizzes',
        30,
        false,
        ['Blood types and safety', 'Pre-donation tips', 'Who can donate'],
      ),
    ]) {
      final card = find.descendant(
        of: find.byType(PointsHistoryPreviewCard),
        matching: find.text(title),
      );
      await tester.ensureVisible(card);
      await tester.pumpAndSettle();
      await tester.tap(card);
      await tester.pumpAndSettle();

      expect(
        tester.widgetList<Scaffold>(find.byType(Scaffold)).last.backgroundColor,
        AppColors.background,
      );
      expect(details, findsOneWidget);
      expect(find.text('+$xp XP this month'), findsOneWidget);
      expect(find.text('Pending'), hasPending ? findsOneWidget : findsNothing);
      for (final activity in activities) {
        expect(find.text(activity), findsOneWidget);
      }
      if (title == 'Referrals') {
        final detailsScroll = find.descendant(
          of: details,
          matching: verticalScroll,
        );
        final referralGoal = find.text(
          '1 of 10 referrals to your Bronze badge',
        );
        await tester.scrollUntilVisible(
          referralGoal,
          160,
          scrollable: detailsScroll,
        );
        await tester.pumpAndSettle();
        expect(referralGoal, findsOneWidget);
        final copyCode = find.byTooltip('Copy referral code');
        await tester.scrollUntilVisible(
          copyCode,
          160,
          scrollable: detailsScroll,
        );
        await tester.pumpAndSettle();
        await tester.tap(copyCode);
        await tester.pumpAndSettle();
        expect(copiedCode, 'MARIA-VELLA');
        expect(find.text('Referral code copied'), findsOneWidget);
        final shareCode = find.text('Share code');
        await tester.scrollUntilVisible(
          shareCode,
          160,
          scrollable: detailsScroll,
        );
        await tester.pumpAndSettle();
        await tester.tap(shareCode);
        await tester.pumpAndSettle();
        expect(sharedCode, 'MARIA-VELLA');
        tester.state<ScrollableState>(detailsScroll.first).position.jumpTo(0);
        await tester.pumpAndSettle();
      }
      await tester.pumpAndSettle();
      await tester.tap(back);
      await tester.pumpAndSettle();
      expect(details, findsNothing);
      expect(card.hitTestable(), findsOneWidget);
    }
  });

  testWidgets(
    'Rewards opens Gallooner and Levels and back returns to the caller',
    (tester) async {
      setViewport(tester, const Size(390, 740));
      await tester.pumpWidget(
        createTestWidget(
          reduceMotion: true,
          child: Scaffold(
            body: Builder(
              builder: (context) => TextButton(
                onPressed: () => Navigator.of(context).push<void>(
                  MaterialPageRoute(builder: (_) => const RewardsScreen()),
                ),
                child: const Text('Open rewards'),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('Open rewards'));
      await tester.pumpAndSettle();
      expect(find.byKey(const Key('levels-see-all')), findsOneWidget);
      expect(find.byTooltip('Rewards collection'), findsNothing);
      expect(find.byType(RefreshIndicator), findsNothing);

      final galloonerTitle = find.text('Gallooner');
      await tester.ensureVisible(galloonerTitle);
      await tester.pumpAndSettle();
      await tester.tap(galloonerTitle);
      await tester.pumpAndSettle();
      expect(find.byType(GalloonerRecognitionScreen), findsOneWidget);
      expect(
        tester.widgetList<Scaffold>(find.byType(Scaffold)).last.backgroundColor,
        AppColors.background,
      );
      expect(find.text('Gallooner Recognition'), findsOneWidget);
      expect(find.text('3 of 8 verified donations'), findsOneWidget);
      await tester.tap(find.byTooltip('Back'));
      await tester.pumpAndSettle();

      expect(galloonerCue, findsOneWidget);
      await tester.ensureVisible(galloonerCue);
      await tester.pumpAndSettle();
      await tester.tap(galloonerCue);
      await tester.pumpAndSettle();
      expect(find.byType(GalloonerRecognitionScreen), findsOneWidget);
      await tester.tap(find.byTooltip('Back'));
      await tester.pumpAndSettle();
      expect(find.text('Rewards'), findsOneWidget);
      expect(find.byType(Dialog), findsNothing);
      expect(tester.takeException(), isNull);

      final levels = find.byKey(const Key('levels-see-all'));
      await tester.scrollUntilVisible(levels, -180, scrollable: verticalScroll);
      await tester.pumpAndSettle();
      await tester.tap(levels);
      await tester.pumpAndSettle();
      expect(find.text('Levels'), findsOneWidget);
      expect(
        tester.widgetList<Scaffold>(find.byType(Scaffold)).last.backgroundColor,
        AppColors.background,
      );

      await tester.tap(find.byTooltip('Back'));
      await tester.pumpAndSettle();
      expect(find.text('Rewards'), findsOneWidget);

      await tester.tap(find.byTooltip('Back'));
      await tester.pumpAndSettle();
      expect(find.text('Open rewards'), findsOneWidget);
    },
  );

  testWidgets(
    'Badges show individual progress and open the selected collection',
    (tester) async {
      setViewport(tester, const Size(375, 812));
      await tester.pumpWidget(createTestWidget());

      final preview = find.byType(BadgesPreviewCard);
      final viewAll = find.byKey(const Key('badges-see-all'));
      await tester.scrollUntilVisible(viewAll, 200, scrollable: verticalScroll);
      final badgesSurface = tester.widget<Container>(
        find.descendant(of: preview, matching: find.byType(Container)).first,
      );
      final badgesDecoration = badgesSurface.decoration as BoxDecoration;
      expect(badgesDecoration.color, RewardsTokens.white);
      expect(badgesDecoration.boxShadow, RewardsTokens.cardShadow);
      Finder inPreview(Finder matching) =>
          find.descendant(of: preview, matching: matching);

      for (final (title, count, next) in [
        (
          'Blood Donations',
          '3 of 5',
          'Next: Silver · 2 more verified donations',
        ),
        (
          'Successful Referrals',
          '10 of 25',
          'Next: Silver · 15 more validated referrals',
        ),
        (
          'Learning Quizzes',
          '2 of 5',
          'Next: Bronze · 3 more unique quizzes passed',
        ),
      ]) {
        expect(inPreview(find.text(title)), findsOneWidget);
        expect(inPreview(find.text(count)), findsOneWidget);
        expect(inPreview(find.text(next)), findsOneWidget);
      }
      expect(inPreview(find.text('Bronze · Earned')), findsNWidgets(2));
      expect(inPreview(find.text('Bronze · In progress')), findsOneWidget);
      expect(inPreview(find.byType(SvgPicture)), findsNWidgets(3));

      final special = inPreview(find.text('Special'));
      await tester.ensureVisible(special);
      await tester.pumpAndSettle();
      await tester.tap(special);
      await tester.pumpAndSettle();
      expect(inPreview(find.text('Campaign\n/ Event')), findsOneWidget);
      expect(inPreview(find.text('First-Time Donor')), findsOneWidget);
      expect(inPreview(find.text('Verified Donor')), findsOneWidget);
      expect(inPreview(find.text('New')), findsOneWidget);
      final featured = tester.widgetList<SvgPicture>(
        inPreview(find.byType(SvgPicture)),
      );
      expect(
        featured.map((icon) => (icon.bytesLoader as SvgAssetLoader).assetName),
        [
          'assets/images/badges/badge_special_campaign_event.svg',
          'assets/images/badges/badge_special_first_time_donor.svg',
          'assets/images/badges/badge_special_verified_donor.svg',
        ],
      );
      expect(inPreview(find.text('Blood Donations')), findsNothing);

      await tester.ensureVisible(viewAll);
      await tester.pumpAndSettle();
      await tester.tap(viewAll);
      await tester.pumpAndSettle();
      expect(find.byType(BadgesPreviewCard), findsNothing);
      expect(find.text('Your achievement collection'), findsOneWidget);
      expect(find.byType(SpecialBadgesCollection), findsOneWidget);
      expect(find.byType(BadgeEntrance), findsNWidgets(8));
      for (final kind in SpecialBadgeKind.values) {
        expect(find.text(kind.title), findsOneWidget);
      }
      expect(find.text('Earned · Mar 12'), findsNWidgets(3));
      expect(find.text('Awarded by MBD Team'), findsNWidgets(4));
      final first = tester.getTopLeft(find.text('First-Time Donor'));
      final verified = tester.getTopLeft(find.text('Verified Donor'));
      expect(verified.dy, first.dy);
      expect(verified.dx, greaterThan(first.dx));
      final collectionArt = tester.widgetList<SvgPicture>(
        find.byType(SvgPicture),
      );
      expect(
        collectionArt.map(
          (icon) => (icon.bytesLoader as SvgAssetLoader).assetName,
        ),
        [
          for (final name in [
            'first_time_donor',
            'verified_donor',
            'screened_and_ready',
            'lifeline_responder_locked',
            'first_referral_locked',
            'gallooner_locked',
            'campaign_event',
            'mbd_special_recognition_locked',
          ])
            'assets/images/badges/badge_special_$name.svg',
        ],
      );
      await tester.runAsync(() async {
        for (final kind in SpecialBadgeKind.values) {
          for (final suffix in ['', '_locked']) {
            final image = await vg.loadPicture(
              SvgAssetLoader(
                'assets/images/badges/badge_special_${kind.assetName}$suffix.svg',
              ),
              null,
            );
            image.picture.dispose();
          }
        }
      });
      final demo = find.text('Demo badge unlock');
      await tester.ensureVisible(demo);
      await tester.pumpAndSettle();
      await tester.tap(demo);
      await tester.pumpAndSettle();
      final dialog = find.byType(Dialog);
      expect(find.text('Special badge unlocked'), findsOneWidget);
      expect(
        find.descendant(of: dialog, matching: find.text('Lifeline Responder')),
        findsOneWidget,
      );
      final unlockedArt = tester.widget<SvgPicture>(
        find.descendant(of: dialog, matching: find.byType(SvgPicture)),
      );
      expect(
        (unlockedArt.bytesLoader as SvgAssetLoader).assetName,
        'assets/images/badges/badge_special_lifeline_responder.svg',
      );
      await tester.tap(find.text('View badge'));
      await tester.pumpAndSettle();
      expect(dialog, findsNothing);
      expect(find.text('Awarded by MBD Team'), findsNWidgets(3));
      expect(find.text('Lifeline Responder').hitTestable(), findsOneWidget);
      await tester.tap(find.text('Progressive'));
      await tester.pumpAndSettle();
      expect(find.byType(AchievementCard), findsWidgets);
      expect(find.text('3 of 5 verified donations'), findsOneWidget);
      await tester.tap(find.byTooltip('Back'));
      await tester.pumpAndSettle();
      expect(inPreview(find.text('Campaign\n/ Event')), findsOneWidget);

      final points = find.byType(PointsHistoryPreviewCard);
      await tester.scrollUntilVisible(points, 200, scrollable: verticalScroll);
      expect(points, findsOneWidget);
      expect(find.byType(AwardsPreviewRow), findsNothing);
      expect(find.byType(AchievementCard), findsNothing);
      expect(find.byType(RecognitionPreviewSection), findsNothing);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('Badge collection shows all tiers and previews a local unlock', (
    tester,
  ) async {
    final semantics = tester.ensureSemantics();
    await tester.pumpWidget(createTestWidget());

    final viewAll = find.byKey(const Key('badges-see-all'));
    await tester.scrollUntilVisible(viewAll, 220, scrollable: verticalScroll);
    await tester.pumpAndSettle();
    expect(find.byType(BadgeEntrance), findsNothing);
    await tester.tap(viewAll);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 16));
    expect(
      tester.widgetList<Scaffold>(find.byType(Scaffold)).last.backgroundColor,
      AppColors.background,
    );
    final entrances = find.byType(BadgeEntrance);
    expect(entrances, findsNWidgets(9));
    double scaleOf(Finder entrance) => tester
        .widget<ScaleTransition>(
          find.descendant(of: entrance, matching: find.byType(ScaleTransition)),
        )
        .scale
        .value;

    expect(scaleOf(entrances.first), .92);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 160));
    expect(scaleOf(entrances.first), greaterThan(scaleOf(entrances.at(1))));
    expect(scaleOf(entrances.at(1)), greaterThan(scaleOf(entrances.at(2))));
    await tester.pumpAndSettle();
    expect(scaleOf(entrances.first), 1);
    expect(scaleOf(entrances.last), .92);

    expect(find.byType(AchievementCard), findsNWidgets(3));
    final achievementCard = find.byType(AchievementCard).first;
    final achievementSurface = tester.widget<Container>(
      find
          .descendant(of: achievementCard, matching: find.byType(Container))
          .first,
    );
    expect(
      (achievementSurface.decoration as BoxDecoration).color,
      RewardsTokens.white,
    );
    expect(
      (achievementSurface.decoration as BoxDecoration).boxShadow,
      RewardsTokens.cardShadow,
    );
    expect(find.text('3 of 5 verified donations'), findsOneWidget);
    expect(find.text('10 of 25 validated referrals'), findsOneWidget);
    expect(find.text('2 of 5 unique quizzes passed'), findsOneWidget);
    expect(find.bySemanticsLabel('Bronze, earned Mar 12'), findsOneWidget);
    expect(
      find.bySemanticsLabel('Silver, in progress, 2 more to go'),
      findsOneWidget,
    );
    expect(find.bySemanticsLabel('Gold, locked, Requires 8'), findsOneWidget);
    final artwork = tester.widgetList<SvgPicture>(find.byType(SvgPicture));
    expect(
      artwork.map(
        (picture) => (picture.bytesLoader as SvgAssetLoader).assetName,
      ),
      unorderedEquals([
        for (final category in ['blood', 'referrals', 'quizzes'])
          for (final tier in AchievementTier.values)
            'assets/images/badges/badge_${category}_${tier.name}.svg',
      ]),
    );
    await tester.runAsync(() async {
      for (final picture in artwork) {
        final loaded = await vg.loadPicture(picture.bytesLoader, null);
        loaded.picture.dispose();
      }
    });

    await tester.ensureVisible(entrances.last);
    await tester.pumpAndSettle();
    expect(scaleOf(entrances.last), 1);

    final demo = find.text('Demo badge unlock');
    await tester.scrollUntilVisible(demo, 180, scrollable: verticalScroll);
    await tester.pumpAndSettle();
    final collectionScroll = tester
        .state<ScrollableState>(verticalScroll)
        .position;
    final demoOffset = collectionScroll.pixels;
    await tester.tap(demo);
    await tester.pump();
    final dialog = find.byType(Dialog);
    final badge = find.descendant(
      of: dialog,
      matching: find.byType(SvgPicture),
    );
    final dialogScale = tester.widget<ScaleTransition>(
      find.ancestor(of: dialog, matching: find.byType(ScaleTransition)).first,
    );
    expect(dialogScale.scale.value, lessThan(1));
    expect(
      find.descendant(
        of: dialog,
        matching: find.byType(TweenAnimationBuilder<double>),
      ),
      findsOneWidget,
    );
    final startingWidth = tester.getRect(badge).width;
    await tester.pump(const Duration(milliseconds: 250));
    expect(tester.getRect(badge).width, greaterThan(startingWidth));
    await tester.pumpAndSettle();
    expect(find.text('Silver badge unlocked'), findsOneWidget);
    expect(find.text('You reached 5 verified donations'), findsOneWidget);
    expect(
      (tester.widget<SvgPicture>(badge).bytesLoader as SvgAssetLoader)
          .assetName,
      'assets/images/badges/badge_blood_silver.svg',
    );
    await tester.tap(find.text('View badge'));
    await tester.pumpAndSettle();
    expect(dialog, findsNothing);
    expect(collectionScroll.pixels, lessThan(demoOffset));
    expect(find.text('5 of 8 verified donations'), findsOneWidget);
    expect(find.bySemanticsLabel('Bronze, earned Mar 12'), findsOneWidget);
    expect(
      find.bySemanticsLabel('Gold, in progress, 3 more to go'),
      findsOneWidget,
    );

    await tester.scrollUntilVisible(demo, 180, scrollable: verticalScroll);
    await tester.pumpAndSettle();
    await tester.tap(demo);
    await tester.pumpAndSettle();
    expect(find.text('Gold badge unlocked'), findsOneWidget);
    expect(find.text('You reached 8 verified donations'), findsOneWidget);
    expect(
      (tester.widget<SvgPicture>(badge).bytesLoader as SvgAssetLoader)
          .assetName,
      'assets/images/badges/badge_blood_gold.svg',
    );
    final continueOffset = collectionScroll.pixels;
    await tester.tap(find.text('Continue'));
    await tester.pumpAndSettle();
    expect(dialog, findsNothing);
    expect(collectionScroll.pixels, continueOffset);
    await tester.tap(find.byTooltip('Back'));
    await tester.pumpAndSettle();

    final preview = find.byType(BadgesPreviewCard);
    expect(
      find.descendant(of: preview, matching: find.text('3 of 5')),
      findsOneWidget,
    );
    semantics.dispose();
    expect(tester.takeException(), isNull);
  });

  testWidgets('Badge artwork stays still with reduced motion enabled', (
    tester,
  ) async {
    setViewport(tester, const Size(390, 760));
    await tester.pumpWidget(createTestWidget(reduceMotion: true));
    final viewAll = find.byKey(const Key('badges-see-all'));
    await tester.scrollUntilVisible(viewAll, 220, scrollable: verticalScroll);
    await tester.pumpAndSettle();
    await tester.tap(viewAll);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 16));

    final badges = find.byType(BadgeEntrance);
    expect(badges, findsNWidgets(9));
    final scales = tester.widgetList<ScaleTransition>(
      find.descendant(of: badges, matching: find.byType(ScaleTransition)),
    );
    expect(scales.map((transition) => transition.scale.value), everyElement(1));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
  });

  testWidgets('Badge collection scrolls on a compact screen', (tester) async {
    setViewport(tester, const Size(320, 640));
    await tester.pumpWidget(
      createTestWidget(textScaler: TextScaler.linear(2), reduceMotion: true),
    );

    final viewAll = find.byKey(const Key('badges-see-all'));
    await tester.scrollUntilVisible(viewAll, 220, scrollable: verticalScroll);
    await tester.pumpAndSettle();
    await tester.tap(viewAll);
    await tester.pumpAndSettle();

    final achievements = find.byType(AchievementCard);
    expect(achievements, findsNWidgets(3));
    final collectionScroll = find
        .descendant(of: find.byType(Scaffold).last, matching: verticalScroll)
        .first;
    final lastAchievementDetails = find.text('2 of 5 unique quizzes passed');
    await tester.scrollUntilVisible(
      lastAchievementDetails,
      200,
      scrollable: collectionScroll,
    );
    await tester.pumpAndSettle();
    expect(lastAchievementDetails.hitTestable(), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Overview fits a 320 px screen with double text scale', (
    tester,
  ) async {
    setViewport(tester, const Size(320, 640));
    await tester.pumpWidget(
      createTestWidget(textScaler: TextScaler.linear(2), reduceMotion: true),
    );
    await tester.pumpAndSettle();
    final lastPointsEntry = find.text('3 learning quizzes completed');
    await tester.scrollUntilVisible(
      lastPointsEntry,
      180,
      scrollable: verticalScroll,
    );
    final position = tester.state<ScrollableState>(verticalScroll).position;
    position.jumpTo(position.maxScrollExtent);
    await tester.pumpAndSettle();
    expect(lastPointsEntry.hitTestable(), findsOneWidget);
    expect(find.byType(ReferralPreviewCard), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'Level preview uses roadmap shields and shows unlock thresholds',
    (tester) async {
      setViewport(tester, const Size(320, 640));
      final semantics = tester.ensureSemantics();

      for (final (xp, level, description) in [
        (0, 1, 'Level 1 of 5.'),
        (420, 3, 'Level 3 of 5. Levels 1 and 2 completed.'),
        (1250, 5, 'Level 5 of 5. Levels 1 through 4 completed.'),
      ]) {
        await tester.pumpWidget(
          createTestWidget(
            textScaler: TextScaler.linear(2),
            child: Scaffold(
              body: RewardsLevelTimeline(
                overview: previewOverview(totalXp: xp),
              ),
            ),
          ),
        );

        expect(find.text('Level $level of 5'), findsOneWidget);
        expect(find.bySemanticsLabel(description), findsOneWidget);
        final badges = tester.widgetList<LevelBadge>(find.byType(LevelBadge));
        expect(badges.map((badge) => badge.label), ['1', '2', '3', '4', '5']);
        expect(badges.map((badge) => badge.state), [
          for (var number = 1; number < level; number++)
            LevelCardState.completed,
          LevelCardState.current,
          for (var number = level + 1; number <= 5; number++)
            LevelCardState.locked,
        ]);
        for (final label in [
          '0 XP',
          '100 XP',
          '250 XP',
          '500 XP',
          '1,000 XP',
        ]) {
          expect(find.text(label), findsOneWidget);
        }
        expect(find.text('420 XP'), findsNothing);
        expect(find.textContaining('Level 6'), findsNothing);
        expect(tester.takeException(), isNull);
      }
      semantics.dispose();
    },
  );

  testWidgets(
    'Gallooner shows the seal and donation progress and keeps its tap target',
    (tester) async {
      setViewport(tester, const Size(320, 640));
      final semantics = tester.ensureSemantics();
      var taps = 0;
      for (final (donations, status) in [
        (5, 'In progress'),
        (8, 'Eligible for validation'),
      ]) {
        await tester.pumpWidget(
          createTestWidget(
            textScaler: TextScaler.linear(2),
            child: Scaffold(
              body: SingleChildScrollView(
                child: GalloonerCard(
                  overview: previewOverview(donations: donations),
                  onTap: () => taps++,
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.text('Gallooner'), findsOneWidget);
        expect(find.text('$donations of 8 verified donations'), findsOneWidget);
        expect(find.text(status), findsNothing);
        expect(find.text('MILESTONE'), findsOneWidget);
        expect(find.text('3 to go'), findsNothing);
        expect(
          find.text('Based on verified donations, not XP.'),
          findsOneWidget,
        );
        expect(
          find.bySemanticsLabel(
            'Gallooner, $status, $donations of 8 verified donations. '
            'Based on verified donations, not XP. View details',
          ),
          findsOneWidget,
        );
        expect(galloonerCue, findsOneWidget);
        final card = find.byType(GalloonerCard);
        final seal = tester.widget<Image>(
          find.descendant(of: card, matching: find.byType(Image)),
        );
        expect(
          (seal.image as AssetImage).assetName,
          'assets/images/gallooner_seal.png',
        );
        expect(
          find.descendant(
            of: card,
            matching: find.byWidgetPredicate(
              (widget) =>
                  widget is Container &&
                  widget.decoration is BoxDecoration &&
                  (widget.decoration as BoxDecoration).gradient ==
                      RewardsTokens.galloonerProgressGradient,
            ),
          ),
          findsNWidgets(donations),
        );
        final previousTaps = taps;
        await tester.tap(find.text('Gallooner'));
        expect(taps, previousTaps + 1);
        await tester.tap(galloonerCue);
        expect(taps, previousTaps + 2);
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull);
      }
      expect(taps, 4);
      semantics.dispose();
    },
  );

  testWidgets('Gallooner seal and progress animate once into view', (
    tester,
  ) async {
    setViewport(tester, const Size(320, 640));
    await tester.pumpWidget(
      createTestWidget(
        child: Scaffold(
          body: SingleChildScrollView(
            child: GalloonerCard(overview: previewOverview()),
          ),
        ),
      ),
    );

    final card = find.byType(GalloonerCard);
    final filledSegments = find.descendant(
      of: card,
      matching: find.byWidgetPredicate(
        (widget) =>
            widget is Container &&
            widget.decoration is BoxDecoration &&
            (widget.decoration as BoxDecoration).gradient ==
                RewardsTokens.galloonerProgressGradient,
      ),
    );

    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(filledSegments.evaluate().length, greaterThan(0));
    expect(filledSegments.evaluate().length, lessThan(5));

    await tester.pump(const Duration(milliseconds: 600));
    expect(filledSegments, findsNWidgets(5));
    await tester.pump(const Duration(seconds: 2));
    expect(filledSegments, findsNWidgets(5));
    expect(tester.takeException(), isNull);
  });

  test('Segmented ring repaints only when donation counts change', () {
    const painter = SegmentedRingPainter(verified: 5, required: 8);
    expect(
      painter.shouldRepaint(
        const SegmentedRingPainter(verified: 5, required: 8),
      ),
      isFalse,
    );
    expect(
      painter.shouldRepaint(
        const SegmentedRingPainter(verified: 4, required: 8),
      ),
      isTrue,
    );
    expect(
      painter.shouldRepaint(
        const SegmentedRingPainter(verified: 5, required: 7),
      ),
      isTrue,
    );
  });

  testWidgets('RewardsSummaryCard displays Level 5 max-level state properly', (
    tester,
  ) async {
    const maxOverview = RewardsOverview(
      totalXp: 1250,
      currentLevel: 5,
      currentLevelStartXp: 1000,
      nextLevelXp: 1000,
      xpToNextLevel: 0,
      verifiedCompletedDonations: 8,
      galloonerRequiredDonations: 8,
      galloonerStatus: 'Achieved',
      achievements: [],
      recognitions: [],
      leaderboard: LeaderboardPreview(
        category: 'Overall XP',
        period: 'Monthly',
        rank: 1,
        totalParticipants: 86,
        xp: 1250,
      ),
    );

    await tester.pumpWidget(
      createTestWidget(
        reduceMotion: true,
        child: const Scaffold(body: RewardsSummaryCard(overview: maxOverview)),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('1,250'), findsOneWidget);
    expect(find.text('Maximum level reached (Level 5)'), findsOneWidget);
    // Must NOT show Level 6 or any next level calculation
    expect(find.textContaining('Level 6'), findsNothing);
  });

  testWidgets('Rewards banner counts up and stops at the real level progress', (
    tester,
  ) async {
    setViewport(tester, const Size(600, 640));
    final banner = Scaffold(
      body: ListView(
        children: [
          RewardsSummaryCard(overview: previewOverview()),
          const SizedBox(height: 1200),
        ],
      ),
    );
    await tester.pumpWidget(createTestWidget(child: banner));

    final bar = find.byWidgetPredicate(
      (widget) =>
          widget is Semantics &&
          widget.properties.label == 'Progress through current level',
    );
    final knob = find.descendant(
      of: bar,
      matching: find.byWidgetPredicate(
        (widget) =>
            widget is Container &&
            widget.decoration is BoxDecoration &&
            (widget.decoration as BoxDecoration).shape == BoxShape.circle,
      ),
    );
    final bounds = tester.getRect(bar);
    final semantics = tester.widget<Semantics>(bar).properties;
    expect(semantics.role, SemanticsRole.progressBar);
    expect(semantics.minValue, '0');
    expect(semantics.maxValue, '100');
    expect(semantics.value, '68%');
    expect(bounds.width, 400);
    expect(find.text('0'), findsOneWidget);
    expect(tester.getCenter(knob).dx, closeTo(bounds.left, .01));

    await tester.pump();
    await tester.pump(const Duration(milliseconds: 700));
    expect(find.text('0'), findsNothing);
    expect(find.text('420'), findsNothing);
    expect(
      tester.getCenter(knob).dx,
      inExclusiveRange(bounds.left, bounds.left + bounds.width * .68),
    );
    await tester.pump(const Duration(milliseconds: 700));
    expect(find.text('420'), findsOneWidget);
    expect(
      tester.getCenter(knob).dx,
      closeTo(bounds.left + bounds.width * .68, .01),
    );
    final sheen = find.descendant(
      of: bar,
      matching: find.byType(FractionalTranslation),
    );
    expect(sheen, findsNothing);
    await tester.pump(const Duration(milliseconds: 250));
    expect(sheen, findsOneWidget);
    await tester.pump();
    await tester.pump(const Duration(seconds: 3));
    expect(tester.hasRunningAnimations, isFalse);

    final scroll = tester.state<ScrollableState>(verticalScroll).position;
    scroll.jumpTo(900);
    await tester.pump();
    scroll.jumpTo(0);
    await tester.pump();
    expect(find.text('420'), findsOneWidget);
    expect(
      tester.getCenter(knob).dx,
      closeTo(bounds.left + bounds.width * .68, .01),
    );
  });

  testWidgets('Rewards banner clamps a negative XP goal to zero', (
    tester,
  ) async {
    const overview = RewardsOverview(
      totalXp: 420,
      currentLevel: 3,
      currentLevelStartXp: 250,
      nextLevelXp: 500,
      xpToNextLevel: -80,
      verifiedCompletedDonations: 0,
      galloonerRequiredDonations: 8,
      galloonerStatus: 'In progress',
      achievements: [],
      recognitions: [],
      leaderboard: LeaderboardPreview(
        category: 'Overall XP',
        period: 'Monthly',
        rank: 0,
        totalParticipants: 0,
        xp: 0,
      ),
    );
    await tester.pumpWidget(
      createTestWidget(
        reduceMotion: true,
        child: const Scaffold(body: RewardsSummaryCard(overview: overview)),
      ),
    );
    expect(find.text('0 XP to Level 4'), findsOneWidget);
    expect(find.text('420'), findsOneWidget);
  });

  test('XP thresholds and progress remain correct at level boundaries', () {
    for (final (xp, level, remaining, progress) in [
      (0, 1, 100, 0.0),
      (99, 1, 1, .99),
      (100, 2, 150, 0.0),
      (249, 2, 1, 149 / 150),
      (250, 3, 250, 0.0),
      (499, 3, 1, 249 / 250),
      (500, 4, 500, 0.0),
      (999, 4, 1, 499 / 500),
      (1000, 5, 0, 1.0),
      (1250, 5, 0, 1.0),
    ]) {
      final overview = RewardsOverview.fromXp(
        totalXp: xp,
        verifiedCompletedDonations: 0,
        galloonerRequiredDonations: 8,
        galloonerStatus: 'In Progress',
        achievements: const [],
        recognitions: const [],
        leaderboard: const LeaderboardPreview(
          category: 'Overall XP',
          period: 'Monthly',
          rank: 0,
          totalParticipants: 0,
          xp: 0,
        ),
      );
      expect(overview.currentLevel, level);
      expect(overview.xpToNextLevel, remaining);
      expect(overview.levelProgress, closeTo(progress, .00001));
      expect(overview.galloonerRemainingDonations, 8);
    }
  });
}
