import 'api_client.dart';
import '../core/models/rewards_models.dart';

/// Reserved for authenticated Rewards Hub API calls.
class RewardsService {
  RewardsService({ApiClient? apiClient})
      : _apiClient = apiClient ?? ApiClient();

  final ApiClient _apiClient;

  ApiClient get apiClient => _apiClient;

  Future<RewardsOverview> getMockOverview() async {
    await Future<void>.delayed(const Duration(milliseconds: 250));

    return const RewardsOverview(
      totalXp: 420,
      currentLevel: 3,
      currentLevelStartXp: 250,
      nextLevelXp: 500,
      xpToNextLevel: 80,
      verifiedCompletedDonations: 5,
      galloonerRequiredDonations: 8,
      galloonerStatus: 'In Progress',
      achievements: [
        AchievementProgress(
          title: 'Blood Donation',
          description: 'Progress from verified blood donations.',
          currentCount: 5,
          tierThresholds: [1, 3, 5],
          unlockedTiers: {
            AchievementTier.bronze,
            AchievementTier.silver,
            AchievementTier.gold,
          },
        ),
        AchievementProgress(
          title: 'Successful Referrals',
          description: 'Progress from successful donor referrals.',
          currentCount: 2,
          tierThresholds: [1, 3, 5],
          unlockedTiers: {AchievementTier.bronze},
        ),
        AchievementProgress(
          title: 'Learning Quizzes',
          description: 'Progress from passed learning quizzes.',
          currentCount: 4,
          tierThresholds: [1, 3, 5],
          unlockedTiers: {
            AchievementTier.bronze,
            AchievementTier.silver,
          },
        ),
      ],
      recognitions: [
        RecognitionPreview(
          title: 'Gallooner milestone',
          description: 'Eight verified completed donations unlock recognition.',
          isUnlocked: false,
        ),
        RecognitionPreview(
          title: 'Consistent lifesaver',
          description: 'Keep contributing to reach future milestones.',
          isUnlocked: false,
        ),
      ],
      leaderboard: LeaderboardPreview(
        category: 'Overall XP',
        period: 'Monthly',
        rank: 12,
        totalParticipants: 86,
        xp: 420,
      ),
    );
  }
}
