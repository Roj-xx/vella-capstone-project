import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/services/learn_content_service.dart';
import 'package:vella_mobileapp/widgets/learn/learn_reading_library.dart';

Future<void> _openQuiz(
  WidgetTester tester,
  Future<int?> Function(dynamic) onComplete,
) async {
  await tester.pumpWidget(
    MaterialApp(
      home: Builder(
        builder: (context) => TextButton(
          onPressed: () => LearnReadingLibrary.openQuizForLesson(
            context,
            lessonId: 'lesson-components',
            onComplete: onComplete,
          ),
          child: const Text('open'),
        ),
      ),
    ),
  );
  await tester.tap(find.text('open'));
  await tester.pumpAndSettle();
}

void main() {
  tearDown(() => LearnContentService.current.value = const LearnContent());

  testWidgets('quiz-only web edit replaces the bundled questions', (
    tester,
  ) async {
    LearnContentService.current.value = const LearnContent(
      records: [
        {
          'id': 'lesson-components-quiz',
          'type': 'Quiz',
          'status': 'Published',
          'questions': [
            {
              'prompt': 'Distinctive web prompt?',
              'options': ['A', 'B'],
              'answer': 0,
              'explanation': 'Because.',
            },
          ],
        },
      ],
    );
    await _openQuiz(tester, (_) async => 10);
    expect(find.text('Distinctive web prompt?'), findsOneWidget);
    expect(find.text('Which component helps blood clot?'), findsNothing);
  });

  testWidgets('shows a save error when the XP could not be recorded', (
    tester,
  ) async {
    await _openQuiz(tester, (_) async => null);
    await tester.tap(find.text('Platelets'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Next question'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('To match different patient needs'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('See results'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Couldn\'t save your XP'), findsOneWidget);
  });
}
