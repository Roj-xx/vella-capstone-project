import 'package:flutter/foundation.dart';

import '../core/models/gallooner_recognition.dart';
import '../core/models/rewards_models.dart';
import '../widgets/profile/donor_status.dart';
import '../widgets/rewards/rewards_preview_data.dart';
import 'api_client.dart';
import 'user_session.dart';

/// The signed-in donor's rewards, as computed by the backend.
class RewardsMe {
  const RewardsMe({
    required this.overview,
    required this.recognition,
    required this.specialBadges,
    required this.galloonerStatus,
    required this.displayName,
    required this.referralCode,
    required this.leaderboardOptIn,
    required this.passedQuizIds,
  });

  final RewardsOverview overview;
  final GalloonerRecognition recognition;
  final List<SpecialBadge> specialBadges;

  /// `in_progress`, `awaiting` (8 donations, staff not yet confirmed) or
  /// `verified`.
  final String galloonerStatus;
  final String displayName;
  final String referralCode;
  final bool leaderboardOptIn;
  final Set<String> passedQuizIds;

  /// Shape used by the home-screen rewards snapshot.
  RewardsSnapshotData get snapshot => (
    level: overview.currentLevel,
    xp: overview.totalXp,
    levelStartXp: overview.currentLevelStartXp,
    nextLevelXp: overview.isMaxLevel ? null : overview.nextLevelXp,
    xpToNextLevel: overview.xpToNextLevel,
    milestone: (
      name: 'Gallooner',
      verifiedDonations: overview.verifiedCompletedDonations ?? 0,
      targetDonations: GalloonerRecognition.requiredDonations,
    ),
  );
}

/// Rewards Hub API: one shared copy of the donor's rewards for every screen.
class RewardsService {
  RewardsService({ApiClient? apiClient})
    : _apiClient = apiClient ?? ApiClient();

  final ApiClient _apiClient;

  /// Latest rewards for the signed-in donor; null until first loaded.
  static final ValueNotifier<RewardsMe?> current = ValueNotifier(null);

  static void clear() => current.value = null;

  Future<RewardsMe> load() async {
    final response = await _apiClient.get('/rewards/me');
    final me = _parse(Map<String, dynamic>.from(response['data'] as Map));
    current.value = me;
    return me;
  }

  Future<void> setLeaderboardOptIn(bool optIn) async {
    await _apiClient.put('/rewards/me/leaderboard-opt-in', {'optIn': optIn});
    await load();
  }

  /// Records a quiz attempt; the server awards XP once per passed quiz.
  /// Returns the XP awarded (0 when failed or already passed).
  Future<int> recordQuizAttempt(String quizId, int correct, int total) async {
    final response = await _apiClient.post(
      '/learn/quizzes/${Uri.encodeComponent(quizId)}/attempts',
      {'correct': correct, 'total': total},
    );
    final xp = ((response['data'] as Map?)?['xpAwarded'] as num?)?.toInt() ?? 0;
    if (xp > 0) await load();
    return xp;
  }

  /// The donor's invitation to the current Gallooner recognition event, or
  /// null when there is none: `{event, rsvpStatus, respondedAt, deadlinePassed}`.
  Future<Map<String, dynamic>?> getMyInvitation() async {
    final response = await _apiClient.get('/rewards/me/invitation');
    final data = response['data'];
    return data is Map ? Map<String, dynamic>.from(data) : null;
  }

  /// [answer] is `accepted` or `declined`; returns the updated invitation.
  Future<Map<String, dynamic>?> respondToInvitation(
    String eventId,
    String answer,
  ) async {
    final response = await _apiClient.put('/rewards/me/invitation', {
      'eventId': eventId,
      'response': answer,
    });
    final data = response['data'];
    return data is Map ? Map<String, dynamic>.from(data) : null;
  }

  static DateTime? _date(Object? value) =>
      value is String && value.isNotEmpty ? DateTime.tryParse(value) : null;

  static RewardsMe _parse(Map<String, dynamic> data) {
    final badges = [
      for (final badge in (data['badges'] as List? ?? const []))
        Map<String, dynamic>.from(badge as Map),
    ];
    final history = [
      for (final item in (data['history'] as List? ?? const []))
        Map<String, dynamic>.from(item as Map),
    ];
    final donations = [
      for (final item in (data['donations'] as List? ?? const []))
        Map<String, dynamic>.from(item as Map),
    ];
    final galloonerStatus = data['galloonerStatus'] as String? ?? 'in_progress';
    final verifiedDonations = (data['verifiedDonations'] as num?)?.toInt() ?? 0;
    final referrals = (data['successfulReferrals'] as num?)?.toInt() ?? 0;
    final quizzes = (data['quizzesPassed'] as num?)?.toInt() ?? 0;

    AchievementProgress achievement(
      String category,
      String title,
      String description,
      int count,
    ) {
      final tiers = badges.where((b) => b['category'] == category).toList();
      return AchievementProgress(
        title: title,
        description: description,
        currentCount: count,
        tierThresholds: [for (final t in tiers) (t['threshold'] as num).toInt()],
        unlockedTiers: {
          for (final (i, t) in tiers.indexed)
            if (t['unlockedAt'] != null) AchievementTier.values[i],
        },
        earnedAt: {
          for (final (i, t) in tiers.indexed)
            AchievementTier.values[i]: ?_date(t['unlockedAt']),
        },
      );
    }

    final recognition = GalloonerRecognition(
      verifiedByStaff: galloonerStatus == 'verified',
      issuedAt: _date(data['galloonerVerifiedAt']),
      donations: [
        for (final donation in donations)
          DonationJourneyEntry(
            ordinal: (donation['sequenceNo'] as num).toInt(),
            status: DonationJourneyStatus.verified,
            date: _date(donation['date']),
            venue: donation['title'] as String?,
            location: [donation['location'], donation['municipality']]
                .whereType<String>()
                .where((part) => part.isNotEmpty)
                .join(' · '),
          ),
      ],
    );

    DateTime? firstDate(String source) {
      final dates = [
        for (final item in history)
          if (item['source'] == source && item['status'] == 'verified')
            ?_date(item['date']),
      ]..sort();
      return dates.firstOrNull;
    }

    final requestDonations = donations.where(
      (d) => d['type'] == 'blood_request',
    );
    final specialBadges = [
      for (final kind in SpecialBadgeKind.values)
        switch (kind) {
          SpecialBadgeKind.firstTimeDonor => SpecialBadge(
            kind: kind,
            isEarned: verifiedDonations > 0,
            earnedAt: firstDate('donation'),
          ),
          SpecialBadgeKind.verifiedDonor => SpecialBadge(
            kind: kind,
            isEarned: isVerifiedStatus(UserSession().donorStatus),
          ),
          SpecialBadgeKind.lifelineResponder => SpecialBadge(
            kind: kind,
            isEarned: requestDonations.isNotEmpty,
            earnedAt: _date(requestDonations.firstOrNull?['date']),
          ),
          SpecialBadgeKind.firstReferral => SpecialBadge(
            kind: kind,
            isEarned: referrals > 0,
            earnedAt: firstDate('referral'),
          ),
          SpecialBadgeKind.gallooner => SpecialBadge(
            kind: kind,
            isEarned: recognition.isUnlocked,
            earnedAt: recognition.issuedAt,
          ),
          _ => SpecialBadge(kind: kind),
        },
    ];

    final overview = RewardsOverview.fromXp(
      totalXp: (data['totalXp'] as num?)?.toInt() ?? 0,
      verifiedCompletedDonations: verifiedDonations,
      galloonerRequiredDonations: GalloonerRecognition.requiredDonations,
      galloonerStatus: switch (galloonerStatus) {
        'verified' => 'Verified',
        'awaiting' => 'Eligible, awaiting confirmation',
        _ => 'In Progress',
      },
      achievements: [
        achievement(
          'donations',
          'Blood Donations',
          'Completed donations recorded by the MBD Team.',
          verifiedDonations,
        ),
        achievement(
          'referrals',
          'Successful Referrals',
          'Donor referrals that were successfully completed.',
          referrals,
        ),
        achievement(
          'quizzes',
          'Learning Quizzes',
          'Quizzes you passed in Learn.',
          quizzes,
        ),
      ],
      recognitions: [
        RecognitionPreview(
          title: 'Gallooner Milestone Recognition',
          description:
              'Recognizes eight completed donations confirmed by the MBD Team.',
          isUnlocked: recognition.isUnlocked,
        ),
      ],
      leaderboard: const LeaderboardPreview(
        category: 'Overall XP',
        period: 'All time',
        rank: 0,
        totalParticipants: 0,
        xp: 0,
      ),
    );

    final referralCode = data['referralCode'] as String? ?? '';
    RewardsPreviewData.update(
      history: history,
      referralCode: referralCode,
      successfulReferrals: referrals,
    );

    return RewardsMe(
      overview: overview,
      recognition: recognition,
      specialBadges: specialBadges,
      galloonerStatus: galloonerStatus,
      displayName: data['displayName'] as String? ?? 'Donor',
      referralCode: referralCode,
      leaderboardOptIn: data['leaderboardOptIn'] == true,
      passedQuizIds: {
        for (final item in history)
          if (item['source'] == 'quiz') '${item['sourceId']}',
      },
    );
  }
}
