import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
// ignore: depend_on_referenced_packages
import 'package:path_provider_platform_interface/path_provider_platform_interface.dart';
import 'package:vella_mobileapp/core/models/gallooner_recognition.dart';
import 'package:vella_mobileapp/screens/donation_screen.dart';
import 'package:vella_mobileapp/screens/gallooner_recognition_screen.dart';
import 'package:vella_mobileapp/services/user_session.dart';
import 'package:vella_mobileapp/widgets/gallooner/gallooner_awards.dart';
import 'package:vella_mobileapp/widgets/gallooner/gallooner_certificate.dart';
import 'package:vella_mobileapp/widgets/gallooner/gallooner_confetti.dart';
import 'package:vella_mobileapp/widgets/gallooner/gallooner_demo_control.dart';
import 'package:vella_mobileapp/widgets/gallooner/gallooner_donation_cta.dart';
import 'package:vella_mobileapp/widgets/gallooner/gallooner_hero.dart';
import 'package:vella_mobileapp/widgets/gallooner/gallooner_tiers.dart';
import 'package:vella_mobileapp/widgets/gallooner/gallooner_timeline.dart';
import 'package:vella_mobileapp/widgets/gallooner/gallooner_tokens.dart';
import 'package:vella_mobileapp/widgets/profile/donor_status.dart';
import 'package:vella_mobileapp/widgets/rewards/rewards_tokens.dart';

import 'support/rewards_fixtures.dart';

class _TestDownloads extends PathProviderPlatform {
  _TestDownloads(this.directory);

  final Directory directory;

  @override
  Future<String> getDownloadsPath() async => directory.path;
}

const _sampleDonor = VellaUser(
  name: 'Myren Joy N. Lawig',
  firstName: 'Myren Joy',
  middleName: 'N.',
  lastName: 'Lawig',
  imageUrl:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200',
  bloodType: 'B+',
  donationCount: 3,
  lastDonated: 'Feb. 15, 2026',
  isVerified: true,
  birthdate: '05/23/2005',
  gender: 'Female',
  mobileNumber: '09704787594',
  address: 'Laon, Mogpog, Marinduque',
  donorType: 'Regular',
  lastDonationDate: '02/15/2026',
  donorId: 'VL-2026-0001',
  region: 'Region IV-B (MIMAROPA)',
  province: 'Marinduque',
  municipality: 'Mogpog',
  barangay: 'Laon',
);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    final font = FontLoader(RewardsTokens.fontFamily);
    for (final weight in ['Regular', 'Medium', 'SemiBold']) {
      font.addFont(rootBundle.load('assets/fonts/GoogleSans_17pt-$weight.ttf'));
    }
    final certificateFont = FontLoader('Fraunces')
      ..addFont(rootBundle.load('assets/fonts/Fraunces-Variable.ttf'));
    await Future.wait([font.load(), certificateFont.load()]);
  });

  const footer =
      "Gallooner recognizes your verified donations. Donate only when you're medically "
      "eligible, because your health comes first. Recognition only, with no cash value.";
  const pendingNotice = 'Awaiting verification';

  Future<void> showRecognition(
    WidgetTester tester,
    GalloonerRecognition recognition, {
    Size size = const Size(390, 844),
    double textScale = 1,
    bool reduceMotion = false,
    bool showDemo = false,
    Brightness brightness = Brightness.light,
  }) async {
    tester.view.physicalSize = size;
    tester.view.devicePixelRatio = 1;
    tester.view.padding = const FakeViewPadding(top: 54, bottom: 24);
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(brightness: brightness),
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(
            textScaler: TextScaler.linear(textScale),
            disableAnimations: reduceMotion,
          ),
          child: child!,
        ),
        home: GalloonerRecognitionScreen(
          recognition: recognition,
          showDemo: showDemo,
        ),
      ),
    );
  }

  Future<void> see(WidgetTester tester, Finder target) async {
    await tester.scrollUntilVisible(
      target,
      180,
      scrollable: find.byType(Scrollable),
    );
    await tester.pumpAndSettle();
  }

  void expectHeader(WidgetTester tester) {
    final back = tester.getRect(find.byTooltip('Back'));
    expect(back.size, const Size.square(RewardsTokens.tapSize));
    expect(find.text('Gallooner Recognition'), findsOneWidget);
  }

  Finder filledSegments() => find.descendant(
    of: find.byType(GalloonerHeroCard),
    matching: find.byWidgetPredicate(
      (widget) =>
          widget is Container &&
          widget.decoration is BoxDecoration &&
          (widget.decoration as BoxDecoration).shape == BoxShape.rectangle &&
          (widget.decoration as BoxDecoration).gradient ==
              RewardsTokens.galloonerProgressGradient,
    ),
  );

  List<double> checkOpacities(WidgetTester tester) => tester
      .widgetList<FadeTransition>(
        find.descendant(
          of: find.byType(GalloonerTimelineRow),
          matching: find.byType(FadeTransition),
        ),
      )
      .map((check) => check.opacity.value)
      .toList();

  testWidgets('progress fills on open and checks reveal once in order', (
    tester,
  ) async {
    await showRecognition(
      tester,
      mockGallooner,
      size: const Size(390, 460),
    );
    expect(filledSegments(), findsNothing);
    expect(checkOpacities(tester), [0, 0, 0]);

    await tester.pump();
    await tester.pump(const Duration(milliseconds: 250));
    final partialFill = find.descendant(
      of: find.byType(SegmentedProgress),
      matching: find.byWidgetPredicate(
        (widget) =>
            widget is FractionallySizedBox &&
            widget.widthFactor! > 0 &&
            widget.widthFactor! < 1,
      ),
    );
    expect(partialFill, findsOneWidget);
    await tester.pump(const Duration(milliseconds: 650));
    expect(filledSegments(), findsNWidgets(3));
    expect(checkOpacities(tester), [0, 0, 0]);

    final firstDonation = find.text('1st Donation');
    await tester.ensureVisible(firstDonation);
    await tester.pump();
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 90));
    expect(checkOpacities(tester), [inExclusiveRange(0, 1), 0, 0]);
    await tester.pump(const Duration(milliseconds: 145));
    expect(checkOpacities(tester), [1, inExclusiveRange(0, 1), 0]);
    await tester.pumpAndSettle();
    expect(checkOpacities(tester), [1, 1, 1]);

    tester.state<ScrollableState>(find.byType(Scrollable)).position.jumpTo(0);
    await tester.pump();
    await tester.ensureVisible(firstDonation);
    await tester.pump();
    expect(checkOpacities(tester), [1, 1, 1]);
  });

  testWidgets(
    'shows only verified progress, the pending notice and a locked certificate',
    (tester) async {
      final semantics = tester.ensureSemantics();
      final recognition = mockGallooner;
      expect(
        mockOverview().verifiedCompletedDonations,
        recognition.verifiedCount,
      );
      await showRecognition(tester, recognition);
      expectHeader(tester);

      expect(
        tester.widget<Scaffold>(find.byType(Scaffold)).bottomNavigationBar,
        isNull,
      );
      expect(tester.getTopLeft(find.byTooltip('Back')).dy, greaterThan(54));
      final heroRect = tester.getRect(find.byType(GalloonerHeroCard));
      expect(
        find.descendant(
          of: find.byType(GalloonerHeroCard),
          matching: find.byWidgetPredicate(
            (widget) =>
                widget is DecoratedBox &&
                widget.decoration == RewardsTokens.galloonerCardDecoration,
          ),
        ),
        findsOneWidget,
      );
      final certificateRect = tester.getRect(find.byType(GalloonerAwardsPanel));
      final timelineRect = tester.getRect(find.byType(GalloonerTimelineCard));
      final tiersRect = tester.getRect(find.byType(GalloonerTiers));
      final ctaRect = tester.getRect(find.byType(GalloonerDonationCta));
      expect(tiersRect.top, greaterThan(heroRect.bottom));
      expect(certificateRect.top, greaterThan(tiersRect.bottom));
      expect(timelineRect.top, greaterThan(certificateRect.bottom));
      expect(ctaRect.top, greaterThan(timelineRect.bottom));
      expect(find.text('1 of 3 earned'), findsOneWidget);
      expect(find.text('2 more to go'), findsOneWidget);
      expect(
        find.descendant(
          of: find.byType(GalloonerTiers),
          matching: find.byWidgetPredicate(
            (widget) =>
                widget is ColoredBox &&
                widget.color == GalloonerTokens.light.brand,
          ),
        ),
        findsNothing,
      );
      expect(find.text('Next tier: Silver at 5 donations'), findsOneWidget);
      final certificatePreview = tester.getRect(find.byType(ImageFiltered));
      expect(certificatePreview.width, greaterThan(270));
      expect(certificatePreview.width, lessThanOrEqualTo(320));
      expect(
        certificatePreview.width / certificatePreview.height,
        closeTo(1.4, .01),
      );
      expect(find.byType(ImageFiltered), findsOneWidget);
      expect(find.text('3 of 8 verified donations'), findsOneWidget);
      final progress = find.descendant(
        of: find.byType(SegmentedProgress),
        matching: find.bySemanticsLabel('3 of 8 verified donations'),
      );
      expect(progress, findsOneWidget);
      final medalRect = tester.getRect(
        find.image(const AssetImage(RewardsTokens.galloonerSealAsset)),
      );
      final progressRect = tester.getRect(progress);
      expect(progressRect.top, greaterThan(medalRect.bottom));
      expect(
        progressRect.left,
        tester.getRect(find.byType(GalloonerHeroCard)).left + 20,
      );
      expect(progressRect.right, greaterThan(medalRect.right));
      expect(
        find.descendant(
          of: find.byType(GalloonerHeroCard),
          matching: find.image(
            const AssetImage(RewardsTokens.galloonerSealAsset),
          ),
        ),
        findsOneWidget,
      );
      expect(find.text('5 to go'), findsOneWidget);
      expect(filledSegments(), findsNothing);
      await tester.pumpAndSettle();
      expect(filledSegments(), findsNWidgets(3));

      await see(tester, find.text('8th Donation'));
      expect(find.byType(GalloonerTimelineRow), findsNWidgets(7));
      expect(find.text('3/8'), findsOneWidget);
      expect(find.text('Awaiting verification'), findsOneWidget);
      expect(find.text('Oct 10'), findsOneWidget);
      expect(find.text('MBD in MPH V'), findsOneWidget);
      expect(find.text('MPH · Boac'), findsOneWidget);
      expect(find.text('Verified'), findsNothing);
      expect(find.text('Awaiting'), findsNothing);
      expect(find.text('Pending'), findsNothing);
      expect(find.text('Locked'), findsNWidgets(4));
      expect(find.text('6th and 7th Donations'), findsOneWidget);
      expect(find.text('Bronze tier unlocked'), findsOneWidget);
      expect(find.text('Silver unlocks at 5 donations'), findsOneWidget);
      expect(find.text('Gold · Gallooner at 8 donations'), findsOneWidget);
      for (final (icon, count) in [
        (Icons.check_rounded, 3),
        (Icons.schedule_rounded, 1),
        (Icons.lock_outline_rounded, 3),
      ]) {
        final markers = find.descendant(
          of: find.byType(GalloonerTimelineRow),
          matching: find.byIcon(icon),
        );
        expect(markers, findsNWidgets(count));
        expect(
          tester.widgetList<Icon>(markers).map((icon) => icon.size),
          everyElement(13),
        );
      }
      semantics.dispose();

      expect(
        find.descendant(
          of: find.byType(GalloonerTimelineCard),
          matching: find.text(pendingNotice),
        ),
        findsOneWidget,
      );
      final awards = find.byType(GalloonerAwardsPanel);
      final lockedStatus = find.descendant(
        of: awards,
        matching: find.text('Locked'),
      );
      await see(tester, lockedStatus);
      expect(lockedStatus, findsOneWidget);
      expect(
        find.descendant(of: awards, matching: find.text('3 of 8 completed.')),
        findsNothing,
      );
      expect(
        find.descendant(
          of: awards,
          matching: find.text('5 more verified donations to unlock.'),
        ),
        findsNothing,
      );
      expect(
        find.descendant(of: awards, matching: find.byType(SegmentedProgress)),
        findsNothing,
      );
      expect(
        find.descendant(of: awards, matching: find.text('Unlock Certificate')),
        findsNothing,
      );
      expect(find.text('Demo: unlock certificate'), findsNothing);
      expect(find.text('Download PDF'), findsNothing);
      await see(tester, find.text(footer));
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'unlocks after all eight verified donations and opens the certificate preview',
    (tester) async {
      final recognition = GalloonerRecognition(
        donations: [
          for (var ordinal = 1; ordinal <= 8; ordinal++)
            DonationJourneyEntry(
              ordinal: ordinal,
              status: DonationJourneyStatus.verified,
              date: DateTime(2025, 3, ordinal),
            ),
        ],
        issuedAt: DateTime(2025, 3, 9),
        certificatePdfUri: Uri.parse('https://example.test/gallooner.pdf'),
        certificateId: 'VELLA-GAL-000042',
      );
      await showRecognition(tester, recognition, reduceMotion: true);
      final awards = find.byType(GalloonerAwardsPanel);
      final unlocked = find.descendant(
        of: awards,
        matching: find.text('Unlocked'),
      );
      expect(find.text('8 of 8 verified donations'), findsOneWidget);
      expect(unlocked, findsOneWidget);
      expect(find.text('MILESTONE'), findsOneWidget);
      expect(find.text('Gallooner reached'), findsOneWidget);
      expect(find.byType(ImageFiltered), findsNothing);
      expect(filledSegments(), findsNWidgets(8));
      expect(checkOpacities(tester), List.filled(8, 1.0));

      final view = find.byTooltip('View full size');
      await see(tester, find.text('8th Donation'));
      expect(find.text('8/8'), findsOneWidget);
      expect(find.text('Gold tier unlocked'), findsOneWidget);
      expect(find.text('Pending'), findsNothing);
      expect(find.text('Upcoming milestones'), findsNothing);
      await see(tester, view);
      expect(find.text(pendingNotice), findsNothing);
      expect(unlocked, findsOneWidget);
      expect(find.text('VELLA-GAL-000042'), findsOneWidget);
      expect(find.textContaining('Issued on Mar 9, 2025.'), findsOneWidget);
      expect(find.text('Download certificate'), findsOneWidget);
      await tester.tap(view);
      await tester.pumpAndSettle();
      final viewer = find.byType(InteractiveViewer);
      final paper = find.descendant(
        of: viewer,
        matching: find.byType(AspectRatio),
      );
      expect(viewer, findsOneWidget);
      expect(find.byType(BackdropFilter), findsOneWidget);
      expect(
        find.descendant(of: viewer, matching: find.text('CERTIFICATE')),
        findsOneWidget,
      );
      expect(
        find.descendant(
          of: find.byKey(const ValueKey('certificate-viewer')),
          matching: find.text('Download certificate'),
        ),
        findsNothing,
      );
      await tester.tapAt(tester.getCenter(paper));
      await tester.pump();
      expect(find.byType(BackdropFilter), findsOneWidget);
      expect(find.byTooltip('Close'), findsNothing);
      await tester.tapAt(const Offset(8, 400));
      await tester.pumpAndSettle();
      expect(find.byType(BackdropFilter), findsNothing);
      await see(tester, find.text(footer));
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('certificate viewer eases in and out smoothly', (tester) async {
    final recognition = GalloonerRecognition(
      donations: [
        for (var ordinal = 1; ordinal <= 8; ordinal++)
          DonationJourneyEntry(
            ordinal: ordinal,
            status: DonationJourneyStatus.verified,
            date: DateTime(2025, 3, ordinal),
          ),
      ],
      issuedAt: DateTime(2025, 3, 9),
    );
    await showRecognition(tester, recognition);
    await tester.pumpAndSettle();

    final view = find.byTooltip('View full size');
    await see(tester, view);
    await tester.tap(view);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 200));

    final viewer = find.byType(InteractiveViewer);
    final scaleTransition = find.ancestor(
      of: viewer,
      matching: find.byType(ScaleTransition),
    );
    expect(viewer, findsOneWidget);
    expect(scaleTransition, findsOneWidget);
    final openingScale = tester
        .widget<ScaleTransition>(scaleTransition)
        .scale
        .value;
    expect(openingScale, greaterThan(.94));
    expect(openingScale, lessThan(1));

    await tester.pumpAndSettle();
    expect(tester.widget<ScaleTransition>(scaleTransition).scale.value, 1);
    await tester.tapAt(const Offset(8, 400));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    expect(
      tester.widget<ScaleTransition>(scaleTransition).scale.value,
      lessThan(1),
    );
    await tester.pumpAndSettle();
    expect(find.byType(BackdropFilter), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'demo previews each eligibility state and scrolls to the journey',
    (tester) async {
      await showRecognition(
        tester,
        mockGallooner,
        showDemo: true,
      );
      await tester.pumpAndSettle();
      final demo = find.byType(GalloonerDemoControl);
      expect(find.text(pendingNotice), findsOneWidget);
      expect(find.text('Mar 5'), findsOneWidget);

      Future<void> selectEligibility(String label) async {
        await see(tester, demo);
        await tester.tap(find.text('Demo eligibility options'));
        await tester.pumpAndSettle();
        expect(find.text('PROTOTYPE ONLY'), findsOneWidget);
        await tester.tap(find.widgetWithText(ChoiceChip, label));
        await tester.pumpAndSettle();
      }

      await selectEligibility('Not yet eligible');
      expect(find.text('Find a blood drive'), findsNothing);
      expect(find.text('Mar 12'), findsWidgets);
      expect(find.text('See upcoming drives'), findsOneWidget);

      await selectEligibility('Eligible');
      expect(find.text("You're eligible to donate"), findsOneWidget);
      expect(
        find.text('Only donations verified by the MBD Team count.'),
        findsOneWidget,
      );
      final findDrive = find.text('Find a blood drive');
      await see(tester, findDrive);
      await tester.tap(findDrive);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 1300));
      expect(find.text('Donation Drives'), findsOneWidget);
      expect(
        tester.widget<DonationScreen>(find.byType(DonationScreen)).browseOnly,
        isTrue,
      );
      await tester.tap(find.byTooltip('Back'));
      await tester.pumpAndSettle();

      final history = find.text('View my donation history');
      await see(tester, history);
      await tester.tap(history);
      await tester.pumpAndSettle();
      expect(
        tester.getTopLeft(find.byType(GalloonerTimelineCard)).dy,
        closeTo(54, 1),
      );

      await selectEligibility('Pending');
      expect(find.text(pendingNotice), findsOneWidget);
      expect(find.text('See upcoming drives'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'a donor in recovery can browse upcoming drives from recognition',
    (tester) async {
      final session = UserSession();
      session.currentUser = _sampleDonor;
      session.donorStatus = DonorStatus.verifiedIneligible;
      addTearDown(session.clear);
      await showRecognition(
        tester,
        mockGallooner,
      );
      expect(find.text('Find a blood drive'), findsNothing);
      expect(find.text('Demo eligibility options'), findsNothing);
      expect(find.text('May 15'), findsOneWidget);
      final upcoming = find.text('See upcoming drives');
      await see(tester, upcoming);
      await tester.tap(upcoming);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 1300));
      expect(
        tester.widget<DonationScreen>(find.byType(DonationScreen)).browseOnly,
        isTrue,
      );
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'demo unlock animates the certificate and reset restores locked state',
    (tester) async {
      await showRecognition(
        tester,
        mockGallooner,
        showDemo: true,
      );
      await tester.pumpAndSettle();

      final unlock = find.text('Demo: unlock certificate');
      await see(tester, unlock);
      expect(unlock, findsOneWidget);
      expect(
        find.text('Preview only. Nothing is actually verified.'),
        findsOneWidget,
      );
      final button = find.ancestor(
        of: unlock,
        matching: find.byWidgetPredicate((widget) => widget is OutlinedButton),
      );
      expect(tester.getSize(button).height, greaterThanOrEqualTo(44));

      await tester.tap(unlock);
      await tester.pump(const Duration(milliseconds: 120));
      expect(find.byType(GalloonerConfettiBurst), findsNothing);
      expect(find.byType(GalloonerCertificate), findsNothing);
      expect(find.text('8/8'), findsOneWidget);
      expect(find.byType(GalloonerTimelineRow), findsNWidgets(8));
      expect(find.text('Awaiting verification'), findsNothing);

      await tester.pump(const Duration(milliseconds: 200));
      expect(find.byType(GalloonerConfettiBurst), findsOneWidget);
      expect(find.byType(GalloonerCertificate), findsOneWidget);
      expect(
        tester
            .widget<GalloonerCertificate>(find.byType(GalloonerCertificate))
            .animateShine,
        isTrue,
      );
      expect(
        find.descendant(
          of: find.byType(GalloonerCertificate),
          matching: find.byType(CustomPaint),
        ),
        findsNWidgets(3),
      );
      expect(find.byType(ImageFiltered), findsNothing);
      expect(
        find.descendant(
          of: find.byType(GalloonerAwardsPanel),
          matching: find.text('Unlocked'),
        ),
        findsOneWidget,
      );
      expect(
        find.text(
          'Congratulations! The MBD Team has authorized your certificate.',
        ),
        findsNothing,
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 700));
      expect(
        tester
            .widget<GalloonerCertificate>(find.byType(GalloonerCertificate))
            .animateShine,
        isFalse,
      );
      expect(
        find.descendant(
          of: find.byType(GalloonerCertificate),
          matching: find.byType(CustomPaint),
        ),
        findsNWidgets(2),
      );
      expect(
        find.text(
          'Congratulations! The MBD Team has authorized your certificate.',
        ),
        findsOneWidget,
      );
      await tester.pump(const Duration(milliseconds: 2400));
      expect(find.byType(GalloonerConfettiBurst), findsNothing);

      final reset = find.text('Reset demo');
      await see(tester, reset);
      await tester.tap(reset);
      await tester.pumpAndSettle();
      expect(find.text('3 of 8 verified donations'), findsOneWidget);
      expect(find.text('Locked'), findsNWidgets(4));
      expect(find.text('Awaiting verification'), findsOneWidget);
      expect(find.byType(ImageFiltered), findsOneWidget);
      expect(find.text('Demo: unlock certificate'), findsOneWidget);
      expect(
        find.text('Preview only. Nothing is actually verified.'),
        findsOneWidget,
      );
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('incoming verified recognition celebrates once when it unlocks', (
    tester,
  ) async {
    await showRecognition(
      tester,
      mockGallooner,
    );
    await tester.pumpAndSettle();
    final screen = find.byType(GalloonerRecognitionScreen);
    final originalState = tester.state(screen);
    final recognition = GalloonerRecognition(
      donations: [
        for (
          var ordinal = 1;
          ordinal <= GalloonerRecognition.requiredDonations;
          ordinal++
        )
          DonationJourneyEntry(
            ordinal: ordinal,
            status: DonationJourneyStatus.verified,
          ),
      ],
      issuedAt: DateTime(2027, 3, 12),
    );
    await showRecognition(tester, recognition);
    expect(tester.state(screen), same(originalState));
    expect(find.byType(GalloonerCertificate), findsNothing);

    await tester.pump(const Duration(milliseconds: 320));
    expect(find.byType(GalloonerCertificate), findsOneWidget);
    expect(find.byType(GalloonerConfettiBurst), findsOneWidget);
    await tester.pumpAndSettle();
    expect(find.byType(GalloonerConfettiBurst), findsNothing);

    await showRecognition(tester, recognition);
    await tester.pumpAndSettle();
    expect(find.byType(GalloonerCertificate), findsOneWidget);
    expect(find.byType(GalloonerConfettiBurst), findsNothing);
  });

  testWidgets('demo unlock respects reduced motion', (tester) async {
    await showRecognition(
      tester,
      mockGallooner,
      reduceMotion: true,
      showDemo: true,
    );
    await tester.pumpAndSettle();
    final unlock = find.text('Demo: unlock certificate');
    await see(tester, unlock);
    await tester.tap(unlock);
    await tester.pumpAndSettle();

    expect(find.byType(GalloonerConfettiBurst), findsNothing);
    expect(find.byType(GalloonerCertificate), findsOneWidget);
    expect(
      find.text(
        'Congratulations! The MBD Team has authorized your certificate.',
      ),
      findsOneWidget,
    );
    expect(find.text('Reset demo'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('demo unlock shows and exports the sample certificate', (
    tester,
  ) async {
    final directory = Directory.systemTemp.createTempSync('gallooner-test-');
    final originalProvider = PathProviderPlatform.instance;
    PathProviderPlatform.instance = _TestDownloads(directory);
    addTearDown(() {
      PathProviderPlatform.instance = originalProvider;
      directory.deleteSync(recursive: true);
    });
    await showRecognition(
      tester,
      mockGallooner,
      showDemo: true,
    );
    await tester.pumpAndSettle();
    final demoUnlock = find.text('Demo: unlock certificate');
    await see(tester, demoUnlock);
    await tester.tap(demoUnlock);
    await tester.pumpAndSettle();

    expect(filledSegments(), findsNWidgets(8));
    expect(find.text('Juan Dela Cruz'), findsOneWidget);
    expect(find.textContaining('Issued on Mar 12, 2027.'), findsOneWidget);
    expect(find.textContaining('VELLA-GAL-000123'), findsOneWidget);
    expect(find.text('Find a blood drive'), findsNothing);
    expect(
      find.text(
        'Thank you for giving. Eligible donors may continue to donate during future drives.',
      ),
      findsOneWidget,
    );

    final previewDownload = find.descendant(
      of: find.byType(GalloonerCertificate),
      matching: find.text('Download certificate'),
    );
    final file = File.fromUri(
      directory.uri.resolve('Vella-Gallooner-Certificate.png'),
    );

    Future<void> expectDownload(Finder download) async {
      await tester.runAsync(() async {
        if (file.existsSync()) file.deleteSync();
        await tester.tap(download);
        for (var attempt = 0; attempt < 60 && !file.existsSync(); attempt++) {
          await Future<void>.delayed(const Duration(milliseconds: 50));
        }
        expect(await file.length(), greaterThan(1000));
        expect((await file.readAsBytes()).take(8), [
          137,
          80,
          78,
          71,
          13,
          10,
          26,
          10,
        ]);
      });
      await tester.pumpAndSettle();
      expect(find.text('Certificate saved to your device'), findsOneWidget);
      await tester.pump(const Duration(seconds: 3));
      await tester.pumpAndSettle();
      expect(find.text('Certificate saved to your device'), findsNothing);
    }

    await see(tester, previewDownload);
    await expectDownload(previewDownload);
    final view = find.byTooltip('View full size');
    await see(tester, view);
    await tester.tap(view);
    await tester.pumpAndSettle();
    final viewer = find.byType(InteractiveViewer);
    final paper = find.descendant(
      of: viewer,
      matching: find.byType(AspectRatio),
    );
    final size = tester.getSize(paper);
    expect(size.aspectRatio, closeTo(1.4, .01));
    expect(size.width, 342);

    final center = tester.getCenter(paper);
    final left = await tester.startGesture(center - const Offset(24, 0));
    final right = await tester.startGesture(center + const Offset(24, 0));
    await left.moveBy(const Offset(-45, 0));
    await right.moveBy(const Offset(45, 0));
    await left.up();
    await right.up();
    await tester.pumpAndSettle();
    expect(tester.getRect(paper).width, greaterThan(size.width));
    expect(
      find.descendant(
        of: find.byKey(const ValueKey('certificate-viewer')),
        matching: find.text('Download certificate'),
      ),
      findsNothing,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('the full screen fits 320 px with double text size', (
    tester,
  ) async {
    await showRecognition(
      tester,
      mockGallooner,
      size: const Size(320, 640),
      textScale: 2,
    );
    await tester.pumpAndSettle();
    expectHeader(tester);
    await see(tester, find.text('Gold · Gallooner at 8 donations'));
    await see(tester, find.text('Certificate of Recognition'));
    await see(tester, find.text(footer));
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'white styling under a dark system theme fits at 320 px with 1.3× text',
    (tester) async {
      await showRecognition(
        tester,
        mockGallooner,
        size: const Size(320, 640),
        textScale: 1.3,
        brightness: Brightness.dark,
      );
      await tester.pumpAndSettle();
      final palette = GalloonerTokens.light;
      expect(
        tester.widget<Scaffold>(find.byType(Scaffold)).backgroundColor,
        palette.bg,
      );
      final count = tester
          .widget<Text>(find.text('3 of 8 verified donations'))
          .style!;
      expect(count.fontFamily, RewardsTokens.fontFamily);
      expect(count.fontSize, 13);
      expect(count.color, palette.inkSecondary);
      await see(tester, find.text('Certificate of Recognition'));
      await see(tester, find.text(footer));
      expect(tester.takeException(), isNull);
    },
  );
}
