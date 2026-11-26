import 'dart:ui' show ImageFilter;

import 'package:flutter/material.dart';

import '../../core/models/gallooner_recognition.dart';
import 'gallooner_certificate.dart';
import 'gallooner_tokens.dart';

class GalloonerAwardsPanel extends StatelessWidget {
  const GalloonerAwardsPanel({
    super.key,
    this.certificate,
    this.onDemoToggle,
    this.demoUnlocked = false,
    this.certificateSettled = true,
    this.lockedPreviewExiting = false,
    this.reduceMotion = false,
    this.onRevealComplete,
  });

  static const lockFadeDuration = Duration(milliseconds: 280);

  final GalloonerCertificate? certificate;
  final VoidCallback? onDemoToggle;
  final bool demoUnlocked;
  final bool certificateSettled;
  final bool lockedPreviewExiting;
  final bool reduceMotion;
  final VoidCallback? onRevealComplete;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    final unlockedCertificate = certificate;
    final unlocked = unlockedCertificate != null;
    final statusColor = unlocked ? palette.success : palette.inkSecondary;
    final heading = Semantics(
      header: true,
      child: Text(
        'Certificate of Recognition',
        style: palette.awardTitle.copyWith(fontSize: 18, height: 1.2),
      ),
    );
    final status = DecoratedBox(
      decoration: ShapeDecoration(
        color: unlocked ? palette.successSoft : palette.chip,
        shape: StadiumBorder(
          side: unlocked ? BorderSide.none : BorderSide(color: palette.line),
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              unlocked ? Icons.check_rounded : Icons.lock_outline_rounded,
              size: 13,
              color: statusColor,
            ),
            const SizedBox(width: 4),
            Flexible(
              child: Text(
                unlocked ? 'Unlocked' : 'Locked',
                style: palette.chipLabel(statusColor),
              ),
            ),
          ],
        ),
      ),
    );
    return DecoratedBox(
      decoration: palette.card(),
      child: Padding(
        padding: GalloonerTokens.cardPadding,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            LayoutBuilder(
              builder: (context, constraints) {
                if (constraints.maxWidth <
                    MediaQuery.textScalerOf(context).scale(230)) {
                  return Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [heading, status],
                  );
                }
                return Row(
                  children: [
                    Expanded(
                      child: Align(
                        alignment: AlignmentDirectional.centerStart,
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 178),
                          child: heading,
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    status,
                  ],
                );
              },
            ),
            const SizedBox(height: 16),
            Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 340),
                child: unlockedCertificate != null
                    ? _CertificateReveal(
                        animate: !reduceMotion && !certificateSettled,
                        onCompleted: onRevealComplete,
                        child: unlockedCertificate,
                      )
                    : _LockedCertificate(
                        exiting: lockedPreviewExiting,
                        reduceMotion: reduceMotion,
                      ),
              ),
            ),
            if (!unlocked || certificateSettled) ...[
              const SizedBox(height: 16),
              Text(
                !unlocked
                    ? 'Considered after you reach ${GalloonerRecognition.requiredDonations} verified donations. Issued only once the MBD Team authorizes it.'
                    : demoUnlocked || unlockedCertificate.issuedAt != null
                    ? 'Congratulations! The MBD Team has authorized your certificate.'
                    : 'You reached ${GalloonerRecognition.requiredDonations} verified donations.',
                style: palette.mutedBody,
              ),
            ],
            if (onDemoToggle != null && !lockedPreviewExiting) ...[
              const SizedBox(height: 14),
              Center(
                child: OutlinedButton(
                  onPressed: onDemoToggle,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: palette.inkSecondary,
                    minimumSize: const Size(44, 44),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 8,
                    ),
                    side: BorderSide(color: palette.line),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                    textStyle: palette.action.copyWith(fontSize: 12),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (!demoUnlocked) ...[
                        const Icon(Icons.play_arrow_outlined, size: 17),
                        const SizedBox(width: 4),
                      ],
                      Flexible(
                        child: Text(
                          demoUnlocked
                              ? 'Reset demo'
                              : 'Demo: unlock certificate',
                          textAlign: TextAlign.center,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 8),
              Wrap(
                alignment: WrapAlignment.center,
                spacing: 7,
                runSpacing: 4,
                children: [
                  Text(
                    'DEV ONLY',
                    style: palette.caption.copyWith(
                      color: palette.brand,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    'Preview only. Nothing is actually verified.',
                    textAlign: TextAlign.center,
                    style: palette.caption,
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class GalloonerCampaignPanel extends StatelessWidget {
  const GalloonerCampaignPanel({super.key, required this.recognition});

  final GalloonerRecognition recognition;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    return DecoratedBox(
      decoration: palette.card(),
      child: Padding(
        padding: GalloonerTokens.cardPadding,
        child: _RecognitionBenefits(unlocked: recognition.isUnlocked),
      ),
    );
  }
}

class _LockedCertificate extends StatelessWidget {
  const _LockedCertificate({required this.exiting, required this.reduceMotion});

  final bool exiting;
  final bool reduceMotion;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    final duration = reduceMotion
        ? Duration.zero
        : GalloonerAwardsPanel.lockFadeDuration;
    return AspectRatio(
      aspectRatio: GalloonerCertificateArtwork.aspect,
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(11),
          color: const Color(0xFF963447),
          boxShadow: GalloonerTokens.cardShadow,
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(11),
          child: Stack(
            fit: StackFit.expand,
            children: [
              ImageFiltered(
                imageFilter: ImageFilter.blur(sigmaX: 6, sigmaY: 6),
                child: const ExcludeSemantics(
                  child: GalloonerCertificateArtwork(
                    donorName: 'Donor name',
                    date: '[Date]',
                  ),
                ),
              ),
              const ColoredBox(color: Color(0x38FFF3F2)),
              Center(
                child: AnimatedOpacity(
                  duration: duration,
                  opacity: exiting ? 0 : 1,
                  child: AnimatedScale(
                    duration: duration,
                    scale: exiting ? .72 : 1,
                    child: SizedBox.square(
                      dimension: 48,
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          color: palette.surface,
                          shape: BoxShape.circle,
                          boxShadow: GalloonerTokens.cardShadow,
                        ),
                        child: Icon(
                          Icons.lock_outline_rounded,
                          size: 22,
                          color: palette.ink,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _CertificateReveal extends StatefulWidget {
  const _CertificateReveal({
    required this.animate,
    required this.child,
    required this.onCompleted,
  });

  final bool animate;
  final Widget child;
  final VoidCallback? onCompleted;

  @override
  State<_CertificateReveal> createState() => _CertificateRevealState();
}

class _CertificateRevealState extends State<_CertificateReveal>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final Animation<double> _scale;
  late final Animation<double> _opacity;

  @override
  void initState() {
    super.initState();
    _controller =
        AnimationController(
          vsync: this,
          duration: const Duration(milliseconds: 620),
          value: widget.animate ? 0 : 1,
        )..addStatusListener((status) {
          if (status == AnimationStatus.completed && widget.animate) {
            widget.onCompleted?.call();
          }
        });
    _scale = TweenSequence<double>([
      TweenSequenceItem(
        tween: Tween(
          begin: .89,
          end: 1.02,
        ).chain(CurveTween(curve: Curves.easeOutCubic)),
        weight: 74,
      ),
      TweenSequenceItem(
        tween: Tween(
          begin: 1.02,
          end: 1.0,
        ).chain(CurveTween(curve: Curves.easeOut)),
        weight: 26,
      ),
    ]).animate(_controller);
    _opacity = _controller.drive(
      CurveTween(curve: const Interval(0, .66, curve: Curves.easeOut)),
    );
    if (widget.animate) _controller.forward();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => FadeTransition(
    opacity: widget.animate ? _opacity : kAlwaysCompleteAnimation,
    child: ScaleTransition(
      scale: widget.animate ? _scale : kAlwaysCompleteAnimation,
      child: widget.child,
    ),
  );
}

class _RecognitionBenefits extends StatelessWidget {
  const _RecognitionBenefits({required this.unlocked});

  final bool unlocked;

  static const _items = [
    (
      Icons.card_membership_outlined,
      'Certificate of Recognition',
      'Saved in the app. View and download anytime.',
    ),
    (
      Icons.workspace_premium_outlined,
      'Gallooner digital badge',
      'Added to your achievement collection.',
    ),
    (
      Icons.groups_outlined,
      'Donor appreciation activities',
      'May be organized by the MBD Team.',
    ),
    (
      Icons.favorite_border_rounded,
      'Public recognition',
      'Only with your consent.',
    ),
    (Icons.remove_rounded, 'Other MBD Team-approved initiatives', null),
  ];

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const _RecognitionIcon(Icons.calendar_today_outlined),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Semantics(
                    header: true,
                    child: Text(
                      'National Blood Donor Month',
                      style: palette.recognitionTitle,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Text(
          unlocked
              ? "You're eligible to be recognized"
              : 'As a Gallooner, you may be recognized with:',
          style: palette.supporting,
        ),
        const SizedBox(height: 8),
        if (!unlocked) ...[
          Text(
            'Reach ${GalloonerRecognition.requiredDonations} verified donations to become eligible.',
            style: palette.supportingTitle,
          ),
          const SizedBox(height: 8),
        ],
        for (final (index, (icon, label, description)) in _items.indexed) ...[
          if (index > 0) const _RecognitionDivider(),
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Row(
              children: [
                _RecognitionIcon(icon),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(label, style: palette.supportingTitle),
                      if (description != null)
                        Text(description, style: palette.caption),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
        const _RecognitionDivider(),
        const SizedBox(height: 12),
        Text(
          'Details will be announced once confirmed. Eligibility does not guarantee an invitation.',
          style: palette.caption,
        ),
      ],
    );
  }
}

class _RecognitionIcon extends StatelessWidget {
  const _RecognitionIcon(this.icon);

  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    return ExcludeSemantics(
      child: SizedBox.square(
        dimension: 34,
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: palette.goldWash,
            shape: BoxShape.circle,
            border: Border.all(color: palette.goldLine),
          ),
          child: Icon(icon, size: 17, color: palette.goldDeep),
        ),
      ),
    );
  }
}

class _RecognitionDivider extends StatelessWidget {
  const _RecognitionDivider();

  @override
  Widget build(BuildContext context) =>
      Divider(height: 1, thickness: 1, color: GalloonerTokens.of(context).line);
}
