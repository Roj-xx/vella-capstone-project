import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../core/models/gallooner_recognition.dart';
import '../services/rewards_service.dart';
import '../services/user_session.dart';
import '../widgets/gallooner/gallooner_awards.dart';
import '../widgets/gallooner/gallooner_certificate.dart';
import '../widgets/gallooner/gallooner_confetti.dart';
import '../widgets/gallooner/gallooner_demo_control.dart';
import '../widgets/gallooner/gallooner_donation_cta.dart';
import '../widgets/gallooner/gallooner_hero.dart';
import '../widgets/gallooner/gallooner_invitation_card.dart';
import '../widgets/gallooner/gallooner_tiers.dart';
import '../widgets/gallooner/gallooner_timeline.dart';
import '../widgets/gallooner/gallooner_tokens.dart';
import '../widgets/profile/donor_status.dart';
import '../widgets/rewards/rewards_tokens.dart';
import 'donation_screen.dart';

class GalloonerRecognitionScreen extends StatefulWidget {
  const GalloonerRecognitionScreen({
    super.key,
    required this.recognition,
    this.showDemo = false,
  });

  final GalloonerRecognition recognition;
  final bool showDemo;

  @override
  State<GalloonerRecognitionScreen> createState() =>
      _GalloonerRecognitionScreenState();
}

class _GalloonerRecognitionScreenState
    extends State<GalloonerRecognitionScreen> {
  static final _demoIssueDate = DateTime(2027, 3, 12);
  static final _demoNextEligibleDate = DateTime(2027, 3, 5);
  static const _fadeDuration = Duration(milliseconds: 200);
  final _session = UserSession();
  var _timelineKey = GlobalKey();
  GlobalKey _awardsKey = GlobalKey();
  int _revision = 0;
  int _celebrationSequence = 0;
  bool? _demoUnlocked;
  Timer? _certificateTimer;
  bool _certificatePending = false;
  bool _certificateSettled = true;
  bool _reducedMotion = false;
  bool _showConfetti = false;
  Map<String, dynamic>? _invitation;
  bool _rsvpBusy = false;

  @override
  void initState() {
    super.initState();
    if (widget.recognition.isUnlocked && _session.currentUser != null) {
      _loadInvitation();
    }
  }

  Future<void> _loadInvitation() async {
    try {
      final invitation = await RewardsService().getMyInvitation();
      if (mounted) setState(() => _invitation = invitation);
    } catch (error) {
      debugPrint('Failed to load invitation: $error');
    }
  }

  Future<void> _respond(String answer) async {
    final event = _invitation?['event'] as Map?;
    if (event == null) return;
    setState(() => _rsvpBusy = true);
    try {
      final updated = await RewardsService().respondToInvitation(
        '${event['id']}',
        answer,
      );
      if (mounted) setState(() => _invitation = updated);
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('$error'.replaceFirst('Exception: ', ''))),
        );
      }
    } finally {
      if (mounted) setState(() => _rsvpBusy = false);
    }
  }
  Offset? _confettiOrigin;
  bool _playShine = true;
  GalloonerDemoEligibility? _demoEligibility;

  bool get _unlocked => _demoUnlocked ?? widget.recognition.isUnlocked;
  bool get _actuallyEligible {
    final user = _session.currentUser;
    if (user == null || !isCurrentlyEligible(_session.donorStatus)) {
      return false;
    }
    final nextDate = nextEligibleDateFrom(user.lastDonationDate);
    return nextDate == null ||
        !DateUtils.dateOnly(DateTime.now()).isBefore(nextDate);
  }

  bool get _eligible => switch (_demoEligibility) {
    GalloonerDemoEligibility.eligible ||
    GalloonerDemoEligibility.pending => true,
    GalloonerDemoEligibility.notYetEligible => false,
    null =>
      _actuallyEligible || (widget.showDemo && _session.currentUser == null),
  };

  DateTime? get _nextEligibleDate {
    if (_demoEligibility == GalloonerDemoEligibility.notYetEligible) {
      return _demoIssueDate;
    }
    if (widget.showDemo &&
        _session.currentUser == null &&
        _demoEligibility != GalloonerDemoEligibility.eligible) {
      return _demoNextEligibleDate;
    }
    return _eligible
        ? null
        : nextEligibleDateFrom(_session.currentUser?.lastDonationDate);
  }

  GalloonerRecognition _recognitionForDisplay() {
    final recognition = widget.recognition;
    if (_demoUnlocked == true) {
      return GalloonerRecognition(
        issuedAt: _demoIssueDate,
        certificateId: 'VELLA-GAL-000123',
        donations: [
          for (final entry in recognition.donations)
            DonationJourneyEntry(
              ordinal: entry.ordinal,
              status: DonationJourneyStatus.verified,
              date:
                  entry.date ??
                  DateTime(
                    _demoIssueDate.year,
                    _demoIssueDate.month -
                        3 *
                            (GalloonerRecognition.requiredDonations -
                                entry.ordinal),
                    _demoIssueDate.day,
                  ),
              venue: entry.venue,
              location: entry.location,
            ),
        ],
      );
    }
    if (_unlocked || (_demoEligibility == null && !recognition.isUnlocked)) {
      return recognition;
    }

    final showPending =
        _demoEligibility == GalloonerDemoEligibility.pending ||
        (_demoEligibility == null && recognition.pendingCount > 0);
    return GalloonerRecognition(
      donations: [
        for (final entry in recognition.donations)
          if (entry.ordinal <= 3 &&
              entry.status == DonationJourneyStatus.verified)
            entry
          else if (entry.ordinal == 4 && showPending)
            DonationJourneyEntry(
              ordinal: entry.ordinal,
              status: DonationJourneyStatus.pending,
              date: entry.date,
              venue: entry.venue,
              location: entry.location,
            ),
      ],
    );
  }

  void _replaceSections({required bool playShine}) {
    _revision++;
    _timelineKey = GlobalKey();
    _awardsKey = GlobalKey();
    _playShine = playShine;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reducedMotion = MediaQuery.disableAnimationsOf(context);
    if (_reducedMotion) _resetCertificateReveal();
  }

  @override
  void didUpdateWidget(GalloonerRecognitionScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.recognition.isUnlocked == widget.recognition.isUnlocked) {
      return;
    }
    _demoUnlocked = null;
    if (widget.recognition.isUnlocked &&
        ModalRoute.isCurrentOf(context) != false) {
      _startCertificateReveal();
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _unlocked) _centerCertificate();
      });
    } else {
      _resetCertificateReveal();
    }
  }

  void _resetCertificateReveal() {
    _certificateTimer?.cancel();
    _certificatePending = false;
    _certificateSettled = true;
    _showConfetti = false;
  }

  void _centerCertificate() {
    final awardsContext = _awardsKey.currentContext;
    if (awardsContext == null) return;
    Scrollable.ensureVisible(
      awardsContext,
      alignment: .5,
      duration: _reducedMotion
          ? Duration.zero
          : GalloonerAwardsPanel.lockFadeDuration,
      curve: Curves.easeOutCubic,
    );
  }

  Offset? _certificateOrigin() {
    final card = _awardsKey.currentContext?.findRenderObject();
    final viewport = context.findRenderObject();
    if (card is! RenderBox ||
        !card.hasSize ||
        viewport is! RenderBox ||
        !viewport.hasSize ||
        viewport.size.isEmpty) {
      return null;
    }
    final point = viewport.globalToLocal(
      card.localToGlobal(Offset(card.size.width / 2, card.size.height * .4)),
    );
    return Offset(.5, (point.dy / viewport.size.height).clamp(.2, .8));
  }

  void _startCertificateReveal() {
    _resetCertificateReveal();
    if (_reducedMotion) return;
    _certificatePending = true;
    _certificateSettled = false;
    _certificateTimer = Timer(GalloonerAwardsPanel.lockFadeDuration, () {
      if (!mounted) return;
      final origin = _certificateOrigin();
      setState(() {
        _certificatePending = false;
        _showConfetti = true;
        _confettiOrigin = origin;
        _celebrationSequence++;
      });
    });
  }

  void _changeUnlocked(bool unlocked) {
    setState(() {
      _demoUnlocked = unlocked;
      if (unlocked) {
        _startCertificateReveal();
      } else {
        _resetCertificateReveal();
        _demoEligibility = null;
      }
    });
    if (unlocked) _centerCertificate();
  }

  @override
  void dispose() {
    _certificateTimer?.cancel();
    super.dispose();
  }

  void _changeEligibility(GalloonerDemoEligibility eligibility) {
    if (_demoEligibility == eligibility) return;
    setState(() {
      _demoEligibility = eligibility;
      if (!_unlocked) _replaceSections(playShine: false);
    });
  }

  void _openDrives(BuildContext context) {
    Navigator.of(context).push<void>(
      MaterialPageRoute(
        builder: (context) => DonationScreen(
          showBackButton: true,
          browseOnly: !_eligible || !_actuallyEligible,
        ),
      ),
    );
  }

  void _scrollToJourney(BuildContext context) {
    final journey = _timelineKey.currentContext;
    if (journey == null) return;
    Scrollable.ensureVisible(
      journey,
      duration: MediaQuery.disableAnimationsOf(context)
          ? Duration.zero
          : const Duration(milliseconds: 300),
      curve: Curves.easeOutCubic,
    );
  }

  @override
  Widget build(BuildContext context) => Theme(
    data: Theme.of(context).brightness == Brightness.light
        ? Theme.of(context)
        : ThemeData.light(),
    child: Builder(builder: _buildDashboard),
  );

  Widget _buildDashboard(BuildContext context) {
    final recognition = _recognitionForDisplay();
    final unlocked = recognition.isUnlocked;
    final pending = recognition.donations
        .where((entry) => entry.status == DonationJourneyStatus.pending)
        .firstOrNull;
    final sample = _demoUnlocked == true;
    final demo = widget.showDemo;
    final reducedMotion = MediaQuery.disableAnimationsOf(context);
    final animateEntrance = _revision == 0 && _demoUnlocked == null;
    final palette = GalloonerTokens.of(context);
    final systemIcons = palette.isDark ? Brightness.light : Brightness.dark;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle(
        statusBarColor: Colors.transparent,
        statusBarBrightness: palette.brightness,
        statusBarIconBrightness: systemIcons,
        systemNavigationBarColor: palette.bg,
        systemNavigationBarIconBrightness: systemIcons,
      ),
      child: Stack(
        fit: StackFit.expand,
        children: [
          Scaffold(
            backgroundColor: palette.bg,
            body: SafeArea(
              child: Align(
                alignment: Alignment.topCenter,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 540),
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.only(bottom: 16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        _GalloonerRecognitionHeader(
                          onBack: () => Navigator.maybePop(context),
                        ),
                        AnimatedSwitcher(
                          duration: reducedMotion
                              ? Duration.zero
                              : _fadeDuration,
                          layoutBuilder: (current, previous) => Stack(
                            clipBehavior: Clip.none,
                            children: [
                              for (final section in previous)
                                Positioned(
                                  top: 0,
                                  left: 0,
                                  right: 0,
                                  child: IgnorePointer(
                                    child: ExcludeSemantics(child: section),
                                  ),
                                ),
                              ?current,
                            ],
                          ),
                          child: Column(
                            key: ValueKey(_revision),
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              for (final section in [
                                GalloonerHeroCard(
                                  recognition: recognition,
                                  animateProgress: animateEntrance,
                                  playShine: _playShine,
                                ),
                                if (_invitation case final invitation?)
                                  GalloonerInvitationCard(
                                    invitation: invitation,
                                    busy: _rsvpBusy,
                                    onRespond: _respond,
                                  ),
                                GalloonerTiers(recognition: recognition),
                                GalloonerAwardsPanel(
                                  key: _awardsKey,
                                  certificate: unlocked && !_certificatePending
                                      ? GalloonerCertificate(
                                          donorName: sample
                                              ? 'Juan Dela Cruz'
                                              : _session.currentUser?.name ??
                                                    '',
                                          issuedAt: recognition.issuedAt,
                                          certificateId:
                                              recognition.certificateId,
                                          prototype: sample,
                                          pdfUri: recognition.certificatePdfUri,
                                          animateShine:
                                              !_certificateSettled &&
                                              !reducedMotion,
                                        )
                                      : null,
                                  demoUnlocked: sample,
                                  certificateSettled: _certificateSettled,
                                  lockedPreviewExiting: _certificatePending,
                                  onRevealComplete: () => setState(
                                    () => _certificateSettled = true,
                                  ),
                                  reduceMotion: reducedMotion,
                                  onDemoToggle:
                                      demo &&
                                          (!widget.recognition.isUnlocked ||
                                              sample)
                                      ? () => _changeUnlocked(!sample)
                                      : null,
                                ),
                                GalloonerTimelineCard(
                                  key: _timelineKey,
                                  recognition: recognition,
                                  animateChecks: animateEntrance,
                                ),
                                GalloonerDonationCta(
                                  unlocked: unlocked,
                                  eligible: _eligible,
                                  nextEligibleDate: _nextEligibleDate,
                                  onDrives: () => _openDrives(context),
                                  onHistory: () => _scrollToJourney(context),
                                ),
                                const _RecognitionFooter(),
                              ])
                                Padding(
                                  padding: const EdgeInsets.fromLTRB(
                                    20,
                                    0,
                                    20,
                                    20,
                                  ),
                                  child:
                                      _revision == 0 &&
                                          !reducedMotion &&
                                          section is! _RecognitionFooter
                                      ? _CardEntrance(child: section)
                                      : section,
                                ),
                            ],
                          ),
                        ),
                        if (demo)
                          Center(
                            child: GalloonerDemoControl(
                              eligibility:
                                  _demoEligibility ??
                                  (!_eligible
                                      ? GalloonerDemoEligibility.notYetEligible
                                      : pending == null
                                      ? GalloonerDemoEligibility.eligible
                                      : GalloonerDemoEligibility.pending),
                              onEligibilityChanged: _changeEligibility,
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
          if (_showConfetti)
            Positioned.fill(
              child: GalloonerConfettiBurst(
                key: ValueKey(_celebrationSequence),
                origin: _confettiOrigin,
                onCompleted: () {
                  if (mounted) setState(() => _showConfetti = false);
                },
              ),
            ),
        ],
      ),
    );
  }
}

class _GalloonerRecognitionHeader extends StatelessWidget {
  const _GalloonerRecognitionHeader({required this.onBack});

  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    const circle = CircleBorder();
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
      child: Row(
        children: [
          SizedBox.square(
            dimension: RewardsTokens.tapSize,
            child: IconButton(
              tooltip: 'Back',
              onPressed: onBack,
              padding: EdgeInsets.zero,
              style: IconButton.styleFrom(
                shape: circle,
                foregroundColor: palette.brand,
              ),
              icon: SizedBox.square(
                dimension: RewardsTokens.tapSize,
                child: DecoratedBox(
                  decoration: ShapeDecoration(
                    shape: CircleBorder(side: BorderSide(color: palette.line)),
                    color: palette.surface,
                  ),
                  child: Icon(
                    Icons.chevron_left_rounded,
                    color: palette.brand,
                    size: 20,
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Semantics(
              header: true,
              child: Text('Gallooner Recognition', style: palette.pageTitle),
            ),
          ),
        ],
      ),
    );
  }
}

class _RecognitionFooter extends StatelessWidget {
  const _RecognitionFooter();

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: 8),
    child: Text(
      "Gallooner recognizes your verified donations. Donate only when you're medically "
      "eligible, because your health comes first. Recognition only, with no cash value.",
      textAlign: TextAlign.center,
      style: GalloonerTokens.of(context).caption,
    ),
  );
}

class _CardEntrance extends StatelessWidget {
  const _CardEntrance({required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
    tween: Tween(begin: 0, end: 1),
    duration: const Duration(milliseconds: 200),
    curve: Curves.easeOut,
    child: child,
    builder: (context, value, child) => Transform.translate(
      offset: Offset(0, 8 * (1 - value)),
      child: Opacity(
        alwaysIncludeSemantics: true,
        opacity: value,
        child: child,
      ),
    ),
  );
}
