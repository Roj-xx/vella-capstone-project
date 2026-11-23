enum AchievementTier {
  bronze,
  silver,
  gold,
}

class RewardsOverview {
  final int totalXp;
  final int currentLevel;
  final int currentLevelStartXp;
  final int nextLevelXp;
  final int xpToNextLevel;
  final int verifiedCompletedDonations;
  final int galloonerRequiredDonations;
  final String galloonerStatus;
  final List<AchievementProgress> achievements;
  final List<RecognitionPreview> recognitions;
  final LeaderboardPreview leaderboard;

  const RewardsOverview({
    required this.totalXp,
    required this.currentLevel,
    required this.currentLevelStartXp,
    required this.nextLevelXp,
    required this.xpToNextLevel,
    required this.verifiedCompletedDonations,
    required this.galloonerRequiredDonations,
    required this.galloonerStatus,
    required this.achievements,
    required this.recognitions,
    required this.leaderboard,
  });

  double get levelProgress {
    final range = nextLevelXp - currentLevelStartXp;
    if (range <= 0) return 1;
    return ((totalXp - currentLevelStartXp) / range).clamp(0.0, 1.0);
  }

  double get galloonerProgress =>
      (verifiedCompletedDonations / galloonerRequiredDonations)
          .clamp(0.0, 1.0);
}

class AchievementProgress {
  final String title;
  final String description;
  final int currentCount;
  final List<int> tierThresholds;
  final Set<AchievementTier> unlockedTiers;

  const AchievementProgress({
    required this.title,
    required this.description,
    required this.currentCount,
    required this.tierThresholds,
    required this.unlockedTiers,
  });
}

class RecognitionPreview {
  final String title;
  final String description;
  final bool isUnlocked;

  const RecognitionPreview({
    required this.title,
    required this.description,
    required this.isUnlocked,
  });
}

class LeaderboardPreview {
  final String category;
  final String period;
  final int rank;
  final int totalParticipants;
  final int xp;

  const LeaderboardPreview({
    required this.category,
    required this.period,
    required this.rank,
    required this.totalParticipants,
    required this.xp,
  });
}

