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

  static const pointsPeriod = 'This month';
  static const points = [
    PreviewPoints(
      title: 'Donations',
      detail: 'Blood donation verified · Mar 12',
      pending: '1 pending verification',
      art: PreviewArtwork.donation,
      activities: [
        (title: 'Blood donation verified', detail: 'Mar 12', xp: 100),
        (
          title: 'Responded to request',
          detail: 'Mar 20 · awaiting verification',
          xp: null,
        ),
      ],
    ),
    PreviewPoints(
      title: 'Referrals',
      detail: 'Referral completed · Mar 08',
      pending: '1 waiting for first donation',
      art: PreviewArtwork.referral,
      activities: [
        (title: 'Referral completed', detail: 'Mar 08', xp: 25),
        (
          title: 'Ana registered',
          detail: 'Mar 15 · waiting for first donation',
          xp: null,
        ),
      ],
    ),
    PreviewPoints(
      title: 'Quizzes',
      detail: '3 learning quizzes completed',
      art: PreviewArtwork.quiz,
      activities: [
        (title: 'Blood types and safety', detail: 'Mar 10', xp: 10),
        (title: 'Pre-donation tips', detail: 'Mar 04', xp: 10),
        (title: 'Who can donate', detail: 'Mar 02', xp: 10),
      ],
    ),
  ];

  static const referralCode = 'MARIA-VELLA';
  static const referralSummary = '1 successful referral · 25 XP earned';
  static const referralGoal = '1 of 10 referrals to your Bronze badge';
  static const referralProgress = 1 / 10;
  static const referralNote =
      'XP is awarded when your referred donor completes their first verified donation.';
}
