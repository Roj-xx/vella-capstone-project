import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';
import 'learn_content.dart';
import 'learn_shared.dart';

class LearnMythsFacts extends StatefulWidget {
  const LearnMythsFacts({super.key});
  @override
  State<LearnMythsFacts> createState() => _LearnMythsFactsState();
}

class _LearnMythsFactsState extends State<LearnMythsFacts>
    with SingleTickerProviderStateMixin {
  int _index = 0;
  double _drag = 0;
  bool _answered = false, _correct = false;
  late final AnimationController _exit = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 260),
  );
  @override
  void dispose() {
    _exit.dispose();
    super.dispose();
  }

  void _answer(bool fact) {
    if (_answered) return;
    setState(() {
      _answered = true;
      _correct = fact == mythFacts[_index].isFact;
    });
  }

  Future<void> _next() async {
    await _exit.forward();
    if (!mounted) return;
    setState(() {
      _index = (_index + 1) % mythFacts.length;
      _answered = false;
      _drag = 0;
    });
    _exit.reset();
  }

  @override
  Widget build(BuildContext context) {
    final item = mythFacts[_index];
    return LearnCard(
      child: Column(
        children: [
          const LearnSectionTitle(
            icon: Icons.lightbulb_outline_rounded,
            title: 'Myths vs. Facts',
            subtitle: 'Swipe left for myth · right for fact',
          ),
          const SizedBox(height: 16),
          AnimatedBuilder(
            animation: _exit,
            builder: (context, child) => Opacity(
              opacity: 1 - _exit.value,
              child: Transform.translate(
                offset: Offset(
                  _drag + (_drag < 0 ? -1 : 1) * 260 * _exit.value,
                  0,
                ),
                child: child,
              ),
            ),
            child: GestureDetector(
              onHorizontalDragUpdate: (d) =>
                  setState(() => _drag = (_drag + d.delta.dx).clamp(-160, 160)),
              onHorizontalDragEnd: (d) {
                if (_drag.abs() > 80) {
                  _answer(_drag > 0);
                } else {
                  setState(() => _drag = 0);
                }
              },
              child: Transform.rotate(
                angle: _drag / 160 * .12,
                child: Container(
                  width: double.infinity,
                  constraints: const BoxConstraints(minHeight: 148),
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: _answered
                        ? (_correct
                              ? const Color(0xFFE9F8EF)
                              : AppColors.alertBackground)
                        : const Color(0xFFFFF7F8),
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(
                      color: _answered
                          ? (_correct ? AppColors.success : AppColors.error)
                          : AppColors.alertBorder,
                    ),
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        item.statement,
                        textAlign: TextAlign.center,
                        style: AppTextStyles.headingSmall.copyWith(
                          fontSize: 16,
                          height: 1.3,
                        ),
                      ),
                      if (_answered) ...[
                        const SizedBox(height: 12),
                        Text(
                          _correct ? 'Correct!' : 'Not quite',
                          style: AppTextStyles.headingSmall.copyWith(
                            color: _correct
                                ? AppColors.success
                                : AppColors.error,
                          ),
                        ),
                        const SizedBox(height: 5),
                        Text(
                          item.explanation,
                          textAlign: TextAlign.center,
                          style: AppTextStyles.body.copyWith(
                            fontSize: 11,
                            height: 1.4,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 12),
          if (!_answered)
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => _answer(false),
                    icon: const Icon(Icons.close_rounded),
                    label: const Text('Myth'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.accent_color,
                      side: const BorderSide(color: AppColors.alertBorder),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: () => _answer(true),
                    icon: const Icon(Icons.check_rounded),
                    label: const Text('Fact'),
                  ),
                ),
              ],
            )
          else
            LearnGradientButton(
              label: 'Next card',
              icon: Icons.arrow_forward_rounded,
              onTap: _next,
            ),
        ],
      ),
    );
  }
}
