import 'package:vella_mobileapp/core/models/gallooner_recognition.dart';
import 'package:vella_mobileapp/core/models/rewards_models.dart';
import 'package:vella_mobileapp/services/leaderboard_service.dart';
import 'package:vella_mobileapp/services/rewards_service.dart';
import 'package:vella_mobileapp/widgets/rewards/rewards_preview_data.dart';

import 'leaderboard_fixture.dart';

export 'leaderboard_fixture.dart';

// Sample rewards data for widget tests (formerly shipped as app mocks).

final mockGallooner = GalloonerRecognition(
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


List<SpecialBadge> mockSpecialBadges() {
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
          isEarned: mockGallooner.isUnlocked,
          earnedAt: mockGallooner.issuedAt,
        ),
        _ => SpecialBadge(kind: kind),
      },
  ];
}

RewardsOverview mockOverview() {
  final verifiedDonations = mockGallooner.donations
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
        isUnlocked: mockGallooner.isUnlocked,
      ),
    ],
    leaderboard: FakeLeaderboardService.initialResults.preview,
  );
}

const _milestoneName = 'Gallooner';
const _targetDonations = 8;
const _noDonations = (
  name: _milestoneName,
  verifiedDonations: 0,
  targetDonations: _targetDonations,
);

const RewardsSnapshotData rewardsOverviewMock = (
  level: 3,
  xp: 420,
  levelStartXp: 250,
  nextLevelXp: 500,
  xpToNextLevel: 80,
  milestone: (
    name: _milestoneName,
    verifiedDonations: 3,
    targetDonations: _targetDonations,
  ),
);

const RewardsSnapshotData zeroXpRewardsOverviewMock = (
  level: 1,
  xp: 0,
  levelStartXp: 0,
  nextLevelXp: 100,
  xpToNextLevel: 100,
  milestone: _noDonations,
);

const RewardsSnapshotData maxLevelRewardsOverviewMock = (
  level: 5,
  xp: 1250,
  levelStartXp: 1000,
  nextLevelXp: null,
  xpToNextLevel: 0,
  milestone: (
    name: _milestoneName,
    verifiedDonations: _targetDonations,
    targetDonations: _targetDonations,
  ),
);

final RewardsSnapshotData zeroDonationsRewardsOverviewMock = (
  level: rewardsOverviewMock.level,
  xp: rewardsOverviewMock.xp,
  levelStartXp: rewardsOverviewMock.levelStartXp,
  nextLevelXp: rewardsOverviewMock.nextLevelXp,
  xpToNextLevel: rewardsOverviewMock.xpToNextLevel,
  milestone: _noDonations,
);

RewardsSnapshotData homeRewardsOverview() => rewardsOverviewMock;

GalloonerRecognition? homeRewardsMockJourney(RewardsSnapshotData overview) =>
    overview == rewardsOverviewMock
    ? mockGallooner
    : null;

const samplePoints = [
  PreviewPoints(
    title: 'Donations',
    detail: 'Blood donation verified · Mar 12',
    pending: '1 pending verification',
    art: PreviewArtwork.donation,
    activities: [
      (title: 'Blood donation verified', detail: 'Mar 12', xp: 100),
      (
        title: 'Responded to request',
        detail: 'Mar 20 · awaiting verification',
        xp: null,
      ),
    ],
  ),
  PreviewPoints(
    title: 'Referrals',
    detail: 'Referral completed · Mar 08',
    pending: '1 waiting for first donation',
    art: PreviewArtwork.referral,
    activities: [
      (title: 'Referral completed', detail: 'Mar 08', xp: 25),
      (
        title: 'Ana registered',
        detail: 'Mar 15 · waiting for first donation',
        xp: null,
      ),
    ],
  ),
  PreviewPoints(
    title: 'Quizzes',
    detail: '3 learning quizzes completed',
    art: PreviewArtwork.quiz,
    activities: [
      (title: 'Blood types and safety', detail: 'Mar 10', xp: 10),
      (title: 'Pre-donation tips', detail: 'Mar 04', xp: 10),
      (title: 'Who can donate', detail: 'Mar 02', xp: 10),
    ],
  ),
];

/// Sample donor rewards, as the API would return them.
RewardsMe mockRewardsMe() => RewardsMe(
  overview: mockOverview(),
  recognition: mockGallooner,
  specialBadges: mockSpecialBadges(),
  galloonerStatus: mockGallooner.isUnlocked ? 'verified' : 'in_progress',
  displayName: 'Maria S.',
  referralCode: 'VL-1A2B3C',
  leaderboardOptIn: false,
  passedQuizIds: const {},
);

/// Points every rewards screen at sample data instead of the network.
void installRewardsFixtures() {
  RewardsService.current.value = mockRewardsMe();
  LeaderboardService.shared = FakeLeaderboardService();
  RewardsPreviewData.points = samplePoints;
  RewardsPreviewData.referralCode = 'MARIA-VELLA';
  RewardsPreviewData.referralSummary = '1 successful referral · 25 XP earned';
  RewardsPreviewData.referralGoal = '1 of 10 referrals to your Bronze badge';
  RewardsPreviewData.referralProgress = 1 / 10;
}
