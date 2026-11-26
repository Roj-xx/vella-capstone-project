import 'package:flutter/material.dart';

import '../../core/modals/app_modal.dart';
import '../../core/models/rewards_models.dart';
import 'rewards_art.dart';

class RecognitionPreviewSection extends StatelessWidget {
  const RecognitionPreviewSection({super.key, required this.recognitions});

  final List<RecognitionPreview> recognitions;

  void _onViewAll(BuildContext context) {
    AppModal.showMessage(
      context: context,
      title: 'Donor Recognition Collection',
      message:
          'VELLA celebrates lifesaving contributions with official certificates and awards authorized by the MBD Team. '
          'Certificates are issued following verified milestone reviews according to approved recognition rules.',
      actionText: 'Got It',
    );
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Semantics(
          header: true,
          child: Text(
            'Donor Recognition',
            style: rewardsType(24, weight: FontWeight.w700, spacing: -.55),
          ),
        ),
        const SizedBox(height: 4),
        Text(
          'Certificates & milestone awards',
          style: rewardsType(13, color: const Color(0xFF6B7280)),
        ),
        const SizedBox(height: 13),
        for (final recognition in recognitions)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: _AwardPreview(recognition: recognition),
          ),
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: TextButton(
            onPressed: () => _onViewAll(context),
            style: TextButton.styleFrom(foregroundColor: rewardsMaroon),
            child: const Text('How awards work'),
          ),
        ),
      ],
    );
  }
}

class _AwardPreview extends StatelessWidget {
  const _AwardPreview({required this.recognition});

  final RecognitionPreview recognition;

  @override
  Widget build(BuildContext context) {
    final unlocked = recognition.isUnlocked;
    final accent = unlocked ? const Color(0xFF79501C) : const Color(0xFF5C5565);
    return Container(
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: unlocked ? const Color(0xFFFFF5DE) : const Color(0xFFF2EFF4),
        border: Border.all(
          color: unlocked ? const Color(0xFFE7C478) : const Color(0xFFE4DEE8),
        ),
        borderRadius: BorderRadius.circular(19),
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final compact =
              constraints.maxWidth < 225 ||
              MediaQuery.textScalerOf(context).scale(14) > 21;
          final art = _CertificateArtwork(unlocked: unlocked);
          final details = Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 4,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  Icon(
                    unlocked
                        ? Icons.verified_rounded
                        : Icons.lock_outline_rounded,
                    color: accent,
                    size: 14,
                  ),
                  Text(
                    unlocked ? 'Eligible' : 'Locked',
                    style: rewardsType(
                      11,
                      color: accent,
                      weight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 5),
              Text(
                recognition.title,
                style: rewardsType(15, weight: FontWeight.w700),
              ),
              const SizedBox(height: 4),
              Text(
                recognition.description,
                style: rewardsType(12, color: accent, height: 1.35),
              ),
            ],
          );
          return compact
              ? Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [art, const SizedBox(height: 10), details],
                )
              : Row(
                  children: [
                    art,
                    const SizedBox(width: 13),
                    Expanded(child: details),
                  ],
                );
        },
      ),
    );
  }
}

class _CertificateArtwork extends StatelessWidget {
  const _CertificateArtwork({required this.unlocked});

  final bool unlocked;

  @override
  Widget build(BuildContext context) {
    final frame = unlocked ? const Color(0xFFBA883E) : const Color(0xFF918497);
    final paper = unlocked ? const Color(0xFFFFFAED) : const Color(0xFFF9F6F9);

    return ExcludeSemantics(
      child: Container(
        width: 100,
        height: 81,
        padding: const EdgeInsets.all(5),
        decoration: BoxDecoration(
          color: paper,
          borderRadius: BorderRadius.circular(5),
          border: Border.all(color: frame, width: 2),
          boxShadow: [
            BoxShadow(
              color: frame.withValues(alpha: .24),
              blurRadius: 8,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: DecoratedBox(
          decoration: BoxDecoration(
            border: Border.all(color: frame.withValues(alpha: .64)),
          ),
          child: Stack(
            children: [
              for (final alignment in [
                Alignment.topLeft,
                Alignment.topRight,
                Alignment.bottomLeft,
                Alignment.bottomRight,
              ])
                Align(
                  alignment: alignment,
                  child: Icon(Icons.diamond_outlined, size: 8, color: frame),
                ),
              Align(
                alignment: Alignment.topCenter,
                child: Padding(
                  padding: const EdgeInsets.only(top: 7),
                  child: Text(
                    'VELLA',
                    textScaler: TextScaler.noScaling,
                    style: rewardsType(
                      9,
                      color: frame,
                      weight: FontWeight.w700,
                      spacing: 1.4,
                    ),
                  ),
                ),
              ),
              Align(
                alignment: Alignment.bottomCenter,
                child: RewardEmblem(
                  size: 40,
                  metal: RewardMetal.gold,
                  shape: RewardEmblemShape.medallion,
                  face: rewardsMaroon,
                  icon: Icons.favorite_rounded,
                  muted: !unlocked,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
