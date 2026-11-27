import 'package:flutter/foundation.dart';

import '../core/models/leaderboard.dart';
import '../core/models/rewards_models.dart';
import 'api_client.dart';
import 'rewards_service.dart';

enum LeaderboardPeriod {
  monthly('monthly', 'Monthly'),
  allTime('allTime', 'All-time');

  const LeaderboardPeriod(this.apiValue, this.label);

  final String apiValue;
  final String label;
}

/// Opt-in rankings from the Rewards API. Shows display names only; blood
/// donations are always ranked all-time.
class LeaderboardService extends ChangeNotifier {
  LeaderboardService({ApiClient? apiClient})
    : _apiClient = apiClient ?? ApiClient();

  final ApiClient _apiClient;

  /// App-wide instance used by the Rewards Hub; tests may replace it.
  static LeaderboardService shared = LeaderboardService();

  static final emptyResults = LeaderboardResults(
    visible: false,
    categories: Map.unmodifiable({
      for (final category in LeaderboardCategory.values)
        category: const CategoryRankings(entries: [], personalName: 'You'),
    }),
  );

  LeaderboardResults _results = emptyResults;
  LeaderboardPeriod _period = LeaderboardPeriod.allTime;

  LeaderboardResults get results => _results;
  LeaderboardPeriod get period => _period;

  static LeaderboardPeriod effectivePeriod(
    LeaderboardCategory category,
    LeaderboardPeriod period,
  ) => category == LeaderboardCategory.bloodDonations
      ? LeaderboardPeriod.allTime
      : period;

  Future<void> setPeriod(LeaderboardPeriod period) async {
    if (period == _period) return;
    _period = period;
    notifyListeners();
    await load();
  }

  Future<void> setVisibility(bool visible) async {
    await RewardsService().setLeaderboardOptIn(visible);
    await load();
  }

  Future<void> load() async {
    final me = RewardsService.current.value;
    final name = me?.displayName ?? 'You';
    final rankings = await Future.wait([
      for (final category in LeaderboardCategory.values)
        _fetch(category, name),
    ]);
    _results = LeaderboardResults(
      visible: me?.leaderboardOptIn ?? false,
      categories: Map.unmodifiable({
        for (final (index, category) in LeaderboardCategory.values.indexed)
          category: rankings[index],
      }),
    );
    notifyListeners();
  }

  Future<CategoryRankings> _fetch(
    LeaderboardCategory category,
    String personalName,
  ) async {
    final period = effectivePeriod(category, _period).apiValue;
    final response = await _apiClient.get(
      '/rewards/leaderboard?category=${category.name}&period=$period',
    );
    final data = Map<String, dynamic>.from(response['data'] as Map);
    LeaderboardEntry entry(Map row) => LeaderboardEntry(
      rank: (row['rank'] as num).toInt(),
      displayName: row['displayName'] as String? ?? 'Donor',
      score: (row['score'] as num).toInt(),
      isCurrentUser: row['isCurrentUser'] == true,
    );
    final current = data['currentUser'] as Map?;
    return CategoryRankings(
      entries: List.unmodifiable([
        for (final row in (data['rows'] as List? ?? const []))
          entry(row as Map),
      ]),
      personalName: personalName,
      personalRank: (current?['rank'] as num?)?.toInt(),
      personalScore: (current?['score'] as num?)?.toInt(),
    );
  }
}
