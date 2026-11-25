import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:youtube_player_iframe/youtube_player_iframe.dart';

import '../../core/theme/theme.dart';

/// Display metadata for a video attached to a Learn lesson.
class LearnVideoContent {
  const LearnVideoContent({
    required this.title,
    this.youtubeId,
    this.youtubeUrl,
    this.description,
    this.thumbnailUrl,
    this.duration,
    this.source,
  });

  final String title;
  final String? youtubeId, youtubeUrl, description, thumbnailUrl, source;
  final Duration? duration;

  String? get videoId {
    final identifier = youtubeId?.trim();
    final valid = RegExp(r'^[a-zA-Z0-9_-]{11}$');
    if (identifier != null && valid.hasMatch(identifier)) return identifier;

    final uri = Uri.tryParse(youtubeUrl?.trim() ?? '');
    if (uri == null ||
        uri.scheme != 'https' ||
        uri.userInfo.isNotEmpty ||
        (uri.hasPort && uri.port != 443)) {
      return null;
    }
    final path = uri.pathSegments;
    String? id;
    if (uri.host == 'youtu.be' && path.length == 1) {
      id = path.first;
    } else if (const {
      'youtube.com',
      'www.youtube.com',
      'm.youtube.com',
      'www.youtube-nocookie.com',
    }.contains(uri.host)) {
      if (uri.path == '/watch') id = uri.queryParameters['v'];
      if (path.length == 2 &&
          const {'embed', 'shorts', 'live'}.contains(path.first)) {
        id = path.last;
      }
    }
    return id != null && valid.hasMatch(id) ? id : null;
  }
}

class LearnYouTubeVideo extends StatelessWidget {
  const LearnYouTubeVideo({
    super.key,
    required this.content,
    this.playOnOpen = false,
  });
  final LearnVideoContent content;
  final bool playOnOpen;

  @override
  Widget build(BuildContext context) {
    final id = content.videoId;
    final duration = content.duration;
    final metadata = [
      if (content.source case final source? when source.trim().isNotEmpty)
        source,
      if (duration != null && duration > Duration.zero)
        '${duration.inMinutes}:${duration.inSeconds.remainder(60).toString().padLeft(2, '0')}',
    ];
    return Card(
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      color: AppColors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: Color(0xFFE5E7EB)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (id != null)
            _VideoPlayer(
              key: ValueKey(id),
              id: id,
              thumbnailUrl: content.thumbnailUrl,
              playOnOpen: playOnOpen,
            ),
          Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(content.title, style: AppTextStyles.headingSmall),
                if (metadata.isNotEmpty)
                  Text(metadata.join(' · '), style: AppTextStyles.muted),
                if (content.description case final description?
                    when description.trim().isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Text(description, style: AppTextStyles.bodyMedium),
                  ),
                if (id == null)
                  const Padding(
                    padding: EdgeInsets.only(top: 6),
                    child: Text('This video link is missing or invalid.'),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _VideoPlayer extends StatefulWidget {
  const _VideoPlayer({
    super.key,
    required this.id,
    this.thumbnailUrl,
    required this.playOnOpen,
  });
  final String id;
  final String? thumbnailUrl;
  final bool playOnOpen;

  @override
  State<_VideoPlayer> createState() => _VideoPlayerState();
}

class _VideoPlayerState extends State<_VideoPlayer> {
  YoutubePlayerController? _controller;
  StreamSubscription<YoutubePlayerValue>? _subscription;
  Timer? _timeout;
  AppLifecycleListener? _lifecycle;
  bool _loading = false;
  bool _fallbackFailed = false;
  String? _error;

  bool get _supportsEmbed =>
      kIsWeb ||
      const {
        TargetPlatform.android,
        TargetPlatform.iOS,
        TargetPlatform.macOS,
      }.contains(defaultTargetPlatform);

  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(onPause: _pause, onHide: _pause);
    if (widget.playOnOpen) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && (context.size?.width ?? 0) >= 200) _start(play: true);
      });
    }
  }

  void _pause() {
    final controller = _controller;
    if (controller != null && !_loading) {
      unawaited(controller.pauseVideo().catchError((Object _) {}));
    }
  }

  void _closePlayer() {
    _timeout?.cancel();
    unawaited(_subscription?.cancel());
    _subscription = null;
    final controller = _controller;
    _controller = null;
    if (controller != null) {
      unawaited(controller.close().catchError((Object _) {}));
    }
  }

  void _fail(String message) {
    if (!mounted || _controller == null) return;
    _closePlayer();
    setState(() {
      _loading = false;
      _error = message;
    });
  }

  void _start({bool play = false}) {
    if (_controller != null || !_supportsEmbed) return;
    try {
      late final YoutubePlayerController controller;
      controller = YoutubePlayerController(
        key: widget.id,
        params: const YoutubePlayerParams(showFullscreenButton: true),
        onWebResourceError: (error) {
          if (error.isForMainFrame == true && _controller == controller) {
            _fail(
              'Could not connect to YouTube. Check your connection and try again.',
            );
          }
        },
      );
      _subscription = controller.stream.listen((value) {
        if (!mounted || _controller != controller) return;
        if (value.hasError) {
          _fail(switch (value.error) {
            YoutubeError.notEmbeddable || YoutubeError.sameAsNotEmbeddable =>
              'This video can only be watched on YouTube.',
            YoutubeError.videoNotFound || YoutubeError.cannotFindVideo =>
              'This video is unavailable. It may be private or removed.',
            _ =>
              'This video could not play here. Try again or open it in YouTube.',
          });
        } else if (_loading &&
            value.playerState != PlayerState.unknown &&
            value.playerState != PlayerState.unStarted) {
          _timeout?.cancel();
          setState(() => _loading = false);
        }
      });
      setState(() {
        _controller = controller;
        _error = null;
        _loading = true;
      });
      _timeout = Timer(const Duration(seconds: 20), () {
        _fail(
          'YouTube is taking too long to load. Check your connection and try again.',
        );
      });
      unawaited(
        _load(controller, play: play).catchError((Object _) {
          if (_controller == controller) {
            _fail(
              'Could not load this video. Try again or open it in YouTube.',
            );
          }
        }),
      );
    } catch (_) {
      _closePlayer();
      setState(() {
        _loading = false;
        _error =
            'Could not start the video player. Try again or open it in YouTube.';
      });
    }
  }

  Future<void> _load(
    YoutubePlayerController controller, {
    required bool play,
  }) async {
    if (play) {
      await controller.mute();
      if (_controller == controller) {
        await controller.loadVideoById(videoId: widget.id);
      }
    } else {
      await controller.cueVideoById(videoId: widget.id);
    }
  }

  Future<void> _openYouTube() async {
    _pause();
    var opened = false;
    try {
      opened = await launchUrl(
        Uri.https('www.youtube.com', '/watch', {'v': widget.id}),
        mode: LaunchMode.externalApplication,
      );
    } catch (_) {
      // The device may not have a handler for the link.
    }
    if (mounted) setState(() => _fallbackFailed = !opened);
  }

  @override
  void dispose() {
    _lifecycle?.dispose();
    _closePlayer();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller;
    final animation = MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(milliseconds: 180);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        LayoutBuilder(
          builder: (context, constraints) {
            final height = math.max(200.0, constraints.maxWidth * 9 / 16);
            final canEmbed = _supportsEmbed && constraints.maxWidth >= 200;
            final watch = canEmbed ? _start : _openYouTube;
            final preview = Semantics(
              container: true,
              button: true,
              label: _error != null ? 'Retry video' : 'Watch video',
              onTap: watch,
              child: InkWell(
                excludeFromSemantics: true,
                onTap: watch,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    LearnVideoThumbnail(
                      id: widget.id,
                      customUrl: widget.thumbnailUrl,
                    ),
                    const Center(
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          color: AppColors.accent_color,
                          shape: BoxShape.circle,
                        ),
                        child: Padding(
                          padding: EdgeInsets.all(10),
                          child: Icon(
                            Icons.play_arrow_rounded,
                            color: Colors.white,
                            size: 32,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
            return SizedBox(
              height: height,
              child: AnimatedSwitcher(
                duration: animation,
                child: controller == null
                    ? SizedBox.expand(
                        key: const ValueKey('thumbnail'),
                        child: preview,
                      )
                    : YoutubePlayerScaffold(
                        key: ObjectKey(controller),
                        controller: controller,
                        aspectRatio: constraints.maxWidth / height,
                        autoFullScreen: false,
                        enableFullScreenOnVerticalDrag: false,
                        backgroundColor: Colors.black,
                        builder: (_, player) => SizedBox.expand(child: player),
                      ),
              ),
            );
          },
        ),
        SizedBox(
          height: 4,
          child: _loading
              ? const LinearProgressIndicator(
                  semanticsLabel: 'Loading YouTube player',
                )
              : null,
        ),
        if (_error case final error?)
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 8, 14, 0),
            child: Text(error, style: AppTextStyles.muted),
          ),
        if (_fallbackFailed)
          const Padding(
            padding: EdgeInsets.fromLTRB(14, 8, 14, 0),
            child: Text('Could not open YouTube on this device.'),
          ),
        Wrap(
          children: [
            if (_error != null)
              TextButton(onPressed: _start, child: const Text('Retry video')),
            TextButton(
              onPressed: _openYouTube,
              child: const Text('Open in YouTube'),
            ),
          ],
        ),
      ],
    );
  }
}

class LearnVideoThumbnail extends StatelessWidget {
  const LearnVideoThumbnail({super.key, required this.id, this.customUrl});
  final String id;
  final String? customUrl;

  @override
  Widget build(BuildContext context) {
    final uri = Uri.tryParse(customUrl ?? '');
    final fallback = 'https://i.ytimg.com/vi/$id/mqdefault.jpg';
    final url = uri?.scheme == 'https' && uri!.host.isNotEmpty
        ? uri.toString()
        : fallback;
    const placeholder = ColoredBox(color: Color(0xFF1F2937));
    return Image.network(
      url,
      fit: BoxFit.cover,
      excludeFromSemantics: true,
      frameBuilder: (context, child, frame, synchronous) => synchronous
          ? child
          : Stack(
              fit: StackFit.expand,
              children: [
                placeholder,
                AnimatedOpacity(
                  opacity: frame == null ? 0 : 1,
                  duration: MediaQuery.disableAnimationsOf(context)
                      ? Duration.zero
                      : const Duration(milliseconds: 180),
                  child: child,
                ),
              ],
            ),
      errorBuilder: (_, _, _) => url == fallback
          ? placeholder
          : Image.network(
              fallback,
              fit: BoxFit.cover,
              excludeFromSemantics: true,
              errorBuilder: (_, _, _) => placeholder,
            ),
    );
  }
}
