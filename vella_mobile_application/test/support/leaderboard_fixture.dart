import 'package:vella_mobileapp/core/models/leaderboard.dart';
import 'package:vella_mobileapp/core/models/rewards_models.dart';
import 'package:vella_mobileapp/services/leaderboard_service.dart';

const mockLeaderboardCurrentDonorId = 'maria';

/// Fictional all-time totals. Each donor appears in all four categories.
const mockLeaderboardDonors = [
  LeaderboardDonor(
    id: 'sunny',
    displayName: 'SunnyDrop',
    earnedXp: 933,
    verifiedDonations: 5,
    successfulReferrals: 7,
    uniqueQuizzesPassed: 17,
  ),
  LeaderboardDonor(
    id: 'red-river',
    displayName: 'RedRiver27',
    earnedXp: 829,
    verifiedDonations: 9,
    successfulReferrals: 8,
    uniqueQuizzesPassed: 12,
  ),
  LeaderboardDonor(
    id: 'maya',
    displayName: 'Maya_D',
    earnedXp: 721,
    verifiedDonations: 11,
    successfulReferrals: 9,
    uniqueQuizzesPassed: 11,
  ),
  LeaderboardDonor(
    id: 'ari',
    displayName: 'Ari_P',
    earnedXp: 718,
    verifiedDonations: 5,
    successfulReferrals: 18,
    uniqueQuizzesPassed: 9,
  ),
  LeaderboardDonor(
    id: 'nico',
    displayName: 'Nico_C',
    earnedXp: 718,
    verifiedDonations: 2,
    successfulReferrals: 27,
    uniqueQuizzesPassed: 13,
  ),
  LeaderboardDonor(
    id: 'lena',
    displayName: 'Lena_V',
    earnedXp: 710,
    verifiedDonations: 7,
    successfulReferrals: 9,
    uniqueQuizzesPassed: 28,
  ),
  LeaderboardDonor(
    id: 'joel',
    displayName: 'Joel_M',
    earnedXp: 710,
    verifiedDonations: 3,
    successfulReferrals: 10,
    uniqueQuizzesPassed: 21,
  ),
  LeaderboardDonor(
    id: 'kai',
    displayName: 'Kai_R',
    earnedXp: 702,
    verifiedDonations: 8,
    successfulReferrals: 6,
    uniqueQuizzesPassed: 8,
  ),
  LeaderboardDonor(
    id: 'tess',
    displayName: 'Tess_W',
    earnedXp: 702,
    verifiedDonations: 1,
    successfulReferrals: 22,
    uniqueQuizzesPassed: 18,
  ),
  LeaderboardDonor(
    id: 'dani',
    displayName: 'Dani_O',
    earnedXp: 694,
    verifiedDonations: 4,
    successfulReferrals: 4,
    uniqueQuizzesPassed: 16,
  ),
  LeaderboardDonor(
    id: 'mika',
    displayName: 'Mika_S',
    earnedXp: 694,
    verifiedDonations: 2,
    successfulReferrals: 6,
    uniqueQuizzesPassed: 15,
  ),
  LeaderboardDonor(
    id: mockLeaderboardCurrentDonorId,
    displayName: 'Maria S.',
    earnedXp: 420,
    verifiedDonations: 3,
    successfulReferrals: 10,
    uniqueQuizzesPassed: 2,
  ),
  LeaderboardDonor(
    id: 'rina',
    displayName: 'Rina_B',
    earnedXp: 416,
    verifiedDonations: 10,
    successfulReferrals: 4,
    uniqueQuizzesPassed: 7,
  ),
  LeaderboardDonor(
    id: 'sam',
    displayName: 'Sam_T',
    earnedXp: 404,
    verifiedDonations: 2,
    successfulReferrals: 2,
    uniqueQuizzesPassed: 4,
  ),
  LeaderboardDonor(
    id: 'bea',
    displayName: 'Bea_L',
    earnedXp: 398,
    verifiedDonations: 1,
    successfulReferrals: 3,
    uniqueQuizzesPassed: 24,
  ),
  LeaderboardDonor(
    id: 'noah',
    displayName: 'Noah_J',
    earnedXp: 380,
    verifiedDonations: 4,
    successfulReferrals: 4,
    uniqueQuizzesPassed: 3,
  ),
  LeaderboardDonor(
    id: 'ivy',
    displayName: 'Ivy_M',
    earnedXp: 380,
    verifiedDonations: 2,
    successfulReferrals: 1,
    uniqueQuizzesPassed: 2,
  ),
];


/// Sample standings with visibility kept in memory (no network).
class FakeLeaderboardService extends LeaderboardService {
  static final initialResults = _buildResults(visible: false);
  static final _joinedResults = _buildResults(visible: true);

  static final _currentDonor = mockLeaderboardDonors.firstWhere(
    (donor) => donor.id == mockLeaderboardCurrentDonorId,
  );

  LeaderboardResults _results = initialResults;

  @override
  LeaderboardResults get results => _results;

  @override
  Future<void> load() async {}

  @override
  Future<void> setVisibility(bool visible) async {
    if (visible == _results.visible) return;
    _results = visible ? _joinedResults : initialResults;
    notifyListeners();
  }

  static LeaderboardResults _buildResults({required bool visible}) {
    return LeaderboardResults(
      visible: visible,
      categories: Map.unmodifiable({
        for (final category in LeaderboardCategory.values)
          category: _rankCategory(category, includeCurrentDonor: visible),
      }),
    );
  }

  static CategoryRankings _rankCategory(
    LeaderboardCategory category, {
    required bool includeCurrentDonor,
  }) {
    final standings = mockLeaderboardDonors
        .where((donor) => includeCurrentDonor || donor.id != _currentDonor.id)
        .map((donor) => (donor: donor, score: donor.scoreFor(category)))
        .where((entry) => entry.score > 0)
        .toList();

    standings.sort((first, second) {
      final scoreOrder = second.score.compareTo(first.score);
      return scoreOrder != 0
          ? scoreOrder
          : first.donor.id.compareTo(second.donor.id);
    });

    final entries = <LeaderboardEntry>[];
    int? previousScore;
    var rank = 0;
    for (final (index, entry) in standings.indexed) {
      if (entry.score != previousScore) rank = index + 1;
      previousScore = entry.score;
      entries.add(
        LeaderboardEntry(
          rank: rank,
          displayName: entry.donor.displayName,
          score: entry.score,
          isCurrentUser: entry.donor.id == _currentDonor.id,
        ),
      );
    }

    final personalScore = _currentDonor.scoreFor(category);
    return CategoryRankings(
      entries: List.unmodifiable(entries),
      personalName: _currentDonor.displayName,
      personalScore: personalScore,
      personalRank: personalScore > 0
          ? standings.where((entry) => entry.score > personalScore).length + 1
          : null,
    );
  }
}
