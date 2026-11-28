import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/theme.dart';
import '../../services/learn_content_service.dart';
import 'learn_quiz_hub.dart';
import 'learn_shared.dart';
import 'learn_youtube_video.dart';

class LearnReadingLibrary extends StatefulWidget {
  const LearnReadingLibrary({
    super.key,
    required this.completedLessons,
    required this.onLessonRead,
    required this.onQuizComplete,
    this.videosByLessonId = const {},
  });

  final Set<String> completedLessons;
  final ValueChanged<String> onLessonRead;
  final LearnQuizComplete onQuizComplete;
  final Map<String, LearnVideoContent> videosByLessonId;

  static Future<void> openQuizForLesson(
    BuildContext context, {
    required String lessonId,
    required LearnQuizComplete onComplete,
  }) {
    final lesson = _activeLessons().firstWhere((item) => item.id == lessonId);
    return _LessonQuiz.open(context, lesson: lesson, onComplete: onComplete);
  }

  @visibleForTesting
  static List<String> debugLessonTitles() =>
      [for (final lesson in _activeLessons()) lesson.title];

  @override
  State<LearnReadingLibrary> createState() => _LearnReadingLibraryState();
}

class _LearnReadingLibraryState extends State<LearnReadingLibrary> {
  final TextEditingController _searchController = TextEditingController();
  String _query = '';
  String _filter = 'All';

  @override
  void initState() {
    super.initState();
    LearnContentService.current.addListener(_onContentChanged);
  }

  void _onContentChanged() {
    if (mounted) setState(() {});
  }

  static const _filters = [
    'All',
    'Blood basics',
    'Blood types',
    'Donation',
    'Safety',
  ];

  @override
  void dispose() {
    LearnContentService.current.removeListener(_onContentChanged);
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _showFilters() async {
    final selectedFilter = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) => SafeArea(
        top: false,
        child: Container(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 38,
                  height: 4,
                  decoration: BoxDecoration(
                    color: AppColors.divider,
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
              ),
              const SizedBox(height: 18),
              Text('Filter lessons', style: AppTextStyles.headingMedium),
              const SizedBox(height: 4),
              Text(
                'Choose a topic category',
                style: AppTextStyles.muted.copyWith(fontSize: 12),
              ),
              const SizedBox(height: 12),
              for (final filter in _filters)
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 4),
                  dense: true,
                  title: Text(
                    filter == 'All' ? 'All topics' : filter,
                    style: AppTextStyles.bodyMedium.copyWith(
                      color: filter == _filter
                          ? AppColors.accent_color
                          : AppColors.textPrimary,
                      fontWeight: filter == _filter
                          ? FontWeight.w700
                          : FontWeight.w500,
                    ),
                  ),
                  trailing: filter == _filter
                      ? const Icon(
                          Icons.check_circle_rounded,
                          color: AppColors.accent_color,
                        )
                      : const Icon(
                          Icons.circle_outlined,
                          color: AppColors.divider,
                        ),
                  onTap: () => Navigator.of(sheetContext).pop(filter),
                ),
            ],
          ),
        ),
      ),
    );

    if (selectedFilter != null && mounted) {
      setState(() => _filter = selectedFilter);
    }
  }

  @override
  Widget build(BuildContext context) {
    final query = _query.trim().toLowerCase();
    final lessons = _activeLessons().where((lesson) {
      final matchesQuery =
          query.isEmpty ||
          lesson.title.toLowerCase().contains(query) ||
          lesson.category.toLowerCase().contains(query) ||
          lesson.summary.toLowerCase().contains(query);
      final matchesFilter = switch (_filter) {
        'Blood basics' => lesson.id == 'lesson-components',
        'Blood types' => lesson.id == 'lesson-blood-types',
        'Donation' =>
          lesson.category == 'Patient stories' ||
              lesson.category == 'Donation journey' ||
              lesson.category == 'Donor wellbeing',
        'Safety' => lesson.id == 'lesson-donation-safety',
        _ => true,
      };
      return matchesQuery && matchesFilter;
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const LearnSectionLabel(title: 'Learning Library'),
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
          child: Text(
            'Find a topic or open a lesson below.',
            style: AppTextStyles.muted.copyWith(fontSize: 12, height: 1.4),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: TextField(
            controller: _searchController,
            onChanged: (value) => setState(() => _query = value),
            textInputAction: TextInputAction.search,
            decoration: InputDecoration(
              hintText: 'Search blood, safety, donation…',
              hintStyle: AppTextStyles.muted.copyWith(fontSize: 12),
              prefixIcon: const Icon(
                Icons.search_rounded,
                color: AppColors.accent_color,
              ),
              suffixIcon: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (_query.isNotEmpty)
                    IconButton(
                      tooltip: 'Clear search',
                      onPressed: () {
                        _searchController.clear();
                        setState(() => _query = '');
                      },
                      icon: const Icon(Icons.close_rounded),
                    ),
                  IconButton(
                    tooltip: 'Filter lessons',
                    onPressed: _showFilters,
                    icon: const Icon(
                      Icons.tune_rounded,
                      color: AppColors.textSecondary,
                      size: 19,
                    ),
                  ),
                ],
              ),
              filled: true,
              fillColor: Colors.white,
              contentPadding: const EdgeInsets.symmetric(vertical: 13),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(15),
                borderSide: BorderSide.none,
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(15),
                borderSide: const BorderSide(color: AppColors.divider),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(15),
                borderSide: const BorderSide(
                  color: AppColors.accent_color,
                  width: 1.3,
                ),
              ),
            ),
          ),
        ),
        const SizedBox(height: 11),
        SizedBox(
          height: 34,
          child: ListView.separated(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            scrollDirection: Axis.horizontal,
            itemCount: _filters.length,
            separatorBuilder: (_, _) => const SizedBox(width: 7),
            itemBuilder: (context, index) {
              final filter = _filters[index];
              final selected = filter == _filter;
              return ChoiceChip(
                label: Text(filter),
                selected: selected,
                onSelected: (_) => setState(() => _filter = filter),
                showCheckmark: false,
                labelStyle: AppTextStyles.headingSmall.copyWith(
                  fontSize: 10,
                  color: selected ? Colors.white : AppColors.textSecondary,
                ),
                selectedColor: AppColors.accent_color,
                backgroundColor: Colors.white,
                side: BorderSide(
                  color: selected ? AppColors.accent_color : AppColors.divider,
                ),
                padding: const EdgeInsets.symmetric(horizontal: 8),
                visualDensity: VisualDensity.compact,
              );
            },
          ),
        ),
        const SizedBox(height: 12),
        SizedBox(
          height: lessons.isEmpty ? 125 : 250,
          child: lessons.isEmpty
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.search_off_rounded,
                        color: AppColors.textSubtle,
                        size: 28,
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'No lessons match that search.',
                        style: AppTextStyles.muted.copyWith(fontSize: 12),
                      ),
                    ],
                  ),
                )
              : ListView.separated(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  scrollDirection: Axis.horizontal,
                  itemCount: lessons.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 12),
                  itemBuilder: (context, index) => _LessonCard(
                    lesson: lessons[index],
                    isComplete: widget.completedLessons.contains(
                      lessons[index].id,
                    ),
                    onTap: () => _openLesson(
                      context,
                      lessons[index],
                      () => widget.onLessonRead(lessons[index].id),
                      widget.onQuizComplete,
                    ),
                  ),
                ),
        ),
      ],
    );
  }

  void _openLesson(
    BuildContext context,
    _BloodLesson lesson,
    VoidCallback onRead,
    LearnQuizComplete onQuizComplete,
  ) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) => _LessonReader(
        lesson: lesson,
        video: widget.videosByLessonId[lesson.id] ?? _debugVideo(lesson.id),
        alreadyRead: widget.completedLessons.contains(lesson.id),
        onRead: onRead,
        onStartQuiz: () {
          Navigator.of(sheetContext).pop();
          Future<void>.delayed(const Duration(milliseconds: 180), () {
            if (context.mounted) {
              _LessonQuiz.open(
                context,
                lesson: lesson,
                onComplete: onQuizComplete,
              );
            }
          });
        },
      ),
    );
  }
}

LearnVideoContent? _debugVideo(String lessonId) {
  const url = String.fromEnvironment('VELLA_LEARN_DEMO_YOUTUBE');
  if (!kDebugMode || url.isEmpty || lessonId != 'lesson-components') {
    return null;
  }
  return const LearnVideoContent(title: 'YouTube player demo', youtubeUrl: url);
}

class _BloodLesson {
  const _BloodLesson({
    required this.id,
    required this.title,
    required this.category,
    required this.minutes,
    required this.image,
    required this.icon,
    required this.summary,
    required this.sections,
    required this.takeaway,
    required this.sourceTitle,
    required this.sourceUrl,
    required this.questions,
    this.imageBytes,
  });

  final String id, title, category, image, summary, takeaway;
  final Uint8List? imageBytes;
  final int minutes;
  final IconData icon;
  final List<String> sections;
  final String sourceTitle, sourceUrl;
  final List<_LessonQuestion> questions;
}

class _LessonQuestion {
  const _LessonQuestion(
    this.prompt,
    this.options,
    this.answer,
    this.explanation,
  );
  final String prompt, explanation;
  final List<String> options;
  final int answer;
}

// Bundled lessons with the web editor's published changes applied: edited
// lessons replace their bundled copy, hidden ones are removed and new
// published lessons are added. Images must be bundled assets.
List<_BloodLesson> _activeLessons() {
  final content = LearnContentService.current.value;
  if (content.isEmpty) return _lessons;

  final assets = {
    for (final lesson in _lessons) lesson.image.split('/').last: lesson.image,
  };
  _BloodLesson fromRecord(Map<String, dynamic> record, _BloodLesson? base) {
    final quiz = content.byId('${record['quiz'] ?? ''}');
    final questions = [
      for (final q in (quiz?['questions'] as List? ?? const []))
        if (q is Map &&
            q['prompt'] is String &&
            q['options'] is List &&
            q['answer'] is num)
          _LessonQuestion(
            q['prompt'] as String,
            [for (final option in q['options'] as List) '$option'],
            (q['answer'] as num).toInt(),
            '${q['explanation'] ?? ''}',
          ),
    ];
    // Web editors may send the cover as a data URL; decode it once.
    Uint8List? imageBytes;
    final rawImage = '${record['image'] ?? ''}';
    if (rawImage.startsWith('data:image/')) {
      try {
        imageBytes = UriData.parse(rawImage).contentAsBytes();
      } catch (_) {}
    }
    final sections = [
      for (final text in (record['sections'] as List? ?? const []))
        if ('$text'.trim().isNotEmpty) '$text',
    ];
    return _BloodLesson(
      id: '${record['id']}',
      title: '${record['title'] ?? base?.title ?? ''}',
      category: '${record['category'] ?? base?.category ?? 'Learn'}',
      minutes: (record['minutes'] as num?)?.toInt() ?? base?.minutes ?? 3,
      image:
          assets['${record['image'] ?? ''}'] ??
          base?.image ??
          _lessons.first.image,
      imageBytes: imageBytes,
      icon: base?.icon ?? Icons.menu_book_rounded,
      summary: '${record['summary'] ?? base?.summary ?? ''}',
      sections: sections.isEmpty ? base?.sections ?? const [] : sections,
      takeaway: '${record['takeaway'] ?? base?.takeaway ?? ''}',
      sourceTitle: '${record['source'] ?? base?.sourceTitle ?? ''}',
      sourceUrl: '${record['url'] ?? base?.sourceUrl ?? ''}',
      questions: questions.isEmpty ? base?.questions ?? const [] : questions,
    );
  }

  final bundledIds = {for (final lesson in _lessons) lesson.id};
  return [
    for (final lesson in _lessons)
      if (content.byId(lesson.id) case final record?)
        fromRecord(record, lesson)
      else if (!content.hiddenIds.contains(lesson.id))
        if (content.byId('${lesson.id}-quiz') != null)
          // Quiz-only edit: keep the bundled lesson, swap in the new questions.
          fromRecord({'id': lesson.id, 'quiz': '${lesson.id}-quiz'}, lesson)
        else
          lesson,
    for (final record in content.records)
      if (record['type'] == 'Lesson' && !bundledIds.contains(record['id']))
        fromRecord(record, null),
  ];
}

const _lessons = <_BloodLesson>[
  _BloodLesson(
    id: 'lesson-components',
    title: 'What Is in Blood?',
    category: 'Blood basics',
    minutes: 3,
    image: 'assets/images/learn/learn_blood_type.jpg',
    icon: Icons.opacity_rounded,
    summary:
        'Meet the components that carry oxygen, fight infection and help stop bleeding.',
    sections: [
      'Blood is made of a liquid part called plasma and cells that travel through it. Red cells carry oxygen around the body. White cells help the body respond to infection, while platelets help form clots.',
      'Donated blood may be separated into components such as red cells, platelets and plasma. This lets a care team provide the component a patient needs. The medical team decides which product is appropriate.',
    ],
    takeaway:
        'A donation can be separated into components for different patient needs.',
    sourceTitle: 'WHO: Blood products — Blood donation',
    sourceUrl:
        'https://www.who.int/news-room/questions-and-answers/item/blood-products-why-should-i-donate-blood',
    questions: [
      _LessonQuestion(
        'Which component helps blood clot?',
        ['Red cells', 'Platelets', 'Plasma'],
        1,
        'Platelets help form clots and control bleeding.',
      ),
      _LessonQuestion(
        'Why can donated blood be separated into components?',
        [
          'To match different patient needs',
          'To change a person’s blood type',
          'To remove the need for screening',
        ],
        0,
        'Different patients may need different blood components.',
      ),
    ],
  ),
  _BloodLesson(
    id: 'lesson-donation-safety',
    title: 'How Blood Is Kept Safe',
    category: 'Safety',
    minutes: 4,
    image: 'assets/images/learn/learn_donation_journey.jpg',
    icon: Icons.verified_user_rounded,
    summary: 'Learn why donor screening, testing and careful handling matter.',
    sections: [
      'Before donation, trained staff ask health questions and check whether it is safe for you to donate that day. Answer honestly and privately. Screening protects both the donor and the person who may receive the blood.',
      'After collection, donations are tested for transfusion-transmissible infections and processed under the blood service’s quality system. Blood is only released for use when it meets the required standards.',
    ],
    takeaway:
        'Screening and testing are essential parts of a safe blood supply.',
    sourceTitle: 'WHO: Blood safety and availability',
    sourceUrl:
        'https://www.who.int/news-room/fact-sheets/detail/blood-safety-and-availability',
    questions: [
      _LessonQuestion(
        'Why does staff ask health questions before donation?',
        [
          'To protect the donor and recipient',
          'To assign a permanent blood type',
          'To skip donation testing',
        ],
        0,
        'Donor selection helps protect both people involved.',
      ),
      _LessonQuestion(
        'When are donations screened for infections?',
        [
          'Before they are used',
          'Only after transfusion',
          'Only when a patient asks',
        ],
        0,
        'WHO recommends screening donations before use.',
      ),
    ],
  ),
  _BloodLesson(
    id: 'lesson-blood-types',
    title: 'ABO and Rh Blood Groups',
    category: 'Blood types',
    minutes: 3,
    image: 'assets/images/learn/learn_blood_type.jpg',
    icon: Icons.bloodtype_rounded,
    summary:
        'Understand the A, B, AB and O groups, plus positive and negative Rh.',
    sections: [
      'The ABO group is based on markers called antigens on red blood cells. A and B have different markers, AB has both, and O has neither A nor B. The Rh factor is another marker; a person may be Rh positive or Rh negative.',
      'Knowing a blood group is useful, but it does not replace compatibility testing. Before a transfusion, health professionals check that the blood product is suitable for the specific patient and situation.',
    ],
    takeaway:
        'ABO and Rh are important, but clinical compatibility checks still matter.',
    sourceTitle: 'NHS: Blood groups',
    sourceUrl: 'https://www.nhs.uk/conditions/blood-groups/',
    questions: [
      _LessonQuestion(
        'What does the Rh sign describe?',
        [
          'A separate red-cell marker',
          'The amount of plasma',
          'A platelet count',
        ],
        0,
        'The plus or minus sign refers to the Rh(D) marker.',
      ),
      _LessonQuestion(
        'Does knowing ABO/Rh alone replace pre-transfusion testing?',
        ['Yes', 'No'],
        1,
        'Clinicians perform additional compatibility checks before transfusion.',
      ),
    ],
  ),
  _BloodLesson(
    id: 'lesson-why-donations',
    title: 'Who May Need Blood?',
    category: 'Patient stories',
    minutes: 3,
    image: 'assets/images/learn/learn_childbirth.jpg',
    icon: Icons.volunteer_activism_rounded,
    summary:
        'See how donations support care during emergencies and ongoing treatment.',
    sections: [
      'Blood may be needed during childbirth complications, serious injuries, surgery and treatment for some illnesses. The component and amount needed depend on the patient’s condition and the clinical team’s decision.',
      'Hospitals need a dependable supply because blood products have limited storage times. Regular voluntary donations help blood services plan for everyday care as well as unexpected emergencies.',
    ],
    takeaway:
        'A steady donor community helps hospitals respond to many kinds of care.',
    sourceTitle: 'WHO: Blood products — Blood donation',
    sourceUrl:
        'https://www.who.int/news-room/questions-and-answers/item/blood-products-why-should-i-donate-blood',
    questions: [
      _LessonQuestion(
        'Who decides which blood component a patient needs?',
        ['The clinical care team', 'The donor', 'A blood-type chart by itself'],
        0,
        'The patient’s care team makes that decision.',
      ),
      _LessonQuestion(
        'Why do blood services need regular donations?',
        [
          'Blood products have limited storage times',
          'Blood can be stored forever',
          'Only one blood type is used',
        ],
        0,
        'A regular supply helps meet ongoing and unexpected needs.',
      ),
    ],
  ),
  _BloodLesson(
    id: 'lesson-donation-journey',
    title: 'From Donation to Patient',
    category: 'Donation journey',
    minutes: 4,
    image: 'assets/images/learn/learn_donation_journey.jpg',
    icon: Icons.route_rounded,
    summary:
        'Follow the steps after collection, from processing through transfusion.',
    sections: [
      'A donation visit includes registration, a private health screening, collection and a short recovery period. Staff guide each step and can answer questions before you decide whether to donate.',
      'After collection, the blood service labels, tests and processes the donation. Components are stored under controlled conditions and distributed to hospitals. Clinical staff verify the product and patient match before transfusion.',
    ],
    takeaway:
        'Careful checks happen at several stages before donated blood reaches a patient.',
    sourceTitle: 'WHO: Blood transfusion safety',
    sourceUrl: 'https://www.who.int/health-topics/blood-transfusion-safety',
    questions: [
      _LessonQuestion(
        'What happens before collection?',
        [
          'Donor registration and health screening',
          'Immediate transfusion',
          'A blood type change',
        ],
        0,
        'Registration and screening are part of a donation visit.',
      ),
      _LessonQuestion(
        'Who verifies compatibility before transfusion?',
        ['Clinical staff', 'The donor', 'The map app'],
        0,
        'Clinical teams verify the product and patient match.',
      ),
    ],
  ),
  _BloodLesson(
    id: 'lesson-donor-preparation',
    title: 'Prepare for a Donation',
    category: 'Donor wellbeing',
    minutes: 3,
    image: 'assets/images/learn/learn_quick_quiz.jpg',
    icon: Icons.health_and_safety_rounded,
    summary: 'Simple ways to look after yourself before and after donating.',
    sections: [
      'Before a donation, follow the instructions from your local blood service. Arrive feeling well, eat as advised, drink fluids and bring an accepted ID. If you feel unwell or have questions about medicines, tell the screening staff.',
      'After donation, take the rest period offered by staff, have refreshments and follow their aftercare advice. Avoid strenuous activity for the period they recommend. If you feel unwell later, contact the donation service or a health professional.',
    ],
    takeaway:
        'Your local blood service gives the final preparation and aftercare guidance.',
    sourceTitle: 'WHO: Who can give blood?',
    sourceUrl:
        'https://www.who.int/campaigns/world-blood-donor-day/who-can-give-blood',
    questions: [
      _LessonQuestion(
        'What should you do if you feel unwell on donation day?',
        [
          'Tell screening staff',
          'Hide it so you can donate',
          'Skip the screening questions',
        ],
        0,
        'Tell staff so they can advise you safely.',
      ),
      _LessonQuestion(
        'Whose preparation instructions should you follow?',
        [
          'Your local blood service',
          'A quiz result only',
          'An online compatibility chart',
        ],
        0,
        'Local blood services provide the applicable guidance.',
      ),
    ],
  ),
];

class _LessonCard extends StatelessWidget {
  const _LessonCard({
    required this.lesson,
    required this.isComplete,
    required this.onTap,
  });
  final _BloodLesson lesson;
  final bool isComplete;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
    tween: Tween(begin: 0, end: 1),
    duration: MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(milliseconds: 420),
    curve: Curves.easeOutCubic,
    builder: (context, value, child) => Opacity(
      opacity: value,
      child: Transform.translate(
        offset: Offset(0, (1 - value) * 14),
        child: child,
      ),
    ),
    child: SizedBox(
      width: 205,
      child: Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Stack(
                children: [
                  Image(
                    image: lesson.imageBytes != null
                        ? MemoryImage(lesson.imageBytes!)
                        : AssetImage(lesson.image) as ImageProvider,
                    height: 112,
                    width: double.infinity,
                    fit: BoxFit.cover,
                    errorBuilder: (_, _, _) => Container(
                      height: 112,
                      color: AppColors.alertBackground,
                      child: Icon(
                        lesson.icon,
                        color: AppColors.accent_color,
                        size: 36,
                      ),
                    ),
                  ),
                  Positioned(
                    left: 10,
                    top: 10,
                    child: _Pill(label: lesson.category),
                  ),
                  if (isComplete)
                    Positioned(
                      right: 9,
                      top: 9,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 5,
                        ),
                        decoration: BoxDecoration(
                          color: const Color(0xFFE8F7EE),
                          borderRadius: BorderRadius.circular(18),
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.check_circle_rounded,
                              size: 13,
                              color: Color(0xFF268454),
                            ),
                            SizedBox(width: 4),
                            Text(
                              'Read',
                              style: TextStyle(
                                color: Color(0xFF267B50),
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 11, 12, 10),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      lesson.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.headingSmall.copyWith(fontSize: 13),
                    ),
                    const SizedBox(height: 5),
                    Text(
                      lesson.summary,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.muted.copyWith(
                        fontSize: 10,
                        height: 1.35,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Icon(
                          Icons.menu_book_rounded,
                          size: 14,
                          color: AppColors.accent_color,
                        ),
                        const SizedBox(width: 5),
                        Text(
                          '${lesson.minutes} min read',
                          style: AppTextStyles.muted.copyWith(fontSize: 10),
                        ),
                        const Spacer(),
                        Text(
                          'Read',
                          style: AppTextStyles.headingSmall.copyWith(
                            color: AppColors.accent_color,
                            fontSize: 11,
                          ),
                        ),
                        const Icon(
                          Icons.chevron_right_rounded,
                          size: 16,
                          color: AppColors.accent_color,
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class _LessonReader extends StatefulWidget {
  const _LessonReader({
    required this.lesson,
    required this.video,
    required this.alreadyRead,
    required this.onRead,
    required this.onStartQuiz,
  });
  final _BloodLesson lesson;
  final LearnVideoContent? video;
  final bool alreadyRead;
  final VoidCallback onRead, onStartQuiz;

  @override
  State<_LessonReader> createState() => _LessonReaderState();
}

class _LessonReaderState extends State<_LessonReader> {
  final ScrollController _scrollController = ScrollController();
  late bool _readComplete = widget.alreadyRead;
  late bool _markedAsRead = widget.alreadyRead;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_checkReadProgress);
    WidgetsBinding.instance.addPostFrameCallback((_) => _checkReadProgress());
  }

  @override
  void dispose() {
    _scrollController.removeListener(_checkReadProgress);
    _scrollController.dispose();
    super.dispose();
  }

  void _checkReadProgress() {
    if (_readComplete || !_scrollController.hasClients) return;
    final position = _scrollController.position;
    if (position.maxScrollExtent <= 0 ||
        position.pixels >= position.maxScrollExtent - 24) {
      setState(() => _readComplete = true);
    }
  }

  void _markAsRead() {
    if (!_readComplete || _markedAsRead) return;
    setState(() => _markedAsRead = true);
    widget.onRead();
  }

  Future<void> _openSource() async {
    final uri = Uri.parse(widget.lesson.sourceUrl);
    final opened = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!opened && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not open the source link.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.only(
      top: 54,
      bottom: MediaQuery.viewInsetsOf(context).bottom,
    ),
    child: Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      child: Column(
        children: [
          const SizedBox(height: 12),
          Container(
            width: 38,
            height: 4,
            decoration: BoxDecoration(
              color: AppColors.divider,
              borderRadius: BorderRadius.circular(4),
            ),
          ),
          Expanded(
            child: ListView(
              controller: _scrollController,
              padding: const EdgeInsets.fromLTRB(20, 18, 20, 16),
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(18),
                  child: Image(
                    image: widget.lesson.imageBytes != null
                        ? MemoryImage(widget.lesson.imageBytes!)
                        : AssetImage(widget.lesson.image) as ImageProvider,
                    height: 190,
                    fit: BoxFit.cover,
                    errorBuilder: (_, _, _) => Container(
                      height: 190,
                      color: AppColors.alertBackground,
                      child: Icon(
                        widget.lesson.icon,
                        size: 52,
                        color: AppColors.accent_color,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 18),
                Row(
                  children: [
                    _Pill(label: widget.lesson.category),
                    const Spacer(),
                    Icon(
                      Icons.schedule_rounded,
                      size: 15,
                      color: AppColors.textSecondary,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      '${widget.lesson.minutes} min read',
                      style: AppTextStyles.muted.copyWith(fontSize: 11),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  widget.lesson.title,
                  style: AppTextStyles.headingMedium.copyWith(fontSize: 23),
                ),
                const SizedBox(height: 8),
                Text(
                  widget.lesson.summary,
                  style: AppTextStyles.bodyMedium.copyWith(
                    color: AppColors.textSecondary,
                    fontSize: 13,
                    height: 1.45,
                  ),
                ),
                const SizedBox(height: 14),
                if (widget.video case final video?) ...[
                  LearnYouTubeVideo(content: video),
                  const SizedBox(height: 14),
                ],
                for (var i = 0; i < widget.lesson.sections.length; i++) ...[
                  _LessonSectionCard(index: i, text: widget.lesson.sections[i]),
                  const SizedBox(height: 10),
                ],
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF7E8),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(
                        Icons.lightbulb_rounded,
                        color: Color(0xFFC28A14),
                        size: 19,
                      ),
                      const SizedBox(width: 9),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'KEY TAKEAWAY',
                              style: AppTextStyles.headingSmall.copyWith(
                                fontSize: 9,
                                letterSpacing: 1,
                                color: const Color(0xFF9A6710),
                              ),
                            ),
                            const SizedBox(height: 5),
                            Text(
                              widget.lesson.takeaway,
                              style: AppTextStyles.bodyMedium.copyWith(
                                fontSize: 12,
                                height: 1.4,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                Text(
                  'LEARN MORE FROM',
                  style: AppTextStyles.headingSmall.copyWith(
                    fontSize: 9,
                    letterSpacing: 1,
                    color: AppColors.textSecondary,
                  ),
                ),
                const SizedBox(height: 5),
                Text(
                  widget.lesson.sourceTitle,
                  style: AppTextStyles.bodyMedium.copyWith(fontSize: 12),
                ),
                TextButton.icon(
                  onPressed: _openSource,
                  style: TextButton.styleFrom(
                    alignment: Alignment.centerLeft,
                    padding: EdgeInsets.zero,
                    foregroundColor: AppColors.accent_color,
                  ),
                  icon: const Icon(Icons.open_in_new_rounded, size: 15),
                  label: const Text('Open trusted source'),
                ),
                const SizedBox(height: 9),
                Text(
                  'Educational summary based on the linked public health source. Follow local blood service guidance for donation decisions.',
                  style: AppTextStyles.muted.copyWith(
                    fontSize: 10,
                    height: 1.4,
                  ),
                ),
              ],
            ),
          ),
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 14),
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 280),
                switchInCurve: Curves.easeOutCubic,
                child: _markedAsRead
                    ? Column(
                        key: const ValueKey('read-complete'),
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.symmetric(vertical: 9),
                            decoration: BoxDecoration(
                              color: const Color(0xFFE8F7EE),
                              borderRadius: BorderRadius.circular(16),
                            ),
                            child: const Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(
                                  Icons.check_circle_rounded,
                                  color: Color(0xFF268454),
                                  size: 17,
                                ),
                                SizedBox(width: 7),
                                Text(
                                  'Marked as read',
                                  style: TextStyle(
                                    color: Color(0xFF267B50),
                                    fontWeight: FontWeight.w700,
                                    fontSize: 12,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 8),
                          LearnGradientButton(
                            label: 'Take a quick quiz',
                            icon: Icons.quiz_rounded,
                            onTap: widget.onStartQuiz,
                          ),
                        ],
                      )
                    : AnimatedOpacity(
                        key: const ValueKey('mark-read'),
                        duration: const Duration(milliseconds: 250),
                        opacity: _readComplete ? 1 : .52,
                        child: IgnorePointer(
                          ignoring: !_readComplete,
                          child: LearnGradientButton(
                            label: _readComplete
                                ? 'Mark this lesson as read'
                                : 'Read to the end to unlock',
                            icon: _readComplete
                                ? Icons.check_rounded
                                : Icons.lock_outline_rounded,
                            onTap: _markAsRead,
                          ),
                        ),
                      ),
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

class _LessonSectionCard extends StatelessWidget {
  const _LessonSectionCard({required this.index, required this.text});
  final int index;
  final String text;

  static const _icons = [
    Icons.water_drop_rounded,
    Icons.health_and_safety_rounded,
    Icons.favorite_rounded,
    Icons.bloodtype_rounded,
  ];
  static const _colors = [
    Color(0xFFE63950),
    Color(0xFF5576B8),
    Color(0xFF32936F),
    Color(0xFF9A5CA8),
  ];

  @override
  Widget build(BuildContext context) {
    final color = _colors[index % _colors.length];
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: color.withValues(alpha: .055),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: color.withValues(alpha: .13)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: color.withValues(alpha: .12),
              borderRadius: BorderRadius.circular(11),
            ),
            child: Icon(_icons[index % _icons.length], color: color, size: 18),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Text(
              text,
              style: AppTextStyles.body.copyWith(
                fontSize: 13,
                height: 1.55,
                color: AppColors.textPrimary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.label});
  final String label;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
    decoration: BoxDecoration(
      color: Colors.white.withValues(alpha: .94),
      borderRadius: BorderRadius.circular(20),
    ),
    child: Text(
      label,
      style: AppTextStyles.headingSmall.copyWith(
        fontSize: 9,
        color: AppColors.accent_color,
      ),
    ),
  );
}

class _LessonQuiz {
  static Future<void> open(
    BuildContext context, {
    required _BloodLesson lesson,
    required LearnQuizComplete onComplete,
  }) => showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _LessonQuizSheet(lesson: lesson, onComplete: onComplete),
  );
}

class _LessonQuizSheet extends StatefulWidget {
  const _LessonQuizSheet({required this.lesson, required this.onComplete});
  final _BloodLesson lesson;
  final LearnQuizComplete onComplete;

  @override
  State<_LessonQuizSheet> createState() => _LessonQuizSheetState();
}

class _LessonQuizSheetState extends State<_LessonQuizSheet> {
  int _index = 0, _score = 0;
  int? _selected, _awardedXp = 0;
  bool _answered = false, _finished = false, _saving = false;

  void _answer(int index) {
    if (_answered) return;
    setState(() {
      _selected = index;
      _answered = true;
      if (index == widget.lesson.questions[_index].answer) _score++;
    });
  }

  Future<void> _next() async {
    if (_index == widget.lesson.questions.length - 1) {
      final outcome = LearnQuizOutcome(
        quizId: widget.lesson.id,
        correctAnswers: _score,
        totalQuestions: widget.lesson.questions.length,
      );
      setState(() {
        _finished = true;
        _saving = true;
      });
      final awardedXp = await widget.onComplete(outcome);
      if (!mounted) return;
      setState(() {
        _awardedXp = awardedXp;
        _saving = false;
      });
    } else {
      setState(() {
        _index++;
        _selected = null;
        _answered = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final question = widget.lesson.questions[_index];
    final passingScore = (widget.lesson.questions.length * 80 + 99) ~/ 100;
    final passed = _score >= passingScore;
    final rewardMessage = !passed
        ? 'No XP earned this time.'
        : _saving
        ? 'Saving your XP…'
        : _awardedXp == null
        ? 'Couldn\'t save your XP. Check your connection and retake the quiz.'
        : _awardedXp! > 0
        ? 'You earned $_awardedXp XP.'
        : 'XP for this quiz was already claimed.';
    return Padding(
      padding: EdgeInsets.only(
        top: 76,
        bottom: MediaQuery.viewInsetsOf(context).bottom,
      ),
      child: Container(
        height: MediaQuery.sizeOf(context).height * .72,
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 18),
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 38,
                height: 4,
                decoration: BoxDecoration(
                  color: AppColors.divider,
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: Text(
                    _finished ? 'Lesson complete' : widget.lesson.title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyles.headingMedium.copyWith(fontSize: 18),
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.close_rounded),
                ),
              ],
            ),
            if (_finished) ...[
              Expanded(
                child: Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.emoji_events_rounded,
                        color: Color(0xFFE0A426),
                        size: 56,
                      ),
                      const SizedBox(height: 12),
                      Text(
                        passed ? 'Quiz passed!' : 'Keep practicing!',
                        style: AppTextStyles.headingMedium,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'You got $_score of ${widget.lesson.questions.length} correct.',
                        textAlign: TextAlign.center,
                        style: AppTextStyles.body,
                      ),
                      const SizedBox(height: 6),
                      Text(
                        passed
                            ? rewardMessage
                            : '$rewardMessage Need $passingScore correct to pass.',
                        textAlign: TextAlign.center,
                        style: AppTextStyles.headingSmall.copyWith(
                          color: const Color(0xFF9A6710),
                          fontSize: 13,
                        ),
                      ),
                      const SizedBox(height: 20),
                      LearnGradientButton(
                        label: 'Done',
                        onTap: () => Navigator.pop(context),
                      ),
                    ],
                  ),
                ),
              ),
            ] else ...[
              Text(
                'Question ${_index + 1} of ${widget.lesson.questions.length}',
                style: AppTextStyles.muted.copyWith(fontSize: 11),
              ),
              const SizedBox(height: 8),
              ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: LinearProgressIndicator(
                  value: (_index + 1) / widget.lesson.questions.length,
                  minHeight: 7,
                  color: AppColors.accent_color,
                  backgroundColor: AppColors.alertBackground,
                ),
              ),
              const SizedBox(height: 22),
              Text(
                question.prompt,
                style: AppTextStyles.headingSmall.copyWith(fontSize: 17),
              ),
              const SizedBox(height: 14),
              Expanded(
                child: ListView.separated(
                  itemCount: question.options.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 9),
                  itemBuilder: (context, index) {
                    final correct = _answered && index == question.answer;
                    final wrong =
                        _answered &&
                        index == _selected &&
                        index != question.answer;
                    return InkWell(
                      onTap: () => _answer(index),
                      borderRadius: BorderRadius.circular(14),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 220),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: correct
                              ? const Color(0xFFE9F8EF)
                              : wrong
                              ? AppColors.alertBackground
                              : Colors.white,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: correct
                                ? AppColors.success
                                : wrong
                                ? AppColors.error
                                : AppColors.divider,
                          ),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                question.options[index],
                                style: AppTextStyles.bodyMedium.copyWith(
                                  fontSize: 13,
                                ),
                              ),
                            ),
                            if (correct)
                              const Icon(
                                Icons.check_circle,
                                color: AppColors.success,
                                size: 18,
                              ),
                            if (wrong)
                              const Icon(
                                Icons.cancel,
                                color: AppColors.error,
                                size: 18,
                              ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
              if (_answered) ...[
                Text(
                  question.explanation,
                  style: AppTextStyles.body.copyWith(fontSize: 12, height: 1.4),
                ),
                const SizedBox(height: 12),
                LearnGradientButton(
                  label: _index == widget.lesson.questions.length - 1
                      ? 'See results'
                      : 'Next question',
                  onTap: _next,
                ),
              ],
            ],
          ],
        ),
      ),
    );
  }
}
