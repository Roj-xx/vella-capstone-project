import 'dart:math' as math;

import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

import '../core/theme/theme.dart';
import 'donor_record_duplicate_screen.dart';
import 'donor_record_found_screen.dart';

/// Resulta ng buong "record matching" flow — ibinabalik papunta sa
/// ProfileSetupScreen para malaman kung ano ang susunod na gagawin.
enum DonorRecordDecision {
  /// Pinili ng user na ituloy gamit ang existing/matched na record.
  continueExisting,

  /// Sinabi ng user na hindi kanya ang nahanap na record.
  notMine,

  /// Walang nahanap na tugmang record sa registry.
  noMatch,
}

/// Simpleng data holder para sa mga detalyeng ipapasa papunta sa
/// matching/found screens — mula sa mga sagot ng user sa Step 1.
class DonorMatchInfo {
  final String fullName;
  final String firstName;
  final String lastName;
  final String middleName;
  final String nameSuffix;
  final String dateOfBirth;
  final String gender;
  final String address;
  final String mobileNumber;

  /// True kapag ang natuklasang tugma ay isang umiiral nang APP account
  /// (duplicate). Kapag totoo, magpapakita ng "log in" state sa halip na
  /// i-link bilang bagong manual migration.
  final bool isDuplicate;

  const DonorMatchInfo({
    required this.fullName,
    this.firstName = '',
    this.lastName = '',
    this.middleName = '',
    this.nameSuffix = '',
    required this.dateOfBirth,
    required this.gender,
    required this.address,
    required this.mobileNumber,
    this.isDuplicate = false,
  });
}

enum _CheckRowState { pending, checking, matched }

enum _ResultPhase { checking, notFound }

class _FieldCheckItem {
  final String label;
  final String value;

  const _FieldCheckItem({required this.label, required this.value});
}

class DonorRecordMatchingScreen extends StatefulWidget {
  final DonorMatchInfo info;

  /// Hook para sa backend team — dito ipapasok ang totoong API call papunta
  /// sa database. Kung wala pang backend, gagamitin ang default mock sa
  /// ibaba (laging "matched" pagkalipas ng ilang segundo).
  final Future<bool> Function(DonorMatchInfo info)? onCheckRecord;

  /// Email + password ng registrant — ipapasa sa DonorRecordFoundScreen para
  /// i-link sa natuklasang manual account kapag kinumpirma ang record.
  final String email;
  final String password;

  /// Kapag galing sa "Sign up with Google" — nandito ang Google credential na
  /// gagamitin para sa adoption (custom-token + link) sa halip na email+password.
  final AuthCredential? googleCredential;

  const DonorRecordMatchingScreen({
    super.key,
    required this.info,
    this.onCheckRecord,
    required this.email,
    required this.password,
    this.googleCredential,
  });

  @override
  State<DonorRecordMatchingScreen> createState() =>
      _DonorRecordMatchingScreenState();
}

class _DonorRecordMatchingScreenState extends State<DonorRecordMatchingScreen>
    with TickerProviderStateMixin {
  late final List<_FieldCheckItem> _fields;
  late final AnimationController _illustrationController;
  late final AnimationController _pageEntranceController;
  late final AnimationController _noRecordIllustrationController;
  late final AnimationController _notFoundProgressController;

  int _activeFieldIndex = -1;
  final Set<int> _matchedIndices = {};
  _ResultPhase _resultPhase = _ResultPhase.checking;

  bool _revealResults = false;

  bool _notFoundStarted = false;

  @override
  void initState() {
    super.initState();

    _fields = [
      _FieldCheckItem(label: 'FULL NAME', value: widget.info.fullName),
      _FieldCheckItem(label: 'DATE OF BIRTH', value: widget.info.dateOfBirth),
      _FieldCheckItem(label: 'GENDER', value: widget.info.gender),
      _FieldCheckItem(label: 'ADDRESS', value: widget.info.address),
      _FieldCheckItem(
        label: 'MOBILE NUMBER',
        value: widget.info.mobileNumber,
      ),
    ];

    _illustrationController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..repeat();

    _pageEntranceController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    )..forward();

    _noRecordIllustrationController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..repeat();

    _notFoundProgressController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    );

    _runMatchSequence();
  }

  Future<void> _runMatchSequence() async {
    final matcher = widget.onCheckRecord ?? _mockCheckRecord;

    final results = await Future.wait([
      matcher(widget.info),
      Future.delayed(const Duration(milliseconds: 1500)),
    ]);
    final matched = results[0] as bool;

    if (!mounted) return;

    if (matched) {
      setState(() => _revealResults = true);

      for (var i = 0; i < _fields.length; i++) {
        if (!mounted) return;
        setState(() => _activeFieldIndex = i);

        await Future.delayed(const Duration(milliseconds: 900));
        if (!mounted) return;

        setState(() => _matchedIndices.add(i));
        await Future.delayed(const Duration(milliseconds: 300));
      }

      if (!mounted) return;

      // Tugmang APP account (duplicate) — pagkatapos ng animation, dalhin ang
      // user sa nakalaang duplicate screen na nagpapa-log in sa halip na
      // i-link bilang bagong account.
      if (widget.info.isDuplicate) {
        Navigator.of(context).push(
          PageRouteBuilder(
            transitionDuration: const Duration(milliseconds: 450),
            pageBuilder: (_, _, _) =>
                DonorRecordDuplicateScreen(info: widget.info),
            transitionsBuilder: (_, animation, _, child) {
              final curved = CurvedAnimation(
                parent: animation,
                curve: Curves.easeOutCubic,
              );
              return SlideTransition(
                position: Tween<Offset>(
                  begin: const Offset(0, 1),
                  end: Offset.zero,
                ).animate(curved),
                child: child,
              );
            },
          ),
        );
        return;
      }

      Navigator.of(context).push(
        PageRouteBuilder(
          transitionDuration: const Duration(milliseconds: 450),
          pageBuilder: (_, _, _) =>
              DonorRecordFoundScreen(
                info: widget.info,
                email: widget.email,
                password: widget.password,
                googleCredential: widget.googleCredential,
              ),
          transitionsBuilder: (_, animation, _, child) {
            final curved = CurvedAnimation(
              parent: animation,
              curve: Curves.easeOutCubic,
            );
            return SlideTransition(
              position: Tween<Offset>(
                begin: const Offset(0, 1),
                end: Offset.zero,
              ).animate(curved),
              child: child,
            );
          },
        ),
      );
    } else {
      setState(() {
        _resultPhase = _ResultPhase.notFound;
        _notFoundStarted = true;
      });
      await _notFoundProgressController.forward(from: 0);
      if (!mounted) return;
      Navigator.of(context).pop(DonorRecordDecision.noMatch);
    }
  }

  Future<bool> _mockCheckRecord(DonorMatchInfo info) async {
    await Future.delayed(const Duration(milliseconds: 300));
    return true; 
  }

  @override
  void dispose() {
    _illustrationController.dispose();
    _pageEntranceController.dispose();
    _noRecordIllustrationController.dispose();
    _notFoundProgressController.dispose();
    super.dispose();
  }

  Widget _buildHeaderText() {
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 400),
      switchInCurve: Curves.easeOut,
      switchOutCurve: Curves.easeIn,
      transitionBuilder: (child, animation) => FadeTransition(
        opacity: animation,
        child: SlideTransition(
          position: Tween<Offset>(
            begin: const Offset(0, 0.05),
            end: Offset.zero,
          ).animate(animation),
          child: child,
        ),
      ),
      child: _resultPhase == _ResultPhase.checking
          ? Column(
              key: const ValueKey('checkingHeader'),
              children: [
                const Text(
                  'Checking Existing\nDonor Records',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 22,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                    height: 1.3,
                  ),
                ),
                const SizedBox(height: 10),
                const Text(
                  'Please wait while we securely compare your '
                  'information with our donor registry. This '
                  'usually takes only a few seconds',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 12,
                    color: AppColors.textMuted,
                    height: 1.4,
                  ),
                ),
              ],
            )
          : Column(
              key: const ValueKey('notFoundHeader'),
              children: [
                const Text(
                  "Let's Continue Your\nRegistration",
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 22,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                    height: 1.3,
                  ),
                ),
                const SizedBox(height: 10),
                const Text(
                  "We couldn't find an existing donor record. Continue "
                  'by providing your donor information.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 12,
                    color: AppColors.textMuted,
                    height: 1.4,
                  ),
                ),
              ],
            ),
    );
  }

  Widget _buildResultsArea() {
    if (_resultPhase == _ResultPhase.checking) {
      if (!_revealResults) {
        return const SizedBox(width: double.infinity, height: 0);
      }

      return Padding(
        padding: const EdgeInsets.only(top: 36),
        child: Column(
          children: List.generate(_fields.length, (i) {
            final state = i > _activeFieldIndex
                ? _CheckRowState.pending
                : _matchedIndices.contains(i)
                ? _CheckRowState.matched
                : _CheckRowState.checking;
            return _FieldCheckRow(item: _fields[i], state: state);
          }),
        ),
      );
    }

    if (!_notFoundStarted) {
      return const SizedBox(width: double.infinity, height: 0);
    }

    return Padding(
      padding: const EdgeInsets.only(top: 32),
      child: Column(
        children: [
          SizedBox(
            width: double.infinity,
            height: 6,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(4),
              child: Stack(
                children: [
                  Container(color: const Color(0xFFE7E7EA)),
                  AnimatedBuilder(
                    animation: _notFoundProgressController,
                    builder: (context, _) {
                      return FractionallySizedBox(
                        alignment: Alignment.centerLeft,
                        widthFactor: _notFoundProgressController.value,
                        child: Container(
                          decoration: const BoxDecoration(
                            gradient: LinearGradient(
                              colors: [Color(0xFFFF7A7A), Color(0xFF8E0F22)],
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 10),
          const Text(
            'Opening Donor Information...',
            style: TextStyle(
              fontFamily: AppTextStyles.fontFamily,
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: AppColors.textMuted,
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: FadeTransition(
          opacity: CurvedAnimation(
            parent: _pageEntranceController,
            curve: Curves.easeOut,
          ),
          child: SlideTransition(
            position:
                Tween<Offset>(
                  begin: const Offset(0, 0.04),
                  end: Offset.zero,
                ).animate(
                  CurvedAnimation(
                    parent: _pageEntranceController,
                    curve: Curves.easeOutCubic,
                  ),
                ),
            child: LayoutBuilder(
              builder: (context, constraints) {
                return SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(24, 24, 24, 24),
                  child: ConstrainedBox(
                    constraints: BoxConstraints(
                      minHeight: constraints.maxHeight,
                    ),
                    child: IntrinsicHeight(
                      child: Column(
                        children: [
                          Expanded(
                            child: AnimatedAlign(
                              duration: const Duration(milliseconds: 650),
                              curve: Curves.easeInOutCubic,
                              alignment: _revealResults
                                  ? Alignment.topCenter
                                  : Alignment.center,
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  AnimatedSwitcher(
                                    duration: const Duration(
                                      milliseconds: 400,
                                    ),
                                    switchInCurve: Curves.easeOut,
                                    switchOutCurve: Curves.easeIn,
                                    child: _resultPhase == _ResultPhase.checking
                                        ? _SearchingIllustration(
                                            key: const ValueKey(
                                              'searchingIcon',
                                            ),
                                            controller: _illustrationController,
                                          )
                                        : _NotFoundIllustration(
                                            key: const ValueKey(
                                              'notFoundIcon',
                                            ),
                                            controller:
                                                _noRecordIllustrationController,
                                          ),
                                  ),
                                  const SizedBox(height: 28),
                                  _buildHeaderText(),
                                  AnimatedSize(
                                    duration: const Duration(
                                      milliseconds: 450,
                                    ),
                                    curve: Curves.easeOutCubic,
                                    alignment: Alignment.topCenter,
                                    child: _buildResultsArea(),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ),
      ),
    );
  }
}

class _FieldCheckRow extends StatelessWidget {
  final _FieldCheckItem item;
  final _CheckRowState state;

  const _FieldCheckRow({required this.item, required this.state});

  @override
  Widget build(BuildContext context) {
    final visible = state != _CheckRowState.pending;

    return AnimatedOpacity(
      opacity: visible ? 1 : 0,
      duration: const Duration(milliseconds: 350),
      curve: Curves.easeOut,
      child: AnimatedSlide(
        offset: visible ? Offset.zero : const Offset(0, 0.08),
        duration: const Duration(milliseconds: 350),
        curve: Curves.easeOutCubic,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 9),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Expanded(
                flex: 4,
                child: Text(
                  item.label,
                  style: const TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 10,
                    fontWeight: FontWeight.w600,
                    letterSpacing: 0.3,
                    color: AppColors.textMuted,
                  ),
                ),
              ),
              Expanded(
                flex: 5,
                child: Text(
                  item.value,
                  textAlign: TextAlign.right,
                  style: const TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              SizedBox(
                width: 20,
                height: 20,
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 250),
                  transitionBuilder: (child, anim) =>
                      ScaleTransition(scale: anim, child: child),
                  child: state == _CheckRowState.matched
                      ? const Icon(
                          Icons.check_circle,
                          key: ValueKey('matched'),
                          color: AppColors.success,
                          size: 18,
                        )
                      : state == _CheckRowState.checking
                      ? const SizedBox(
                          key: ValueKey('checking'),
                          width: 14,
                          height: 14,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: AppColors.accent_color,
                          ),
                        )
                      : const SizedBox.shrink(key: ValueKey('pending')),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SearchingIllustration extends StatelessWidget {
  final Animation<double> controller;

  const _SearchingIllustration({super.key, required this.controller});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 170,
      height: 170,
      child: AnimatedBuilder(
        animation: controller,
        builder: (context, child) {
          final t = controller.value;
          final sway = math.sin(t * 2 * math.pi) * 0.08;
          final bob = math.sin(t * 2 * math.pi) * 4;
          return Stack(
            alignment: Alignment.center,
            children: [
              _twinkleStar(top: 18, left: 8, phase: 0.0, size: 20),
              _twinkleStar(top: 26, right: 2, phase: 0.34, size: 16),
              _twinkleStar(bottom: 22, right: 18, phase: 0.67, size: 18),
              Transform.translate(
                offset: Offset(0, bob),
                child: Transform.rotate(
                  angle: sway,
                  child: Image.asset(
                    'assets/images/searching.png',
                    width: 120,
                    height: 120,
                    fit: BoxFit.contain,
                    errorBuilder: (_, _, _) => const Icon(
                      Icons.search_rounded,
                      size: 90,
                      color: AppColors.accent_color,
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _twinkleStar({
    double? top,
    double? left,
    double? right,
    double? bottom,
    required double phase,
    required double size,
  }) {
    return Positioned(
      top: top,
      left: left,
      right: right,
      bottom: bottom,
      child: AnimatedBuilder(
        animation: controller,
        builder: (context, _) {
          final localT = (controller.value + phase) % 1.0;
          final breathe = (math.sin(localT * 2 * math.pi) + 1) / 2;
          final opacity = (0.15 + breathe * 0.85).clamp(0.0, 1.0);
          final scale = 0.7 + breathe * 0.5;
          return Opacity(
            opacity: opacity,
            child: Transform.scale(
              scale: scale,
              child: Icon(
                Icons.auto_awesome,
                size: size,
                color: const Color(0xFFF0997B),
              ),
            ),
          );
        },
      ),
    );
  }
}

class _NotFoundIllustration extends StatelessWidget {
  final Animation<double> controller;

  const _NotFoundIllustration({super.key, required this.controller});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 170,
      height: 170,
      child: AnimatedBuilder(
        animation: controller,
        builder: (context, child) {
          final t = controller.value;
          final sway = math.sin(t * 2 * math.pi) * 0.05;
          final bob = math.sin(t * 2 * math.pi) * 5;
          final pulse = 1.0 + math.sin(t * 2 * math.pi) * 0.05;
          final breathe = (math.sin(t * 2 * math.pi) + 1) / 2;

          return Stack(
            alignment: Alignment.center,
            children: [
              Container(
                width: 128,
                height: 96,
                decoration: BoxDecoration(
                  color: const Color(0xFFF1F1F4),
                  borderRadius: BorderRadius.circular(48),
                ),
              ),
              Positioned(
                top: 10,
                left: 14,
                child: Transform.rotate(
                  angle: -0.12,
                  child: CustomPaint(
                    size: const Size(48, 48),
                    painter: _DashedSquarePainter(
                      color: const Color(0xFFC7C7CE),
                    ),
                  ),
                ),
              ),
              Positioned(
                top: 4,
                left: 2,
                child: Opacity(
                  opacity: (0.35 + breathe * 0.65).clamp(0.0, 1.0),
                  child: Transform.scale(
                    scale: 0.8 + breathe * 0.3,
                    child: CustomPaint(
                      size: const Size(16, 16),
                      painter: _SparklePainter(color: const Color(0xFFC7C7CE)),
                    ),
                  ),
                ),
              ),
              Transform.translate(
                offset: Offset(0, bob),
                child: Transform.rotate(
                  angle: sway,
                  child: SizedBox(
                    width: 100,
                    height: 100,
                    child: Stack(
                      clipBehavior: Clip.none,
                      alignment: Alignment.center,
                      children: [
                        Container(
                          width: 76,
                          height: 76,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: Colors.white,
                            border: Border.all(
                              color: const Color(0xFFBFBFC6),
                              width: 5,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.05),
                                blurRadius: 6,
                                offset: const Offset(0, 3),
                              ),
                            ],
                          ),
                          child: Center(
                            child: Transform.scale(
                              scale: pulse,
                              child: const Text(
                                '?',
                                style: TextStyle(
                                  fontSize: 32,
                                  fontWeight: FontWeight.w800,
                                  color: Color(0xFFBFBFC6),
                                ),
                              ),
                            ),
                          ),
                        ),
                        Positioned(
                          bottom: -4,
                          right: -4,
                          child: Transform.rotate(
                            angle: math.pi / 4,
                            child: Container(
                              width: 10,
                              height: 32,
                              decoration: BoxDecoration(
                                color: const Color(0xFFBFBFC6),
                                borderRadius: BorderRadius.circular(6),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _DashedSquarePainter extends CustomPainter {
  final Color color;

  _DashedSquarePainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;
    final path = Path()
      ..addRRect(
        RRect.fromRectAndRadius(Offset.zero & size, const Radius.circular(8)),
      );
    _drawDashedPath(canvas, path, paint);
  }

  void _drawDashedPath(
    Canvas canvas,
    Path path,
    Paint paint, {
    double dashWidth = 5,
    double dashSpace = 4,
  }) {
    for (final metric in path.computeMetrics()) {
      double distance = 0;
      while (distance < metric.length) {
        final next = distance + dashWidth;
        canvas.drawPath(
          metric.extractPath(distance, math.min(next, metric.length)),
          paint,
        );
        distance = next + dashSpace;
      }
    }
  }

  @override
  bool shouldRepaint(covariant _DashedSquarePainter oldDelegate) =>
      oldDelegate.color != color;
}

class _SparklePainter extends CustomPainter {
  final Color color;

  _SparklePainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 1.6
      ..strokeCap = StrokeCap.round;
    final cx = size.width / 2;
    final cy = size.height / 2;
    canvas.drawLine(Offset(cx, 0), Offset(cx, size.height), paint);
    canvas.drawLine(Offset(0, cy), Offset(size.width, cy), paint);
  }

  @override
  bool shouldRepaint(covariant _SparklePainter oldDelegate) =>
      oldDelegate.color != color;
}