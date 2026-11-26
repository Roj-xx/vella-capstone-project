import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:http/http.dart' as http;

import '../../services/gallooner_file_save.dart';
import '../profile/donor_status.dart';
import 'gallooner_action_button.dart';
import 'gallooner_tokens.dart';

class GalloonerCertificate extends StatefulWidget {
  const GalloonerCertificate({
    super.key,
    required this.donorName,
    required this.issuedAt,
    required this.prototype,
    this.animateShine = false,
    this.certificateId,
    this.pdfUri,
  });

  final String donorName;
  final DateTime? issuedAt;
  final bool prototype;
  final bool animateShine;
  final String? certificateId;
  final Uri? pdfUri;

  @override
  State<GalloonerCertificate> createState() => _GalloonerCertificateState();
}

class _GalloonerCertificateState extends State<GalloonerCertificate> {
  final _artwork = GlobalKey();

  String? get _date => switch (widget.issuedAt) {
    final date? => formatDonationMonthDay(date),
    null => null,
  };

  Widget _paper() => ClipRRect(
    borderRadius: BorderRadius.circular(11),
    child: Stack(
      children: [
        GalloonerCertificateArtwork(
          artwork: _artwork,
          donorName: widget.donorName,
          date: _date,
          prototype: widget.prototype,
          certificateId: widget.certificateId,
        ),
        if (widget.animateShine)
          const Positioned.fill(child: _CertificateShine()),
      ],
    ),
  );

  void _openFullSize(BuildContext context) {
    // The preview remains mounted under the full-size route.
    final viewerArtwork = GlobalKey();
    final reducedMotion = MediaQuery.disableAnimationsOf(context);
    Navigator.of(context).push<void>(
      PageRouteBuilder<void>(
        opaque: false,
        barrierDismissible: false,
        barrierColor: Colors.transparent,
        transitionDuration: reducedMotion
            ? Duration.zero
            : const Duration(milliseconds: 480),
        reverseTransitionDuration: reducedMotion
            ? Duration.zero
            : const Duration(milliseconds: 320),
        pageBuilder: (context, animation, secondaryAnimation) {
          final reveal = CurvedAnimation(
            parent: animation,
            curve: Curves.easeOutCubic,
            reverseCurve: Curves.easeInCubic,
          );
          return Stack(
            fit: StackFit.expand,
            children: [
              Positioned.fill(
                child: FadeTransition(
                  opacity: reveal,
                  child: IgnorePointer(
                    child: BackdropFilter(
                      filter: ui.ImageFilter.blur(sigmaX: 4, sigmaY: 4),
                      child: const ColoredBox(color: Color(0x33FFFEFE)),
                    ),
                  ),
                ),
              ),
              ScaffoldMessenger(
                key: const ValueKey('certificate-viewer'),
                child: _CertificateViewer(
                  paperKey: viewerArtwork,
                  entrance: reveal,
                  paper: GalloonerCertificateArtwork(
                    artwork: viewerArtwork,
                    donorName: widget.donorName,
                    date: _date,
                    prototype: widget.prototype,
                    certificateId: widget.certificateId,
                  ),
                ),
              ),
            ],
          );
        },
        transitionsBuilder: (context, animation, secondaryAnimation, child) =>
            child,
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Semantics(
        label: 'View full size',
        button: true,
        onTap: () => _openFullSize(context),
        child: Tooltip(
          message: 'View full size',
          excludeFromSemantics: true,
          child: DecoratedBox(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(11),
              boxShadow: GalloonerTokens.cardShadow,
            ),
            child: InkWell(
              excludeFromSemantics: true,
              onTap: () => _openFullSize(context),
              child: _paper(),
            ),
          ),
        ),
      ),
      const SizedBox(height: 14),
      _DownloadCertificate(artwork: _artwork, pdfUri: widget.pdfUri),
    ],
  );
}

class GalloonerCertificateArtwork extends StatelessWidget {
  const GalloonerCertificateArtwork({
    super.key,
    this.artwork,
    required this.donorName,
    this.date,
    this.prototype = false,
    this.certificateId,
  });

  static const aspect = 1.4;
  static const _gold = Color(0xFFFFE087);
  static const _warmWhite = Color(0xFFFFF5DF);

  final GlobalKey? artwork;
  final String donorName;
  final String? date;
  final bool prototype;
  final String? certificateId;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.light;
    final body = palette.caption.copyWith(
      color: _warmWhite,
      fontSize: 10,
      height: 1.15,
    );
    final caps = body.copyWith(
      fontSize: 8.5,
      letterSpacing: 1.3,
      fontWeight: FontWeight.w700,
    );
    final script = TextStyle(
      fontFamily: 'Fraunces',
      color: _warmWhite,
      fontStyle: FontStyle.italic,
      fontSize: 23,
      height: 1.1,
    );
    final issueDate = date;
    return AspectRatio(
      aspectRatio: aspect,
      child: RepaintBoundary(
        key: artwork,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(11),
          child: DecoratedBox(
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  Color(0xFF670619),
                  Color(0xFF8F0923),
                  Color(0xFF44060A),
                ],
              ),
            ),
            child: Stack(
              fit: StackFit.expand,
              children: [
                const CustomPaint(painter: _CertificateRibbonPainter()),
                FittedBox(
                  child: SizedBox(
                    width: 310,
                    height: 310 / aspect,
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        Positioned.fill(
                          child: Padding(
                            padding: const EdgeInsets.all(10),
                            child: DecoratedBox(
                              decoration: BoxDecoration(
                                border: Border.all(color: _gold, width: .7),
                              ),
                            ),
                          ),
                        ),
                        const Positioned(
                          top: 10,
                          left: 89,
                          right: 89,
                          height: 28,
                          child: DecoratedBox(
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.vertical(
                                bottom: Radius.circular(28),
                              ),
                              gradient: LinearGradient(
                                begin: Alignment.topLeft,
                                end: Alignment.bottomRight,
                                colors: [
                                  Color(0xFFFFE781),
                                  Color(0xFFFFD75D),
                                  Color(0xFFFFEA9C),
                                ],
                              ),
                            ),
                          ),
                        ),
                        Positioned.fill(
                          top: 43,
                          bottom: 13,
                          left: 25,
                          right: 25,
                          child: MediaQuery.withNoTextScaling(
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              alignment: Alignment.topCenter,
                              child: SizedBox(
                                width: 260,
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Text(
                                      'CERTIFICATE',
                                      style: caps.copyWith(
                                        color: _gold,
                                        fontSize: 21,
                                        letterSpacing: 3.6,
                                        height: 1,
                                      ),
                                    ),
                                    Text(
                                      'OF RECOGNITION',
                                      style: caps.copyWith(
                                        color: _gold,
                                        letterSpacing: 2.5,
                                      ),
                                    ),
                                    const SizedBox(height: 6),
                                    Text('PROUDLY PRESENTED TO', style: caps),
                                    DecoratedBox(
                                      decoration: const BoxDecoration(
                                        border: Border(
                                          bottom: BorderSide(
                                            color: _gold,
                                            width: .7,
                                          ),
                                        ),
                                      ),
                                      child: Padding(
                                        padding: const EdgeInsets.fromLTRB(
                                          8,
                                          0,
                                          8,
                                          4,
                                        ),
                                        child: FittedBox(
                                          fit: BoxFit.scaleDown,
                                          child: Text(
                                            donorName.isEmpty
                                                ? 'Donor name'
                                                : donorName,
                                            style: script,
                                          ),
                                        ),
                                      ),
                                    ),
                                    const SizedBox(height: 9),
                                    Text(
                                      'In recognition of eight verified blood donations and service to the community.'
                                      '${issueDate == null ? '' : ' Issued on $issueDate.'}',
                                      textAlign: TextAlign.center,
                                      style: body,
                                      maxLines: 3,
                                    ),
                                    const SizedBox(height: 4),
                                    DecoratedBox(
                                      decoration: const BoxDecoration(
                                        border: Border(
                                          bottom: BorderSide(
                                            color: _gold,
                                            width: .7,
                                          ),
                                        ),
                                      ),
                                      child: Padding(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 8,
                                          vertical: 1,
                                        ),
                                        child: Text(
                                          'MBD Team',
                                          style: script.copyWith(fontSize: 12),
                                        ),
                                      ),
                                    ),
                                    const SizedBox(height: 3),
                                    Text(
                                      'AUTHORIZED SIGNATURE',
                                      style: caps.copyWith(color: _gold),
                                    ),
                                    if (certificateId != null || prototype) ...[
                                      const SizedBox(height: 5),
                                      Text(
                                        [
                                          ?certificateId,
                                          if (prototype) 'PROTOTYPE ONLY',
                                        ].join(' · '),
                                        textAlign: TextAlign.center,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: body.copyWith(fontSize: 7),
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _CertificateRibbonPainter extends CustomPainter {
  const _CertificateRibbonPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final band = Path()
      ..moveTo(0, size.height * .55)
      ..lineTo(size.width, size.height * .4)
      ..lineTo(size.width, size.height * .86)
      ..lineTo(0, size.height)
      ..close();
    canvas.drawPath(band, Paint()..color = const Color(0xFF9F0B28));
  }

  @override
  bool shouldRepaint(_CertificateRibbonPainter oldDelegate) => false;
}

class _CertificateShine extends StatefulWidget {
  const _CertificateShine();

  @override
  State<_CertificateShine> createState() => _CertificateShineState();
}

class _CertificateShineState extends State<_CertificateShine>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 520),
    )..forward();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: _controller,
    builder: (context, _) =>
        CustomPaint(painter: _CertificateShinePainter(_controller.value)),
  );
}

class _CertificateShinePainter extends CustomPainter {
  const _CertificateShinePainter(this.progress);

  final double progress;

  @override
  void paint(Canvas canvas, Size size) {
    if (progress <= 0 || size.isEmpty) return;
    final left = ui.lerpDouble(-size.width * .55, size.width * 1.25, progress)!;
    final slant = size.height * .4;
    final bandWidth = size.width * .32;
    final path = Path()
      ..moveTo(left, -slant)
      ..lineTo(left + bandWidth, -slant)
      ..lineTo(left + bandWidth + slant, size.height + slant)
      ..lineTo(left + slant, size.height + slant)
      ..close();
    final paint = Paint()
      ..shader = const LinearGradient(
        colors: [Colors.transparent, Color(0xADFFFFFF), Colors.transparent],
      ).createShader(Rect.fromLTWH(left, 0, bandWidth + slant, size.height));
    canvas
      ..save()
      ..clipRect(Offset.zero & size)
      ..drawPath(path, paint)
      ..restore();
  }

  @override
  bool shouldRepaint(covariant _CertificateShinePainter oldDelegate) =>
      oldDelegate.progress != progress;
}

class _CertificateViewer extends StatelessWidget {
  const _CertificateViewer({
    required this.paperKey,
    required this.entrance,
    required this.paper,
  });

  final GlobalKey paperKey;
  final Animation<double> entrance;
  final Widget paper;

  bool _contains(GlobalKey key, Offset point) {
    final render = key.currentContext?.findRenderObject();
    return render is RenderBox &&
        render.hasSize &&
        (render.localToGlobal(Offset.zero) & render.size).contains(point);
  }

  @override
  Widget build(BuildContext context) => GestureDetector(
    behavior: HitTestBehavior.opaque,
    onTapUp: (details) {
      final point = details.globalPosition;
      if (_contains(paperKey, point)) return;
      Navigator.of(context).pop();
    },
    child: Scaffold(
      backgroundColor: Colors.transparent,
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final width = math.min(
                    math.max(0.0, constraints.maxWidth - 48),
                    math.max(0.0, constraints.maxHeight - 32) *
                        GalloonerCertificateArtwork.aspect,
                  );
                  return Center(
                    child: SizedBox(
                      width: width,
                      height: width / GalloonerCertificateArtwork.aspect,
                      child: FadeTransition(
                        opacity: entrance,
                        child: SlideTransition(
                          position: Tween<Offset>(
                            begin: const Offset(0, .025),
                            end: Offset.zero,
                          ).animate(entrance),
                          child: ScaleTransition(
                            scale: Tween<double>(
                              begin: .94,
                              end: 1,
                            ).animate(entrance),
                            child: InteractiveViewer(maxScale: 5, child: paper),
                          ),
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

class _DownloadCertificate extends StatefulWidget {
  const _DownloadCertificate({required this.artwork, required this.pdfUri});

  final GlobalKey artwork;
  final Uri? pdfUri;

  @override
  State<_DownloadCertificate> createState() => _DownloadCertificateState();
}

class _DownloadCertificateState extends State<_DownloadCertificate> {
  bool _saving = false;

  Future<bool> _save() async {
    final uri = widget.pdfUri;
    if (uri != null) {
      final response = await http.get(uri).timeout(const Duration(seconds: 20));
      final bytes = response.bodyBytes;
      if (response.statusCode != 200 ||
          bytes.length < 5 ||
          String.fromCharCodes(bytes, 0, 5) != '%PDF-') {
        throw StateError('The certificate PDF is unavailable');
      }
      return saveGalloonerFile(
        'Vella-Gallooner-Certificate.pdf',
        'application/pdf',
        bytes,
      );
    }

    final boundary =
        widget.artwork.currentContext?.findRenderObject()
            as RenderRepaintBoundary?;
    if (boundary == null) return false;
    final image = await boundary.toImage(
      pixelRatio: 1600 / boundary.size.width,
    );
    try {
      final data = await image.toByteData(format: ui.ImageByteFormat.png);
      if (data == null) {
        throw StateError('The certificate preview is unavailable');
      }
      return await saveGalloonerFile(
        'Vella-Gallooner-Certificate.png',
        'image/png',
        data.buffer.asUint8List(data.offsetInBytes, data.lengthInBytes),
      );
    } finally {
      image.dispose();
    }
  }

  Future<void> _download() async {
    if (_saving) return;
    setState(() => _saving = true);
    try {
      if (await _save() && mounted) _notify(saved: true);
    } on Exception {
      if (mounted) _notify(saved: false);
    } on StateError {
      if (mounted) _notify(saved: false);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  void _notify({required bool saved}) {
    final palette = GalloonerTokens.light;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          duration: const Duration(seconds: 3),
          behavior: SnackBarBehavior.floating,
          backgroundColor: palette.ink,
          content: Row(
            children: [
              Icon(
                saved
                    ? Icons.check_circle_outline_rounded
                    : Icons.info_outline_rounded,
                color: Colors.white,
                size: 18,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  saved
                      ? 'Certificate saved to your device'
                      : 'The certificate could not be saved.',
                  style: palette.body.copyWith(color: Colors.white),
                ),
              ),
            ],
          ),
        ),
      );
  }

  @override
  Widget build(BuildContext context) => GalloonerActionButton(
    label: 'Download certificate',
    icon: Icons.download_rounded,
    onPressed: _saving ? null : _download,
  );
}
