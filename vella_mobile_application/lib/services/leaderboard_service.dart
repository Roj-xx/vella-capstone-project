import 'package:flutter/foundation.dart';

import '../core/models/leaderboard.dart';
import '../core/models/rewards_models.dart';
import 'leaderboard_mock_data.dart';

/// Provides the mock standings and keeps the demo visibility setting in memory.
class LeaderboardService extends ChangeNotifier {
  static final initialResults = _buildResults(visible: false);
  static final _joinedResults = _buildResults(visible: true);

  static final _currentDonor = mockLeaderboardDonors.firstWhere(
    (donor) => donor.id == mockLeaderboardCurrentDonorId,
  );

  LeaderboardResults _results = initialResults;

  LeaderboardResults get results => _results;

  void setVisibility(bool visible) {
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
