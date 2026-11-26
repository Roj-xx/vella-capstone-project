import '../core/models/gallooner_recognition.dart';
import '../core/models/rewards_models.dart';
import 'api_client.dart';
import 'leaderboard_service.dart';

/// Reserved for authenticated Rewards Hub API calls.
class RewardsService {
  RewardsService({ApiClient? apiClient})
    : _apiClient = apiClient ?? ApiClient();

  final ApiClient _apiClient;

  ApiClient get apiClient => _apiClient;

  static final _mockGallooner = GalloonerRecognition(
    donations: [
      DonationJourneyEntry(
        ordinal: 1,
        status: DonationJourneyStatus.verified,
        date: DateTime(2024, 10, 10),
        venue: 'MBD in MPH V',
        location: 'MPH · Boac',
      ),
      DonationJourneyEntry(
        ordinal: 2,
        status: DonationJourneyStatus.verified,
        date: DateTime(2025, 1, 24),
        venue: 'Marinduque Capitol Drive',
        location: 'Capitol Compound · Boac',
      ),
      DonationJourneyEntry(
        ordinal: 3,
        status: DonationJourneyStatus.verified,
        date: DateTime(2025, 3, 12),
        venue: 'Gasan Community Drive',
        location: 'Municipal Hall · Gasan',
      ),
      const DonationJourneyEntry(
        ordinal: 4,
        status: DonationJourneyStatus.pending,
        venue: 'Mogpog Blood Drive',
        location: 'Covered Court · Mogpog',
      ),
    ],
  );

  GalloonerRecognition getMockGalloonerRecognition() => _mockGallooner;

  List<SpecialBadge> getMockSpecialBadges() {
    final sampleDate = DateTime(2025, 3, 12);
    return [
      for (final kind in SpecialBadgeKind.values)
        switch (kind) {
          SpecialBadgeKind.firstTimeDonor ||
          SpecialBadgeKind.verifiedDonor ||
          SpecialBadgeKind.screenedAndReady => SpecialBadge(
            kind: kind,
            isEarned: true,
            earnedAt: sampleDate,
          ),
          SpecialBadgeKind.campaignEvent => SpecialBadge(
            kind: kind,
            isEarned: true,
            isNew: true,
          ),
          SpecialBadgeKind.gallooner => SpecialBadge(
            kind: kind,
            isEarned: _mockGallooner.isUnlocked,
            earnedAt: _mockGallooner.issuedAt,
          ),
          _ => SpecialBadge(kind: kind),
        },
    ];
  }

  RewardsOverview getMockOverview() {
    final verifiedDonations = _mockGallooner.donations
        .where((entry) => entry.status == DonationJourneyStatus.verified)
        .toList();
    return RewardsOverview.fromXp(
      totalXp: 420,
      verifiedCompletedDonations: verifiedDonations.length,
      galloonerRequiredDonations: GalloonerRecognition.requiredDonations,
      galloonerStatus: 'In Progress',
      achievements: [
        AchievementProgress(
          title: 'Blood Donations',
          description: 'Completed donations verified by the MBD Team.',
          currentCount: verifiedDonations.length,
          tierThresholds: AchievementProgress.bloodDonationThresholds,
          unlockedTiers: {
            for (final (index, tier) in AchievementTier.values.indexed)
              if (verifiedDonations.length >=
                  AchievementProgress.bloodDonationThresholds[index])
                tier,
          },
          earnedAt: {
            for (final (index, tier) in AchievementTier.values.indexed)
              tier: ?verifiedDonations
                  .elementAtOrNull(
                    AchievementProgress.bloodDonationThresholds[index] - 1,
                  )
                  ?.date,
          },
        ),
        AchievementProgress(
          title: 'Successful Referrals',
          description: 'Donor referrals that were successfully completed.',
          currentCount: 10,
          tierThresholds: const [10, 25, 50],
          unlockedTiers: const {AchievementTier.bronze},
          earnedAt: {AchievementTier.bronze: DateTime(2025, 4, 8)},
        ),
        const AchievementProgress(
          title: 'Learning Quizzes',
          description: 'Quizzes you passed in Learn.',
          currentCount: 2,
          tierThresholds: [5, 15, 30],
          unlockedTiers: {},
        ),
      ],
      recognitions: [
        RecognitionPreview(
          title: 'Gallooner Milestone Recognition',
          description:
              'Recognizes eight completed donations verified by the MBD Team.',
          isUnlocked: _mockGallooner.isUnlocked,
        ),
      ],
      leaderboard: LeaderboardService.initialResults.preview,
    );
  }
}
