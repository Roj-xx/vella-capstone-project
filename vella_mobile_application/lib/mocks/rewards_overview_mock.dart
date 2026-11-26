import '../core/models/gallooner_recognition.dart';
import '../core/models/rewards_models.dart';
import '../services/rewards_service.dart';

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

RewardsSnapshotData homeRewardsOverview() {
  // ignore: todo
  // TODO: replace mock with real API
  return rewardsOverviewMock;
}

GalloonerRecognition? homeRewardsMockJourney(RewardsSnapshotData overview) =>
    overview == rewardsOverviewMock
    ? RewardsService().getMockGalloonerRecognition()
    : null;
