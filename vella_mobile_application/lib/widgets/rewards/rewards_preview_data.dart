enum PreviewMedalTier { bronze, silver }

enum PreviewMedalState { earned, next, locked }

enum PreviewArtwork { donation, referral, quiz }

typedef PreviewAward = ({
  String title,
  String detail,
  String? source,
  PreviewArtwork art,
});
typedef PreviewPointActivity = ({String title, String detail, int? xp});

class PreviewPoints {
  const PreviewPoints({
    required this.title,
    required this.detail,
    required this.art,
    required this.activities,
    this.pending,
  });

  final String title;
  final String detail;
  final PreviewArtwork art;
  final List<PreviewPointActivity> activities;
  final String? pending;

  int get xp =>
      activities.fold(0, (total, activity) => total + (activity.xp ?? 0));
}

abstract final class RewardsPreviewData {
  static const rankingNote =
      'Rankings recognize verified history. Please donate only when medically eligible.';

  static const awards = <PreviewAward>[
    (
      title: 'First-Time Donor',
      detail: 'Mar 12, 2025 · VELLA',
      source: 'Automatic',
      art: PreviewArtwork.donation,
    ),
    (
      title: 'Blood Drive Participant',
      detail: 'Feb 22, 2025 · VELLA',
      source: 'Event-based',
      art: PreviewArtwork.referral,
    ),
    (
      title: 'Gallooner certificate',
      detail: 'Unlocks at 8 verified donations',
      source: null,
      art: PreviewArtwork.donation,
    ),
  ];

  static const pointsPeriod = 'All time';

  // Live values from the Rewards API (see RewardsService). They start empty
  // so nothing fake is shown before the donor's rewards load.
  static List<PreviewPoints> points = _buildPoints(const []);
  static String referralCode = '';
  static String referralSummary = '0 successful referrals · 0 XP earned';
  static String referralGoal = '0 of 10 referrals to your Bronze badge';
  static double referralProgress = 0;

  static void update({
    required List<Map<String, dynamic>> history,
    required String referralCode,
    required int successfulReferrals,
  }) {
    points = _buildPoints(history);
    RewardsPreviewData.referralCode = referralCode;
    referralSummary =
        '$successfulReferrals successful referral${successfulReferrals == 1 ? '' : 's'} · ${successfulReferrals * 25} XP earned';
    final goal = successfulReferrals < 10
        ? 10
        : successfulReferrals < 25
        ? 25
        : 50;
    final tier = goal == 10 ? 'Bronze' : goal == 25 ? 'Silver' : 'Gold';
    referralGoal =
        '${successfulReferrals.clamp(0, goal)} of $goal referrals to your $tier badge';
    referralProgress = (successfulReferrals / goal).clamp(0.0, 1.0);
  }

  static const _months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  static String _day(Object? value) {
    final date = value is String ? DateTime.tryParse(value) : null;
    return date == null
        ? ''
        : '${_months[date.month - 1]} ${date.day.toString().padLeft(2, '0')}';
  }

  static String _quizTitle(Object? id) {
    final words = '${id ?? 'Quiz'}'.replaceFirst('lesson-', '').split('-');
    final title = words.join(' ');
    return title.isEmpty ? 'Quiz' : title[0].toUpperCase() + title.substring(1);
  }

  static List<PreviewPoints> _buildPoints(List<Map<String, dynamic>> history) {
    List<Map<String, dynamic>> of(String source, String status) => [
      for (final item in history)
        if (item['source'] == source && item['status'] == status) item,
    ];
    PreviewPoints group({
      required String title,
      required PreviewArtwork art,
      required String verifiedTitle,
      required String source,
      String Function(Map<String, dynamic>)? titleOf,
      String? pendingTitle,
      String? pendingNote,
    }) {
      final verified = of(source, 'verified');
      final pending = of(source, 'pending');
      final activities = <PreviewPointActivity>[
        for (final item in verified)
          (
            title: titleOf?.call(item) ?? verifiedTitle,
            detail: _day(item['date']),
            xp: (item['xp'] as num?)?.toInt(),
          ),
        for (final _ in pending)
          (title: pendingTitle ?? verifiedTitle, detail: pendingNote ?? '', xp: null),
      ];
      return PreviewPoints(
        title: title,
        detail: verified.isEmpty
            ? 'No activity yet'
            : '${titleOf?.call(verified.first) ?? verifiedTitle} · ${_day(verified.first['date'])}',
        pending: pending.isEmpty ? null : '${pending.length} ${pendingNote ?? 'pending'}',
        art: art,
        activities: activities,
      );
    }

    return [
      group(
        title: 'Donations',
        art: PreviewArtwork.donation,
        source: 'donation',
        verifiedTitle: 'Blood donation completed',
      ),
      group(
        title: 'Referrals',
        art: PreviewArtwork.referral,
        source: 'referral',
        verifiedTitle: 'Referral completed',
        pendingTitle: 'Referred donor registered',
        pendingNote: 'waiting for first donation',
      ),
      group(
        title: 'Quizzes',
        art: PreviewArtwork.quiz,
        source: 'quiz',
        verifiedTitle: 'Quiz passed',
        titleOf: (item) => _quizTitle(item['sourceId']),
      ),
    ];
  }

  static const referralNote =
      'XP is awarded when your referred donor completes their first verified donation.';
}
