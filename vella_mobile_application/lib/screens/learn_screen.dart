import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import '../services/learn_content_service.dart';
import '../services/learn_progress_store.dart';
import '../services/notification_center.dart';
import '../services/rewards_service.dart';
import '../services/user_session.dart';
import '../widgets/learn/learn_blood_compatibility.dart';
import '../widgets/learn/learn_completion_celebration.dart';
import '../widgets/learn/learn_blood_explorers.dart';
import '../widgets/learn/learn_donation_guides.dart';
import '../widgets/learn/learn_donation_timeline.dart';
import '../widgets/learn/learn_donation_types.dart';
import '../widgets/learn/learn_daily_insight.dart';
import '../widgets/learn/learn_eligibility_guide.dart';
import '../widgets/learn/learn_faq.dart';
import '../widgets/learn/learn_featured_topics.dart';
import '../widgets/learn/learn_hero.dart';
import '../widgets/learn/learn_myths_facts.dart';
import '../widgets/learn/learn_progress_badges.dart';
import '../widgets/learn/learn_quick_access.dart';
import '../widgets/learn/learn_quiz_hub.dart';
import '../widgets/learn/learn_reading_library.dart';
import '../widgets/learn/learn_youtube_video.dart';
import '../widgets/learn/learn_watch_carousel.dart';
import '../widgets/sidemenu/app_side_menu.dart';
import '../widgets/notification/notification_screen.dart';

/// Mobile Learn experience. The existing dashboard keeps ownership of routing
/// and bottom navigation; this screen only composes Learn-specific sections.
class LearnScreen extends StatefulWidget {
  const LearnScreen({
    super.key,
    this.videosByLessonId = const {},
    this.publishedVideos = const [],
  });

  /// Published videos for Watch & Learn, including standalone video lessons.
  final List<LearnVideoContent> publishedVideos;

  /// Published video metadata, keyed by the existing mobile lesson ID.
  final Map<String, LearnVideoContent> videosByLessonId;
  @override
  State<LearnScreen> createState() => _LearnScreenState();
}

class _LearnScreenState extends State<LearnScreen> {
  static const int _xpPerPassedQuiz = 10;
  // Passed quizzes per donor for instant feedback; seeded from and saved to
  // the Rewards API, which awards the XP.
  static final Map<String, Set<String>> _passedQuizzes = {};
  final ScrollController _learnScrollController = ScrollController();
  final GlobalKey _libraryKey = GlobalKey();
  final GlobalKey _componentsKey = GlobalKey();
  final GlobalKey _eligibilityKey = GlobalKey();
  late final VellaUser _user;
  late final String _xpOwnerKey;
  final Set<String> _completedLessons = {};
  // Local progress is kept per Firebase account.
  String get _progressKey =>
      FirebaseAuth.instance.currentUser?.uid ?? _xpOwnerKey;
  int get _learnPoints =>
      (_passedQuizzes[_xpOwnerKey]?.length ?? 0) * _xpPerPassedQuiz;
  @override
  void initState() {
    super.initState();
    _user = UserSession().currentUser!;
    _xpOwnerKey = _user.mobileNumber.trim().isNotEmpty
        ? _user.mobileNumber.trim()
        : _user.name.trim().toLowerCase();
    _restoreProgress();
    LearnContentService().load().catchError((Object error) {
      debugPrint('Failed to load Learn content: $error');
    });
  }

  // Restores "Read" progress: lessons saved on this device, plus any lesson
  // whose quiz the server says was passed. Passed quizzes also don't show
  // "+10 XP" again.
  Future<void> _restoreProgress() async {
    _completedLessons.addAll(await LearnProgressStore.load(_progressKey));
    if (mounted) setState(() {});
    try {
      final me = RewardsService.current.value ?? await RewardsService().load();
      _passedQuizzes
          .putIfAbsent(_xpOwnerKey, () => {})
          .addAll(me.passedQuizIds);
      // The Blood basics hub quiz is reported as "blood-basics"; its lesson id is "quiz".
      final passedLessons = {
        for (final id in me.passedQuizIds)
          if (id == 'blood-basics') 'quiz' else id,
      }.where(learnLessonIds.contains);
      if (!_completedLessons.containsAll(passedLessons)) {
        _completedLessons.addAll(passedLessons);
        LearnProgressStore.save(_progressKey, _completedLessons);
      }
      if (mounted) setState(() {});
    } catch (error) {
      debugPrint('Failed to load passed quizzes: $error');
    }
  }

  void _openSideMenu() => showAppSideMenu(
    context: context,
    name: _user.name,
    donorId: _user.displayDonorId,
    bloodType: _user.bloodType,
    donorType: _user.donorType,
    status: UserSession().donorStatus,
    imageUrl: _user.imageUrl,
  );

  void _openNotifications() => Navigator.of(
    context,
  ).push(MaterialPageRoute(builder: (_) => const NotificationScreen()));

  bool _recordLessonCompletion(String lessonId) {
    if (!learnLessonIds.contains(lessonId) ||
        !_completedLessons.add(lessonId)) {
      return false;
    }
    LearnProgressStore.save(_progressKey, _completedLessons);
    setState(() {});
    return true;
  }

  Future<void> _completeLesson(String lessonId) async {
    if (!_recordLessonCompletion(lessonId)) return;
    final takeQuiz = await showLearnCompletionCelebration(
      context,
      title: _lessonTitle(lessonId),
    );
    if (takeQuiz == true && mounted) {
      if (lessonId.startsWith('lesson-')) {
        LearnReadingLibrary.openQuizForLesson(
          context,
          lessonId: lessonId,
          onComplete: _awardQuizOutcome,
        );
      } else {
        LearnQuizHub.open(
          context,
          quizId: lessonId,
          title: '${_lessonTitle(lessonId)} quiz',
          questions: _quizForLesson(lessonId),
          onComplete: _awardQuizOutcome,
        );
      }
    }
  }

  List<LearnQuizQuestion> _quizForLesson(String id) => switch (id) {
    'components' => const [
      LearnQuizQuestion(
        'Which blood component carries oxygen around the body?',
        ['Red cells', 'White cells', 'Platelets'],
        0,
        'Red cells carry oxygen from the lungs to the body.',
      ),
      LearnQuizQuestion(
        'Which component helps the body fight infection?',
        ['Plasma', 'White cells', 'Red cells'],
        1,
        'White cells are part of the immune system.',
      ),
      LearnQuizQuestion(
        'Which component helps control bleeding?',
        ['Platelets', 'Red cells', 'Plasma'],
        0,
        'Platelets gather at an injury and help form a clot.',
      ),
    ],
    'blood-types' => const [
      LearnQuizQuestion(
        'What do the A and B markers describe?',
        ['Antigens on red cells', 'Plasma color', 'Platelet count'],
        0,
        'ABO blood groups depend on A and B antigens on red blood cells.',
      ),
      LearnQuizQuestion(
        'Which type is commonly called the universal red-cell donor?',
        ['AB+', 'O−', 'A+'],
        1,
        'O negative red cells may be used in emergencies under clinical protocols.',
      ),
      LearnQuizQuestion(
        'What should happen before a transfusion?',
        ['Compatibility testing', 'Choose by appearance', 'Skip blood typing'],
        0,
        'Hospitals perform compatibility testing to choose suitable blood.',
      ),
    ],
    'donation-types' => const [
      LearnQuizQuestion(
        'What happens to a whole-blood donation?',
        [
          'It may be separated into components',
          'It is always used as one unit',
          'It becomes platelets only',
        ],
        0,
        'Whole blood can be processed into red cells, plasma, and platelets.',
      ),
      LearnQuizQuestion(
        'Which donation collects platelets?',
        ['Apheresis', 'Whole blood only', 'A blood-type test'],
        0,
        'Apheresis can collect platelets while returning other components.',
      ),
      LearnQuizQuestion(
        'Who decides which collection options are available?',
        ['The donation center', 'The donor app', 'The recipient'],
        0,
        'The donation center determines which collection options are available.',
      ),
    ],
    'preparation' => const [
      LearnQuizQuestion(
        'What should you do before visiting a donation center?',
        [
          'Review the center’s instructions',
          'Skip the screening',
          'Avoid asking questions',
        ],
        0,
        'Review the center’s instructions and bring any requested information.',
      ),
      LearnQuizQuestion(
        'What should you tell the screening team?',
        [
          'Health changes and medicines',
          'Only your blood type',
          'Nothing unless asked twice',
        ],
        0,
        'Share health, medication, and recent travel information with staff.',
      ),
      LearnQuizQuestion(
        'What is a good after-donation step?',
        [
          'Rest and follow staff guidance',
          'Exercise hard right away',
          'Skip fluids',
        ],
        0,
        'Rest, have refreshments, and follow the donation team’s aftercare guidance.',
      ),
    ],
    'pathway' => const [
      LearnQuizQuestion(
        'What happens before blood collection?',
        ['Donor screening', 'Immediate transfusion', 'No preparation'],
        0,
        'Staff review your health and eligibility before collection.',
      ),
      LearnQuizQuestion(
        'Why is donated blood tested and processed?',
        [
          'To prepare it safely for patients',
          'To determine the donor’s age',
          'To change its blood type',
        ],
        0,
        'Testing and processing help prepare donations for patient care.',
      ),
      LearnQuizQuestion(
        'What should you do if you have a concern during the visit?',
        ['Ask the donation staff', 'Ignore it', 'Leave without telling anyone'],
        0,
        'Trained donation staff can answer questions and guide you through the visit.',
      ),
    ],
    'first-donation' => const [
      LearnQuizQuestion(
        'Who can guide you through a first donation?',
        ['Trained donation staff', 'A social media post', 'No one'],
        0,
        'Donation staff explain each step and answer questions.',
      ),
      LearnQuizQuestion(
        'What is important during the health screening?',
        [
          'Answer honestly',
          'Hide recent health changes',
          'Guess at every answer',
        ],
        0,
        'Honest answers help staff assess donor safety.',
      ),
      LearnQuizQuestion(
        'What should you do after donating?',
        [
          'Rest and follow aftercare advice',
          'Leave immediately',
          'Skip refreshments',
        ],
        0,
        'Take a short rest and follow the team’s aftercare guidance.',
      ),
    ],
    _ => const [
      LearnQuizQuestion(
        'Who makes the final decision about donation eligibility?',
        ['Donation center staff', 'A quick self-check', 'A friend'],
        0,
        'A self-check is only preliminary; donation center staff decide.',
      ),
    ],
  };

  Future<int?> _awardQuizOutcome(LearnQuizOutcome outcome) async {
    // The eligibility self-check is screening, not a learning quiz: no XP.
    if (!outcome.passed || outcome.quizId == 'eligibility') return 0;
    final passed = _passedQuizzes.putIfAbsent(_xpOwnerKey, () => {});
    if (passed.contains(outcome.quizId)) return 0;
    try {
      // The server is the record of XP and ignores repeat passes.
      final xp = await RewardsService().recordQuizAttempt(
        outcome.quizId,
        outcome.correctAnswers,
        outcome.totalQuestions,
      );
      passed.add(outcome.quizId);
      if (mounted) setState(() {});
      return xp;
    } catch (error) {
      debugPrint('Failed to save quiz attempt: $error');
      return null;
    }
  }

  Future<int?> _completeHubQuiz(LearnQuizOutcome outcome) async {
    final xp = await _awardQuizOutcome(outcome);
    _recordLessonCompletion('quiz');
    return xp;
  }

  String _lessonTitle(String id) => switch (id) {
    'components' => 'Blood components',
    'pathway' => 'The donation journey',
    'preparation' => 'Donation preparation',
    'donation-types' => 'Donation types',
    'blood-types' => 'Blood types',
    'first-donation' => 'Your first donation',
    'quiz' => 'Blood basics quiz',
    'lesson-components' => 'Blood components',
    'lesson-donation-safety' => 'Donation safety',
    'lesson-blood-types' => 'Blood types',
    'lesson-why-donations' => 'Why donations matter',
    'lesson-donation-journey' => 'The donation journey',
    'lesson-donor-preparation' => 'Preparing to donate',
    _ => 'Learn lesson',
  };

  @override
  void dispose() {
    _learnScrollController.dispose();
    super.dispose();
  }

  Future<void> _scrollTo(GlobalKey key) async {
    final target = key.currentContext;
    if (target == null) return;
    await Scrollable.ensureVisible(
      target,
      alignment: .08,
      duration: MediaQuery.disableAnimationsOf(context)
          ? Duration.zero
          : const Duration(milliseconds: 520),
      curve: Curves.easeInOutCubic,
    );
  }

  void _selectQuickAccess(String id) {
    switch (id) {
      case 'library':
        _scrollTo(_libraryKey);
      case 'components':
        _scrollTo(_componentsKey);
      case 'eligibility':
        _scrollTo(_eligibilityKey);
      case 'quiz':
        LearnQuizHub.open(context, onComplete: _completeHubQuiz);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: const Color(0xFFF7F7F7),
    body: SafeArea(
      child: CustomScrollView(
        controller: _learnScrollController,
        slivers: [
          SliverToBoxAdapter(
            child: ListenableBuilder(
              listenable: NotificationCenter.instance,
              builder: (context, _) => LearnHero(
                onMenu: _openSideMenu,
                onNotifications: _openNotifications,
                notificationCount: NotificationCenter.instance.unreadCount,
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: LearnQuickAccess(onSelect: _selectQuickAccess),
          ),
          SliverToBoxAdapter(
            child: LearnFeaturedTopics(onQuizComplete: _completeHubQuiz),
          ),
          if (kDebugMode ||
              widget.publishedVideos.any((video) => video.videoId != null) ||
              widget.videosByLessonId.values.any(
                (video) => video.videoId != null,
              )) ...[
            SliverToBoxAdapter(
              child: LearnWatchCarousel(
                videos: [
                  ...widget.publishedVideos,
                  ...widget.videosByLessonId.values,
                ],
              ),
            ),
            const SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.symmetric(horizontal: 20),
                child: Divider(
                  height: 1,
                  thickness: 1,
                  color: Color(0xFFE4E7EC),
                ),
              ),
            ),
          ],
          SliverToBoxAdapter(
            child: KeyedSubtree(
              key: _libraryKey,
              child: LearnReadingLibrary(
                videosByLessonId: widget.videosByLessonId,
                completedLessons: _completedLessons,
                onLessonRead: (id) => _completeLesson(id),
                onQuizComplete: _awardQuizOutcome,
              ),
            ),
          ),
          const SliverToBoxAdapter(child: LearnDailyInsight()),
          const SliverToBoxAdapter(child: LearnWhoNeedsBlood()),
          SliverToBoxAdapter(
            child: KeyedSubtree(
              key: _componentsKey,
              child: LearnBloodComponents(
                scrollController: _learnScrollController,
                completed: _completedLessons.contains('components'),
                onComplete: () => _completeLesson('components'),
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: LearnBloodTypeExplorer(
              scrollController: _learnScrollController,
              completed: _completedLessons.contains('blood-types'),
              onComplete: () => _completeLesson('blood-types'),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: EdgeInsets.only(top: 12),
              child: KeyedSubtree(
                key: _eligibilityKey,
                child: LearnEligibilityGuide(onQuizComplete: _completeHubQuiz),
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: LearnDonationPreparation(
              scrollController: _learnScrollController,
              onReviewed: () => _recordLessonCompletion('preparation'),
            ),
          ),
          const SliverToBoxAdapter(
            child: Padding(
              padding: EdgeInsets.only(top: 4),
              child: LearnBloodCompatibility(),
            ),
          ),
          const SliverToBoxAdapter(
            child: Padding(
              padding: EdgeInsets.only(top: 4),
              child: LearnDonationTimeline(),
            ),
          ),
          SliverToBoxAdapter(
            child: LearnDonationPathway(
              scrollController: _learnScrollController,
              completed: _completedLessons.contains('pathway'),
              onComplete: () => _completeLesson('pathway'),
            ),
          ),
          const SliverToBoxAdapter(child: LearnDonationTypes()),
          SliverToBoxAdapter(
            child: LearnComponentDonationExplorer(
              scrollController: _learnScrollController,
              completed: _completedLessons.contains('donation-types'),
              onComplete: () => _completeLesson('donation-types'),
            ),
          ),
          const SliverToBoxAdapter(child: LearnMythsFacts()),
          SliverToBoxAdapter(
            child: LearnFirstTimeDonorGuide(
              scrollController: _learnScrollController,
              completed: _completedLessons.contains('first-donation'),
              onComplete: () => _completeLesson('first-donation'),
            ),
          ),
          SliverToBoxAdapter(
            child: LearnQuizHub(
              points: _learnPoints,
              onComplete: _completeHubQuiz,
            ),
          ),
          SliverToBoxAdapter(
            child: LearnProgressBadges(
              completed: _completedLessons,
              points: _learnPoints,
            ),
          ),
          const SliverToBoxAdapter(child: LearnFaq()),
          const SliverToBoxAdapter(
            child: Padding(
              padding: EdgeInsets.fromLTRB(24, 16, 24, 30),
              child: Text(
                'Learn content is for general education. Follow your local donation center guidance.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 10,
                  height: 1.4,
                  color: Color(0xFF8B90A0),
                ),
              ),
            ),
          ),
        ],
      ),
    ),
  );
}
