import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/widgets/learn/learn_youtube_video.dart';
import 'package:youtube_player_iframe/youtube_player_iframe.dart';

void main() {
  test('accepts YouTube IDs and recognized video links', () {
    const id = 'M7lc1UVf-VE';
    for (final url in [
      'https://www.youtube.com/watch?v=$id',
      'https://youtu.be/$id?si=example',
      'https://www.youtube.com/shorts/$id',
      'https://www.youtube-nocookie.com/embed/$id',
    ]) {
      expect(LearnVideoContent(title: 'Fixture', youtubeUrl: url).videoId, id);
    }
    expect(
      const LearnVideoContent(title: 'Fixture', youtubeId: id).videoId,
      id,
    );
  });

  test('rejects non-YouTube and invalid links', () {
    for (final url in [
      'https://youtube.com.example.org/watch?v=M7lc1UVf-VE',
      'http://www.youtube.com/watch?v=M7lc1UVf-VE',
      'https://www.youtube.com/watch?v=short',
      'https://www.youtube.com/playlist?list=example',
    ]) {
      expect(
        LearnVideoContent(title: 'Fixture', youtubeUrl: url).videoId,
        isNull,
      );
    }
  });

  testWidgets('shows metadata and a thumbnail without starting the player', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: LearnYouTubeVideo(
            content: LearnVideoContent(
              title: 'Fixture title',
              youtubeId: 'M7lc1UVf-VE',
              duration: Duration(seconds: 62),
              source: 'Fixture channel',
            ),
          ),
        ),
      ),
    );
    expect(find.text('Fixture title'), findsOneWidget);
    expect(find.text('Fixture channel · 1:02'), findsOneWidget);
    expect(find.byIcon(Icons.play_arrow_rounded), findsOneWidget);
    expect(find.byType(YoutubePlayer), findsNothing);
    expect(find.text('Open in YouTube'), findsOneWidget);
  });

  testWidgets('shows a readable message when no valid link is supplied', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: LearnYouTubeVideo(content: LearnVideoContent(title: 'Fixture')),
        ),
      ),
    );
    expect(find.text('This video link is missing or invalid.'), findsOneWidget);
    expect(find.byType(YoutubePlayer), findsNothing);
    expect(find.text('Open in YouTube'), findsNothing);
  });
}
