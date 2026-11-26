enum AchievementTier {
  bronze('Bronze'),
  silver('Silver'),
  gold('Gold');

  const AchievementTier(this.label);

  final String label;
}

typedef RewardsSnapshotData = ({
  int level,
  int xp,
  int levelStartXp,
  int? nextLevelXp,
  int xpToNextLevel,
  ({String name, int verifiedDonations, int targetDonations}) milestone,
});

extension RewardsSnapshotProgress on RewardsSnapshotData {
  double get levelProgress {
    final next = nextLevelXp;
    if (next == null) return 1.0;
    final range = next - levelStartXp;
    if (range <= 0) return 0.0;
    return ((xp - levelStartXp) / range).clamp(0.0, 1.0);
  }

  RewardsOverview toOverview() => RewardsOverview(
    totalXp: xp,
    currentLevel: level,
    currentLevelStartXp: levelStartXp,
    nextLevelXp: nextLevelXp ?? levelStartXp,
    xpToNextLevel: xpToNextLevel,
    verifiedCompletedDonations: milestone.verifiedDonations,
    galloonerRequiredDonations: milestone.targetDonations,
    galloonerStatus: milestone.verifiedDonations >= milestone.targetDonations
        ? 'Eligible for validation'
        : 'In Progress',
    achievements: const [],
    recognitions: const [],
    leaderboard: LeaderboardPreview(
      category: 'Overall XP',
      period: 'All time',
      rank: 0,
      totalParticipants: 0,
      xp: xp,
    ),
  );
}

class RewardsOverview {
  static const levelStarts = [0, 100, 250, 500, 1000];

  final int totalXp;
  final int currentLevel;
  final int currentLevelStartXp;
  final int nextLevelXp;
  final int xpToNextLevel;
  final int? verifiedCompletedDonations;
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

  factory RewardsOverview.fromXp({
    required int totalXp,
    required int? verifiedCompletedDonations,
    required int galloonerRequiredDonations,
    required String galloonerStatus,
    required List<AchievementProgress> achievements,
    required List<RecognitionPreview> recognitions,
    required LeaderboardPreview leaderboard,
  }) {
    final levelIndex = totalXp < 0
        ? 0
        : levelStarts.lastIndexWhere((start) => totalXp >= start);
    final isMax = levelIndex == levelStarts.length - 1;
    final nextThreshold = levelStarts[isMax ? levelIndex : levelIndex + 1];
    return RewardsOverview(
      totalXp: totalXp,
      currentLevel: levelIndex + 1,
      currentLevelStartXp: levelStarts[levelIndex],
      nextLevelXp: nextThreshold,
      xpToNextLevel: isMax ? 0 : nextThreshold - totalXp,
      verifiedCompletedDonations: verifiedCompletedDonations,
      galloonerRequiredDonations: galloonerRequiredDonations,
      galloonerStatus: galloonerStatus,
      achievements: achievements,
      recognitions: recognitions,
      leaderboard: leaderboard,
    );
  }

  bool get isMaxLevel => currentLevel >= levelStarts.length;

  double get levelProgress {
    if (isMaxLevel) return 1.0;
    final range = nextLevelXp - currentLevelStartXp;
    if (range <= 0) return 1.0;
    return ((totalXp - currentLevelStartXp) / range).clamp(0.0, 1.0);
  }

  double? get galloonerProgress {
    final count = verifiedCompletedDonations;
    return count == null
        ? null
        : (count / galloonerRequiredDonations).clamp(0.0, 1.0);
  }

  int? get galloonerRemainingDonations {
    final count = verifiedCompletedDonations;
    return count == null
        ? null
        : (galloonerRequiredDonations - count).clamp(
            0,
            galloonerRequiredDonations,
          );
  }
}

class AchievementProgress {
  static const bloodDonationThresholds = [3, 5, 8];

  final String title;
  final String description;
  final int currentCount;
  final List<int> tierThresholds;
  final Set<AchievementTier> unlockedTiers;
  final Map<AchievementTier, DateTime> earnedAt;

  const AchievementProgress({
    required this.title,
    required this.description,
    required this.currentCount,
    required this.tierThresholds,
    required this.unlockedTiers,
    this.earnedAt = const {},
  });

  bool isTierUnlocked(AchievementTier tier) => unlockedTiers.contains(tier);

  int thresholdFor(AchievementTier tier) {
    switch (tier) {
      case AchievementTier.bronze:
        return tierThresholds.isNotEmpty ? tierThresholds[0] : 0;
      case AchievementTier.silver:
        return tierThresholds.length > 1 ? tierThresholds[1] : 0;
      case AchievementTier.gold:
        return tierThresholds.length > 2 ? tierThresholds[2] : 0;
    }
  }

  AchievementTier? get nextTier {
    if (!unlockedTiers.contains(AchievementTier.bronze)) {
      return AchievementTier.bronze;
    }
    if (!unlockedTiers.contains(AchievementTier.silver)) {
      return AchievementTier.silver;
    }
    if (!unlockedTiers.contains(AchievementTier.gold)) {
      return AchievementTier.gold;
    }
    return null;
  }

  int get remainingForNextTier {
    final next = nextTier;
    if (next == null) return 0;
    final target = thresholdFor(next);
    return (target - currentCount).clamp(0, target);
  }
}

enum SpecialBadgeKind {
  firstTimeDonor('first_time_donor', 'First-Time Donor'),
  verifiedDonor('verified_donor', 'Verified Donor'),
  screenedAndReady('screened_and_ready', 'Screened and Ready'),
  lifelineResponder('lifeline_responder', 'Lifeline Responder'),
  firstReferral('first_referral', 'First Referral'),
  gallooner('gallooner', 'Gallooner'),
  campaignEvent('campaign_event', 'Campaign / Event', awardType: 'Event-based'),
  mbdSpecialRecognition(
    'mbd_special_recognition',
    'MBD Special Recognition',
    awardType: 'MBD Team',
  );

  const SpecialBadgeKind(
    this.assetName,
    this.title, {
    this.awardType = 'Automatic',
  });

  final String assetName;
  final String title;
  final String awardType;
}

class SpecialBadge {
  const SpecialBadge({
    required this.kind,
    this.isEarned = false,
    this.earnedAt,
    this.isNew = false,
  });

  final SpecialBadgeKind kind;
  final bool isEarned;
  final DateTime? earnedAt;
  final bool isNew;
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

class LeaderboardEntry {
  final int rank;
  final String displayName;
  final String? username;
  final String? avatarUrl;
  final int score;
  final bool isCurrentUser;

  const LeaderboardEntry({
    required this.rank,
    required this.displayName,
    required this.score,
    this.username,
    this.avatarUrl,
    this.isCurrentUser = false,
  });
}

class LeaderboardPreview {
  final String category;
  final String period;
  final int rank;
  final int totalParticipants;
  final int xp;
  final List<LeaderboardEntry> topEntries;
  final String currentUserName;
  final String? currentUsername;
  final String? currentAvatarUrl;
  final int currentUserScore;
  final List<LeaderboardPreview> otherViews;

  const LeaderboardPreview({
    required this.category,
    required this.period,
    required this.rank,
    required this.totalParticipants,
    required this.xp,
    this.topEntries = const [],
    this.currentUserName = 'You',
    this.currentUsername,
    this.currentAvatarUrl,
    int? currentUserScore,
    this.otherViews = const [],
  }) : currentUserScore = currentUserScore ?? xp;

  LeaderboardPreview? forFilters(String period, String category) {
    if (this.period == period && this.category == category) return this;
    for (final view in otherViews) {
      if (view.period == period && view.category == category) return view;
    }
    return null;
  }
}
