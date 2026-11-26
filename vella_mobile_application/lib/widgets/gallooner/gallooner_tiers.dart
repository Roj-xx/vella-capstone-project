import 'package:flutter/material.dart';

import '../../core/models/gallooner_recognition.dart';
import '../../core/models/rewards_models.dart';
import '../rewards/badge_artwork.dart';
import 'gallooner_tokens.dart';

class GalloonerTiers extends StatelessWidget {
  const GalloonerTiers({super.key, required this.recognition});

  final GalloonerRecognition recognition;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    const tiers = AchievementTier.values;
    const thresholds = AchievementProgress.bloodDonationThresholds;
    final verified = recognition.donations
        .where((entry) => entry.status == DonationJourneyStatus.verified)
        .toList();
    final earned = thresholds.where((count) => verified.length >= count).length;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          spacing: 8,
          runSpacing: 4,
          children: [
            Semantics(
              header: true,
              child: Text('Your tiers', style: palette.sectionTitle),
            ),
            Text('$earned of ${tiers.length} earned', style: palette.caption),
          ],
        ),
        const SizedBox(height: 16),
        LayoutBuilder(
          builder: (context, constraints) {
            return Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (final (index, tier) in tiers.indexed)
                  Expanded(
                    child: _TierMilestone(
                      tier: tier,
                      threshold: thresholds[index],
                      earned: index < earned,
                      upcoming: index == earned,
                      achievedOn: verified
                          .elementAtOrNull(thresholds[index] - 1)
                          ?.date,
                      verified: verified.length,
                    ),
                  ),
              ],
            );
          },
        ),
      ],
    );
  }
}

class _TierMilestone extends StatelessWidget {
  const _TierMilestone({
    required this.tier,
    required this.threshold,
    required this.earned,
    required this.upcoming,
    required this.achievedOn,
    required this.verified,
  });

  final AchievementTier tier;
  final int threshold;
  final bool earned;
  final bool upcoming;
  final DateTime? achievedOn;
  final int verified;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    final date = achievedOn;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 3),
      child: Column(
        children: [
          SizedBox.square(
            dimension: 74,
            child: Stack(
              alignment: Alignment.center,
              children: [
                if (earned)
                  const DecoratedBox(
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      boxShadow: [
                        BoxShadow(color: Color(0x34BD7438), blurRadius: 20),
                      ],
                    ),
                    child: SizedBox.square(dimension: 52),
                  ),
                CircleAvatar(radius: 26, backgroundColor: palette.bg),
                SizedBox.square(
                  dimension: 66,
                  child: Opacity(
                    opacity: earned
                        ? 1
                        : upcoming
                        ? .86
                        : .56,
                    child: BadgeArtwork(
                      category: BadgeCategory.blood,
                      tier: tier,
                    ),
                  ),
                ),
                PositionedDirectional(
                  end: 2,
                  bottom: 1,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: earned
                          ? palette.success
                          : upcoming
                          ? palette.goldDeep
                          : const Color(0xFF746A65),
                      border: Border.all(color: palette.bg, width: 1.5),
                    ),
                    child: SizedBox.square(
                      dimension: 18,
                      child: Icon(
                        earned
                            ? Icons.check_rounded
                            : upcoming
                            ? Icons.schedule_rounded
                            : Icons.lock_outline_rounded,
                        size: 10,
                        color: palette.surface,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 9),
          Text(
            tier.label,
            textAlign: TextAlign.center,
            style: palette.donationTitle,
          ),
          if (upcoming) ...[
            const SizedBox(height: 3),
            SizedBox(
              width: 42,
              child: LinearProgressIndicator(
                value: verified / threshold,
                minHeight: 3,
                color: palette.brand,
                backgroundColor: palette.track,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ],
          const SizedBox(height: 2),
          Text(
            earned
                ? date == null
                      ? 'Earned'
                      : MaterialLocalizations.of(
                          context,
                        ).formatShortMonthDay(date)
                : upcoming
                ? '${threshold - verified} more to go'
                : 'Requires $threshold',
            textAlign: TextAlign.center,
            style: palette.caption,
          ),
        ],
      ),
    );
  }
}
