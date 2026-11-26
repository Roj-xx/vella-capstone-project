import 'rewards_models.dart';

enum LeaderboardCategory {
  overallXp('Overall XP', 'XP'),
  bloodDonations('Blood Donations', 'donations'),
  referrals('Referrals', 'referrals'),
  learning('Learning', 'quizzes');

  const LeaderboardCategory(this.label, this.unit);

  final String label;
  final String unit;

  String get emptyMessage => switch (this) {
    LeaderboardCategory.overallXp => 'No cumulative XP rankings yet.',
    LeaderboardCategory.bloodDonations => 'No verified donation rankings yet.',
    LeaderboardCategory.referrals => 'No successful referral rankings yet.',
    LeaderboardCategory.learning => 'No quiz rankings yet.',
  };
}

class LeaderboardDonor {
  const LeaderboardDonor({
    required this.id,
    required this.displayName,
    required this.earnedXp,
    required this.verifiedDonations,
    required this.successfulReferrals,
    required this.uniqueQuizzesPassed,
  });

  final String id;
  final String displayName;
  final int earnedXp;
  final int verifiedDonations;
  final int successfulReferrals;
  final int uniqueQuizzesPassed;

  int scoreFor(LeaderboardCategory category) => switch (category) {
    LeaderboardCategory.overallXp => earnedXp,
    LeaderboardCategory.bloodDonations => verifiedDonations,
    LeaderboardCategory.referrals => successfulReferrals,
    LeaderboardCategory.learning => uniqueQuizzesPassed,
  };
}

class LeaderboardResults {
  const LeaderboardResults({required this.visible, required this.categories});

  final bool visible;
  final Map<LeaderboardCategory, CategoryRankings> categories;

  LeaderboardPreview get preview {
    final overall = categories[LeaderboardCategory.overallXp]!;
    return LeaderboardPreview(
      category: LeaderboardCategory.overallXp.label,
      period: 'All-Time',
      rank: visible ? overall.personalRank ?? 0 : 0,
      totalParticipants: overall.entries.length,
      xp: overall.personalScore ?? 0,
      currentUserName: overall.personalName,
      topEntries: overall.entries,
    );
  }
}

class CategoryRankings {
  const CategoryRankings({
    required this.entries,
    required this.personalName,
    this.personalRank,
    this.personalScore,
  });

  final List<LeaderboardEntry> entries;
  final String personalName;
  final int? personalRank;
  final int? personalScore;
}
