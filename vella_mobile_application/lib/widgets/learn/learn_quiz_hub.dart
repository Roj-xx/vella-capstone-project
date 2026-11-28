import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';
import 'learn_shared.dart';

class LearnQuizOutcome {
  const LearnQuizOutcome({
    required this.quizId,
    required this.correctAnswers,
    required this.totalQuestions,
  });

  final String quizId;
  final int correctAnswers;
  final int totalQuestions;

  int get passingScore => (totalQuestions * 80 + 99) ~/ 100;
  bool get passed => totalQuestions > 0 && correctAnswers >= passingScore;
}

// Resolves to the XP awarded, or null when it could not be saved.
typedef LearnQuizComplete = Future<int?> Function(LearnQuizOutcome outcome);

class LearnQuizHub extends StatelessWidget {
  const LearnQuizHub({
    super.key,
    this.onComplete,
    this.points = 0,
    this.quizId = 'blood-basics',
  });
  final LearnQuizComplete? onComplete;
  final int points;
  final String quizId;

  static Future<void> open(
    BuildContext context, {
    LearnQuizComplete? onComplete,
    String quizId = 'blood-basics',
    String title = 'Blood basics quiz',
    List<LearnQuizQuestion>? questions,
  }) => showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _QuizSheet(
      onComplete: onComplete,
      quizId: quizId,
      title: title,
      questions: questions ?? _defaultQuestions,
    ),
  );
  @override
  Widget build(BuildContext context) => LearnCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Expanded(
              child: LearnSectionTitle(
                icon: Icons.quiz_rounded,
                title: 'Knowledge Check',
                subtitle: 'Short questions to help you remember',
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
              decoration: BoxDecoration(
                color: const Color(0xFFFFF4D9),
                borderRadius: BorderRadius.circular(20),
              ),
              child: Text(
                '★ $points XP',
                style: AppTextStyles.headingSmall.copyWith(
                  fontSize: 10,
                  color: const Color(0xFF9A6710),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        Text(
          'Practice with a quick multiple-choice quiz. Answers include a short explanation.',
          style: AppTextStyles.body.copyWith(fontSize: 12, height: 1.45),
        ),
        const SizedBox(height: 12),
        LearnGradientButton(
          label: 'Start a quick quiz',
          icon: Icons.play_arrow_rounded,
          onTap: () => open(context, quizId: quizId, onComplete: onComplete),
        ),
      ],
    ),
  );
}

class LearnQuizQuestion {
  const LearnQuizQuestion(
    this.prompt,
    this.options,
    this.answer,
    this.explanation,
  );
  final String prompt;
  final List<String> options;
  final int answer;
  final String explanation;
}

const _defaultQuestions = [
  LearnQuizQuestion(
    'Which part of blood helps it clot?',
    ['Red cells', 'Platelets', 'Plasma', 'Antibodies'],
    1,
    'Platelets help form clots and control bleeding.',
  ),
  LearnQuizQuestion(
    'Which blood type is a universal red cell donor?',
    ['AB+', 'A-', 'O-', 'B+'],
    2,
    'O negative red cells can generally be given to any ABO/Rh type in emergency settings, subject to clinical protocols.',
  ),
  LearnQuizQuestion(
    'What should you do after donating?',
    [
      'Leave immediately',
      'Rest and have a snack',
      'Exercise hard',
      'Skip fluids',
    ],
    1,
    'Rest, have refreshments and follow the staff’s aftercare guidance.',
  ),
];

class _QuizSheet extends StatefulWidget {
  const _QuizSheet({
    this.onComplete,
    required this.quizId,
    required this.title,
    required this.questions,
  });
  final LearnQuizComplete? onComplete;
  final String quizId;
  final String title;
  final List<LearnQuizQuestion> questions;
  @override
  State<_QuizSheet> createState() => _QuizSheetState();
}

class _QuizSheetState extends State<_QuizSheet> {
  int _index = 0, _correctAnswers = 0, _streak = 0;
  int? _choice, _awardedXp = 0;
  bool _submitted = false, _finished = false, _saving = false;
  void _submit(int choice) {
    if (_submitted) return;
    setState(() {
      _choice = choice;
      _submitted = true;
      if (choice == widget.questions[_index].answer) {
        _correctAnswers++;
        _streak++;
      } else {
        _streak = 0;
      }
    });
  }

  Future<void> _next() async {
    if (_index == widget.questions.length - 1) {
      final outcome = LearnQuizOutcome(
        quizId: widget.quizId,
        correctAnswers: _correctAnswers,
        totalQuestions: widget.questions.length,
      );
      setState(() {
        _finished = true;
        _saving = true;
      });
      final awardedXp = widget.onComplete == null
          ? 0
          : await widget.onComplete!(outcome);
      if (!mounted) return;
      setState(() {
        _awardedXp = awardedXp;
        _saving = false;
      });
    } else {
      setState(() {
        _index++;
        _choice = null;
        _submitted = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final q = widget.questions[_index];
    final passingScore = (widget.questions.length * 80 + 99) ~/ 100;
    final passed = _correctAnswers >= passingScore;
    final outcomeTitle = passed ? 'Quiz passed!' : 'Keep practicing!';
    final outcomeMessage = passed
        ? 'You met the passing score.'
        : 'You need $passingScore correct answers to pass.';
    final rewardMessage = !passed
        ? 'No XP earned this time.'
        : _saving
        ? 'Saving your XP…'
        : _awardedXp == null
        ? 'Couldn\'t save your XP. Check your connection and retake the quiz.'
        : _awardedXp! > 0
        ? 'You earned $_awardedXp XP.'
        : widget.onComplete == null
        ? 'XP reward is unavailable here.'
        : 'XP for this quiz was already claimed.';
    return Padding(
      padding: EdgeInsets.only(
        top: 65,
        bottom: MediaQuery.viewInsetsOf(context).bottom,
      ),
      child: Container(
        height: MediaQuery.sizeOf(context).height * .78,
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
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
                  borderRadius: BorderRadius.circular(5),
                ),
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: Text(
                    _finished ? 'Quiz complete' : widget.title,
                    style: AppTextStyles.headingMedium.copyWith(fontSize: 19),
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.close),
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
                        size: 54,
                      ),
                      const SizedBox(height: 12),
                      Text(outcomeTitle, style: AppTextStyles.headingMedium),
                      Text(
                        'You got $_correctAnswers of ${widget.questions.length} correct. $outcomeMessage',
                        textAlign: TextAlign.center,
                        style: AppTextStyles.body,
                      ),
                      const SizedBox(height: 6),
                      Text(
                        rewardMessage,
                        textAlign: TextAlign.center,
                        style: AppTextStyles.headingSmall.copyWith(
                          color: const Color(0xFF9A6710),
                          fontSize: 13,
                        ),
                      ),
                      const SizedBox(height: 20),
                      LearnGradientButton(
                        label: 'Done',
                        onTap: () => Navigator.of(context).pop(),
                      ),
                    ],
                  ),
                ),
              ),
            ] else ...[
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Question ${_index + 1} of ${widget.questions.length}',
                      style: AppTextStyles.muted.copyWith(fontSize: 11),
                    ),
                  ),
                  Text(
                    '✓ $_correctAnswers  ·  🔥 $_streak',
                    style: AppTextStyles.headingSmall.copyWith(
                      fontSize: 11,
                      color: const Color(0xFF9A6710),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              LinearProgressIndicator(
                value: (_index + 1) / widget.questions.length,
                color: AppColors.accent_color,
                backgroundColor: AppColors.alertBackground,
              ),
              const SizedBox(height: 22),
              Text(
                q.prompt,
                style: AppTextStyles.headingSmall.copyWith(fontSize: 17),
              ),
              const SizedBox(height: 14),
              Expanded(
                child: ListView.separated(
                  itemCount: q.options.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 9),
                  itemBuilder: (context, i) {
                    final correct = _submitted && i == q.answer;
                    final wrong = _submitted && i == _choice && i != q.answer;
                    return InkWell(
                      onTap: _submitted ? null : () => _submit(i),
                      borderRadius: BorderRadius.circular(14),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 220),
                        padding: const EdgeInsets.all(13),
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
                                q.options[i],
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
              if (_submitted) ...[
                Text(
                  q.explanation,
                  style: AppTextStyles.body.copyWith(fontSize: 12, height: 1.4),
                ),
                const SizedBox(height: 12),
                LearnGradientButton(
                  label: _index == widget.questions.length - 1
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
