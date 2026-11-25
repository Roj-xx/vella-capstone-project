import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/widgets/learn/learn_watch_carousel.dart';
import 'package:vella_mobileapp/widgets/learn/learn_youtube_video.dart';

void main() {
  testWidgets('swipes in both directions and advances after idle time', (
    tester,
  ) async {
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: LearnWatchCarousel(
            videos: [
              LearnVideoContent(title: 'First video', youtubeId: 'Q55LrC7vijM'),
              LearnVideoContent(
                title: 'Second video',
                youtubeId: 'FPo_x3WtqbQ',
              ),
              LearnVideoContent(title: 'Third video', youtubeId: '5ajsOHZsbeA'),
            ],
          ),
        ),
      ),
    );

    expect(find.text('First video'), findsOneWidget);
    await tester.drag(find.byType(PageView), const Offset(-200, 0));
    await tester.pumpAndSettle();
    expect(find.text('Second video'), findsOneWidget);

    await tester.drag(find.byType(PageView), const Offset(200, 0));
    await tester.pumpAndSettle();
    expect(find.text('First video'), findsOneWidget);

    await tester.pump(const Duration(milliseconds: 1200));
    await tester.pump(const Duration(seconds: 4));
    expect(find.text('Second video'), findsOneWidget);
    expect(find.textContaining(' / '), findsNothing);

    await tester.pumpWidget(const SizedBox.shrink());
  });
}
