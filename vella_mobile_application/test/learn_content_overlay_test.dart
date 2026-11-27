import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/services/learn_content_service.dart';
import 'package:vella_mobileapp/widgets/learn/learn_reading_library.dart';

void main() {
  tearDown(() => LearnContentService.current.value = const LearnContent());

  test('uses the bundled lessons when nothing is published yet', () {
    final titles = LearnReadingLibrary.debugLessonTitles();
    expect(titles, contains('What Is in Blood?'));
    expect(titles, contains('ABO and Rh Blood Groups'));
    expect(titles, hasLength(6));
  });

  test('applies edits, hides unpublished and adds new lessons', () {
    LearnContentService.current.value = const LearnContent(
      records: [
        {
          'id': 'lesson-components',
          'type': 'Lesson',
          'status': 'Published',
          'title': 'Inside Your Blood',
          'image': 'not-a-bundled-image.png',
        },
        {
          'id': 'web-new-lesson',
          'type': 'Lesson',
          'status': 'Published',
          'title': 'Donating After Travel',
        },
        {
          'id': 'web-new-quiz',
          'type': 'Quiz',
          'status': 'Published',
          'title': 'Not a lesson',
        },
      ],
      hiddenIds: {'lesson-blood-types'},
    );

    final titles = LearnReadingLibrary.debugLessonTitles();
    expect(titles.first, 'Inside Your Blood');
    expect(titles, isNot(contains('What Is in Blood?')));
    expect(titles, isNot(contains('ABO and Rh Blood Groups')));
    expect(titles, isNot(contains('Not a lesson')));
    expect(titles.last, 'Donating After Travel');
    expect(titles, hasLength(6));
  });
}
