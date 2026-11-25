import 'dart:async';
import 'dart:ui' show ImageFilter;

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import 'learn_shared.dart';
import 'learn_youtube_video.dart';

class LearnWatchCarousel extends StatefulWidget {
  const LearnWatchCarousel({super.key, required this.videos});

  final List<LearnVideoContent> videos;

  @override
  State<LearnWatchCarousel> createState() => _LearnWatchCarouselState();
}

class _LearnWatchCarouselState extends State<LearnWatchCarousel> {
  late final _controller = PageController(
    viewportFraction: .38,
    initialPage: _page,
  );
  Timer? _timer;
  late int _page = _videos.length * 1000;
  bool _paused = false;
  bool _scrolling = false;
  bool _touching = false;
  bool _autoSliding = false;
  bool _watching = false;

  List<LearnVideoContent> get _videos {
    final unique = <String, LearnVideoContent>{};
    for (final video in widget.videos) {
      if (video.videoId case final id?) unique.putIfAbsent(id, () => video);
    }
    return unique.isEmpty && kDebugMode ? _demoVideos : unique.values.toList();
  }

  @override
  void initState() {
    super.initState();
    _scheduleSlide();
  }

  @override
  void didUpdateWidget(covariant LearnWatchCarousel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.videos.length != widget.videos.length) _scheduleSlide();
  }

  void _scheduleSlide({bool continuing = false}) {
    _timer?.cancel();
    if (_paused || _scrolling || _touching || _watching || _videos.length < 2) {
      return;
    }
    _timer = Timer(
      continuing ? Duration.zero : const Duration(milliseconds: 1200),
      () async {
        if (!_controller.hasClients ||
            MediaQuery.disableAnimationsOf(context) ||
            ModalRoute.of(context)?.isCurrent == false ||
            WidgetsBinding.instance.lifecycleState !=
                AppLifecycleState.resumed) {
          _scheduleSlide();
          return;
        }
        _autoSliding = true;
        try {
          await _controller.animateToPage(
            (_controller.page ?? _page.toDouble()).floor() + 1,
            duration: const Duration(seconds: 7),
            curve: Curves.linear,
          );
        } finally {
          final continuing = _autoSliding;
          _autoSliding = false;
          if (mounted) _scheduleSlide(continuing: continuing);
        }
      },
    );
  }

  void _stopSlide() {
    _timer?.cancel();
    if (!_autoSliding) return;
    _autoSliding = false;
    if (_controller.hasClients) _controller.jumpTo(_controller.offset);
  }

  void _selectPage(int target) {
    if (!_controller.hasClients || target < 0) return;
    if (MediaQuery.disableAnimationsOf(context)) {
      _controller.jumpToPage(target);
    } else {
      unawaited(
        _controller.animateToPage(
          target,
          duration: const Duration(milliseconds: 420),
          curve: Curves.easeInOutCubic,
        ),
      );
    }
  }

  Future<void> _open(LearnVideoContent video) async {
    if (_watching) return;
    _watching = true;
    _stopSlide();
    try {
      await showDialog<void>(
        context: context,
        builder: (context) => Dialog(
          backgroundColor: AppColors.surface,
          insetPadding: const EdgeInsets.all(16),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 500),
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Align(
                    alignment: Alignment.centerRight,
                    child: IconButton(
                      tooltip: 'Close video',
                      onPressed: () => Navigator.of(context).pop(),
                      icon: const Icon(Icons.close),
                    ),
                  ),
                  LearnYouTubeVideo(content: video, playOnOpen: true),
                ],
              ),
            ),
          ),
        ),
      );
    } finally {
      _watching = false;
      if (mounted) _scheduleSlide();
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final videos = _videos;
    if (videos.isEmpty) return const SizedBox.shrink();
    final video = videos[_page % videos.length];
    final reduceMotion = MediaQuery.disableAnimationsOf(context);

    return Align(
      alignment: Alignment.centerLeft,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 560),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            LearnSectionLabel(
              title: 'Watch & Learn',
              action: videos.length > 1 && !reduceMotion
                  ? IconButton(
                      tooltip: _paused ? 'Resume carousel' : 'Pause carousel',
                      onPressed: () {
                        setState(() => _paused = !_paused);
                        if (_paused) _stopSlide();
                        _scheduleSlide();
                      },
                      color: AppColors.accent_color,
                      icon: Icon(
                        _paused
                            ? Icons.play_arrow_rounded
                            : Icons.pause_rounded,
                      ),
                    )
                  : null,
            ),
            LayoutBuilder(
              builder: (context, constraints) {
                final width = constraints.maxWidth;
                final coverWidth = width * .66;
                final coverHeight = coverWidth * 9 / 16;
                final spacing = width * .28;
                return SizedBox(
                  height: coverHeight + 24,
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      if (videos.length > 1)
                        Listener(
                          onPointerDown: (_) {
                            _touching = true;
                            _stopSlide();
                          },
                          onPointerUp: (_) {
                            _touching = false;
                            _scheduleSlide();
                          },
                          onPointerCancel: (_) {
                            _touching = false;
                            _scheduleSlide();
                          },
                          child: GestureDetector(
                            behavior: HitTestBehavior.opaque,
                            onTapUp: (details) {
                              final x = details.localPosition.dx;
                              if (x < (width - coverWidth) / 2) {
                                _selectPage(_page - 1);
                              } else if (x > (width + coverWidth) / 2) {
                                _selectPage(_page + 1);
                              } else {
                                _open(video);
                              }
                            },
                            child: NotificationListener<ScrollNotification>(
                              onNotification: (notification) {
                                if (notification.depth != 0) return false;
                                if (notification is ScrollStartNotification) {
                                  _scrolling = true;
                                  _timer?.cancel();
                                } else if (notification
                                    is ScrollEndNotification) {
                                  _scrolling = false;
                                  if (!_autoSliding) _scheduleSlide();
                                }
                                return false;
                              },
                              child: PageView.builder(
                                controller: _controller,
                                scrollBehavior: ScrollConfiguration.of(context)
                                    .copyWith(
                                      dragDevices: {
                                        ...ScrollConfiguration.of(
                                          context,
                                        ).dragDevices,
                                        PointerDeviceKind.mouse,
                                      },
                                    ),
                                onPageChanged: (page) =>
                                    setState(() => _page = page),
                                itemBuilder: (_, _) => const SizedBox.expand(),
                              ),
                            ),
                          ),
                        ),
                      IgnorePointer(
                        ignoring: videos.length > 1,
                        child: AnimatedBuilder(
                          animation: _controller,
                          builder: (context, _) {
                            final position = _controller.hasClients
                                ? _controller.page ?? _page.toDouble()
                                : _page.toDouble();
                            final center = position.round();
                            final base = position.floor();
                            final indices =
                                videos.length == 1
                                      ? [center]
                                      : [
                                          for (
                                            var i = base - 1;
                                            i <= base + 2;
                                            i++
                                          )
                                            if (i >= 0) i,
                                        ]
                                  ..sort(
                                    (a, b) => (b - position).abs().compareTo(
                                      (a - position).abs(),
                                    ),
                                  );
                            return Stack(
                              alignment: Alignment.center,
                              children: [
                                for (final index in indices)
                                  Builder(
                                    key: ValueKey(index),
                                    builder: (context) {
                                      final distance = (index - position).abs();
                                      final focus =
                                          1 -
                                          Curves.easeInOut.transform(
                                            distance.clamp(0.0, 1.0),
                                          );
                                      final opacity = (2 - distance).clamp(
                                        0.0,
                                        1.0,
                                      );
                                      final blur = 2.6 * (1 - focus);
                                      return Opacity(
                                        opacity: opacity,
                                        child: Transform.translate(
                                          offset: Offset(
                                            (index - position) * spacing,
                                            0,
                                          ),
                                          child: SizedBox(
                                            width: coverWidth,
                                            height: coverHeight,
                                            child: Transform.scale(
                                              scale: .84 + .16 * focus,
                                              child: ImageFiltered(
                                                enabled: blur > .01,
                                                imageFilter: ImageFilter.blur(
                                                  sigmaX: blur,
                                                  sigmaY: blur,
                                                ),
                                                child: _VideoCover(
                                                  video:
                                                      videos[index %
                                                          videos.length],
                                                  focused: index == center,
                                                  focus: focus,
                                                  onTap: () => _open(video),
                                                ),
                                              ),
                                            ),
                                          ),
                                        ),
                                      );
                                    },
                                  ),
                              ],
                            );
                          },
                        ),
                      ),
                    ],
                  ),
                );
              },
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 16),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          video.title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppTextStyles.headingSmall,
                        ),
                        Text(
                          video.source ??
                              (identical(videos, _demoVideos)
                                  ? 'Demo video'
                                  : 'YouTube'),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppTextStyles.muted,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  SizedBox(
                    width: 110,
                    child: LearnGradientButton(
                      label: 'Play',
                      icon: Icons.play_arrow_rounded,
                      onTap: () => _open(video),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _VideoCover extends StatelessWidget {
  const _VideoCover({
    required this.video,
    required this.focused,
    required this.focus,
    required this.onTap,
  });

  final LearnVideoContent video;
  final bool focused;
  final double focus;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.zero,
    child: Material(
      elevation: 1 + 4 * focus,
      shadowColor: const Color(0x4D351321),
      color: AppColors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: Color(0x1A870013)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        fit: StackFit.expand,
        children: [
          LearnVideoThumbnail(
            id: video.videoId!,
            customUrl: video.thumbnailUrl,
          ),
          Material(
            color: Colors.transparent,
            child: Semantics(
              label: focused ? 'Play ${video.title}' : 'Select ${video.title}',
              button: true,
              child: InkWell(onTap: onTap),
            ),
          ),
        ],
      ),
    ),
  );
}

// Public YouTube links used in debug builds while the published feed is pending.
const _demoVideos = [
  LearnVideoContent(
    title: 'The Journey of Blood',
    youtubeId: 'Q55LrC7vijM',
    source: 'NHS Blood Donation',
  ),
  LearnVideoContent(
    title: 'The Blood Donation Process',
    youtubeId: 'FPo_x3WtqbQ',
    source: 'American Red Cross',
  ),
  LearnVideoContent(
    title: 'Understanding Blood Types',
    youtubeId: '5ajsOHZsbeA',
    source: 'American Red Cross',
  ),
  LearnVideoContent(
    title: 'What Is Rh Factor?',
    youtubeId: 'AL7kd0wsEuU',
    source: 'American Red Cross',
  ),
  LearnVideoContent(
    title: 'The Platelet Donor Journey',
    youtubeId: 'ZY6kmaf7-L4',
    source: 'NHS Blood Donation',
  ),
  LearnVideoContent(
    title: 'Plasma vs. Blood Donation',
    youtubeId: 'syIyNkiXPKs',
    source: 'Canadian Blood Services',
  ),
  LearnVideoContent(
    title: 'What to Expect During Plasma Donation',
    youtubeId: 'LGtQ6o3mGbM',
    source: 'NHS Blood Donation',
  ),
  LearnVideoContent(
    title: 'Who Can Donate Blood?',
    youtubeId: 'otspGeTXqe0',
    source: 'American Red Cross',
  ),
];
