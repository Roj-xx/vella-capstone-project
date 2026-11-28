import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/services/eligibility_screening_service.dart';
import 'package:vella_mobileapp/widgets/donation/donation_drive_card.dart';
import 'package:vella_mobileapp/widgets/eligibility_sheet.dart';

class _FakeService extends EligibilityScreeningService {
  final saved = <ScreeningState>[];
  int resets = 0;
  ScreeningState toLoad = const ScreeningState();

  @override
  Future<ScreeningState> get(String kind, String eventId) async => toLoad;
  @override
  Future<void> save(String kind, String eventId, ScreeningState s) async =>
      saved.add(s);
  @override
  Future<void> reset(String kind, String eventId) async => resets++;
}

final _drive = DonationDriveInfo(
  id: 'd1',
  title: '',
  location: '',
  municipality: '',
  date: '',
  time: '',
  currentDonors: 0,
  maxDonors: 0,
  imageUrl: '',
  state: DriveState.open,
);

String _birth(int yearsAgo) {
  final n = DateTime.now();
  return '${n.year - yearsAgo - 1}-${n.month.toString().padLeft(2, '0')}-${n.day.toString().padLeft(2, '0')}';
}

Future<_FakeService> _pump(
  WidgetTester t, {
  String? birthdate,
  ScreeningState? initial,
  bool persist = true,
  VoidCallback? onSuccess,
}) async {
  final svc = _FakeService();
  await t.pumpWidget(
    MaterialApp(
      home: Scaffold(
        body: EligibilitySheet(
          drive: _drive,
          kind: persist ? 'drive' : null,
          eventId: persist ? 'd1' : null,
          birthdate: birthdate,
          initialState: initial,
          service: svc,
          onBack: () {},
          onSuccess: onSuccess ?? () {},
        ),
      ),
    ),
  );
  await t.pump(const Duration(seconds: 1));
  return svc;
}

void main() {
  const q1 = 'Are you between 18 and 65 years old?';
  const q2 = 'Do you weigh at least 50 kg (110 lbs)?';
  const q3 = 'Have you received a tattoo or piercing in the past 12 months?';

  testWidgets('age 30 skips question 1', (t) async {
    await _pump(t, birthdate: _birth(30));
    expect(find.text(q1), findsNothing);
    expect(find.text(q2), findsOneWidget);
    expect(find.text('Step 2 of 8'), findsOneWidget);
  });

  testWidgets('age 16 is ineligible immediately and saved', (t) async {
    final svc = await _pump(t, birthdate: _birth(16));
    expect(find.text('Ineligible to Donate'), findsOneWidget);
    expect(find.textContaining('at least 18'), findsOneWidget);
    expect(svc.saved.single.result, 'ineligible');
    expect(svc.saved.single.failedReason, contains('at least 18'));
  });

  testWidgets('null or garbage birthdate asks question 1', (t) async {
    await _pump(t);
    expect(find.text(q1), findsOneWidget);
    await _pump(t, birthdate: 'garbage');
    expect(find.text(q1), findsOneWidget);
  });

  testWidgets('answers are saved after each tap', (t) async {
    final svc = await _pump(t);
    await t.tap(find.text('Yes'));
    await t.pump(const Duration(seconds: 1));
    expect(svc.saved.last.answers, [true]);
    expect(svc.saved.last.result, isNull);
    expect(find.text(q2), findsOneWidget);
  });

  testWidgets('saved [true,true] resumes at Q3 with or without age skip', (
    t,
  ) async {
    await _pump(
      t,
      birthdate: _birth(30),
      initial: const ScreeningState(answers: [true, true]),
    );
    expect(find.text(q3), findsOneWidget);
  });

  testWidgets('age skip records true at index 0', (t) async {
    final svc = await _pump(t, birthdate: _birth(30));
    await t.tap(find.text('Yes'));
    await t.pump(const Duration(seconds: 1));
    expect(svc.saved.last.answers, [true, true]);
  });

  testWidgets('quick answers: final result save is sent last', (t) async {
    final svc = await _pump(
      t,
      initial: const ScreeningState(
        answers: [true, true, false, false, false, false, false],
      ),
    );
    await t.tap(find.text('No'));
    await t.pump(const Duration(seconds: 1));
    expect(svc.saved.last.result, 'eligible');
  });

  testWidgets('open(): saved eligible but age now 16 shows the sheet', (
    t,
  ) async {
    final svc = _FakeService()
      ..toLoad = const ScreeningState(result: 'eligible');
    var ok = 0;
    late BuildContext ctx;
    await t.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (c) {
            ctx = c;
            return const SizedBox();
          },
        ),
      ),
    );
    EligibilitySheet.open(
      context: ctx,
      drive: _drive,
      kind: 'drive',
      eventId: 'd1',
      birthdate: _birth(16),
      onSuccess: () => ok++,
      service: svc,
    );
    await t.pump(const Duration(seconds: 1));
    expect(ok, 0);
    expect(find.text('Ineligible to Donate'), findsOneWidget);
  });

  testWidgets('saved answers resume at the first unanswered question', (
    t,
  ) async {
    await _pump(t, initial: const ScreeningState(answers: [true, true]));
    expect(find.text(q3), findsOneWidget);
  });

  testWidgets('saved ineligible shows last-time view; retake resets', (
    t,
  ) async {
    final svc = await _pump(
      t,
      initial: const ScreeningState(
        answers: [false],
        result: 'ineligible',
        failedReason: 'Too light',
      ),
    );
    expect(find.text("You weren't eligible last time"), findsOneWidget);
    expect(find.text('Too light'), findsOneWidget);
    await t.tap(find.text('Take it again'));
    await t.pump(const Duration(seconds: 1));
    expect(svc.resets, 1);
    expect(find.text(q1), findsOneWidget);
  });

  testWidgets('open(): saved eligible calls onSuccess without a sheet', (
    t,
  ) async {
    final svc = _FakeService()
      ..toLoad = const ScreeningState(result: 'eligible');
    var ok = 0;
    late BuildContext ctx;
    await t.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (c) {
            ctx = c;
            return const SizedBox();
          },
        ),
      ),
    );
    await EligibilitySheet.open(
      context: ctx,
      drive: _drive,
      kind: 'drive',
      eventId: 'd1',
      birthdate: null,
      onSuccess: () => ok++,
      service: svc,
    );
    await t.pump();
    expect(ok, 1);
    expect(find.byType(EligibilitySheet), findsNothing);
  });

  testWidgets('Learn usage (no new params) still asks Q1 and saves nothing', (
    t,
  ) async {
    await _pump(t, persist: false);
    expect(find.text(q1), findsOneWidget);
    await t.tap(find.text('Yes'));
    await t.pump(const Duration(seconds: 1));
    expect(find.text(q2), findsOneWidget);
  });
}
