import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/widgets/gallooner/gallooner_invitation_card.dart';

void main() {
  Map<String, dynamic> invitation(String status, {bool closed = false}) => {
    'event': {
      'id': 'evt1',
      'title': 'National Blood Donor Month Recognition',
      'startsAt': '2027-07-25T14:00:00',
      'venue': 'MPH Auditorium',
      'rsvpDeadline': '2027-07-18',
    },
    'rsvpStatus': status,
    'deadlinePassed': closed,
  };

  Future<List<String>> pump(
    WidgetTester tester,
    Map<String, dynamic> data,
  ) async {
    final answers = <String>[];
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SingleChildScrollView(
            child: GalloonerInvitationCard(
              invitation: data,
              onRespond: answers.add,
            ),
          ),
        ),
      ),
    );
    return answers;
  }

  testWidgets('shows the event and records Accept / Decline', (tester) async {
    final answers = await pump(tester, invitation('no_response'));
    expect(find.text('National Blood Donor Month Recognition'), findsOneWidget);
    expect(find.text('MPH Auditorium'), findsOneWidget);
    await tester.tap(find.text('Accept'));
    await tester.tap(find.text('Decline'));
    expect(answers, ['accepted', 'declined']);
  });

  testWidgets('an accepted invitation can still be changed to Decline', (
    tester,
  ) async {
    final answers = await pump(tester, invitation('accepted'));
    expect(find.textContaining('You accepted'), findsOneWidget);
    await tester.tap(find.text('Accept'));
    expect(answers, isEmpty);
    await tester.tap(find.text('Decline'));
    expect(answers, ['declined']);
  });

  testWidgets('after the deadline there are no buttons', (tester) async {
    await pump(tester, invitation('no_response', closed: true));
    expect(find.text('The reply period has ended.'), findsOneWidget);
    expect(find.text('Accept'), findsNothing);
  });
}
