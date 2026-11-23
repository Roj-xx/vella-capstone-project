import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';
import 'learn_content.dart';
import 'learn_shared.dart';

class LearnFaq extends StatefulWidget {
  const LearnFaq({super.key});
  @override
  State<LearnFaq> createState() => _LearnFaqState();
}

class _LearnFaqState extends State<LearnFaq> {
  int? _open;
  final Map<int, bool> _feedback = {};

  @override
  Widget build(BuildContext context) => LearnCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const LearnSectionTitle(
          icon: Icons.help_outline_rounded,
          title: 'Frequently Asked Questions',
          subtitle: 'Quick answers for new donors',
        ),
        const SizedBox(height: 10),
        for (var i = 0; i < learnFaqs.length; i++)
          _FaqRow(
            index: i,
            item: learnFaqs[i],
            open: _open == i,
            feedback: _feedback[i],
            onTap: () => setState(() => _open = _open == i ? null : i),
            onFeedback: (value) {
              setState(() => _feedback[i] = value);
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Thanks for your feedback'),
                  duration: Duration(milliseconds: 1500),
                ),
              );
            },
          ),
      ],
    ),
  );
}

class _FaqRow extends StatelessWidget {
  const _FaqRow({
    required this.index,
    required this.item,
    required this.open,
    required this.feedback,
    required this.onTap,
    required this.onFeedback,
  });
  final int index;
  final (String, String) item;
  final bool open;
  final bool? feedback;
  final VoidCallback onTap;
  final ValueChanged<bool> onFeedback;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 12),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  item.$1,
                  style: AppTextStyles.headingSmall.copyWith(fontSize: 13),
                ),
              ),
              AnimatedRotation(
                turns: open ? .5 : 0,
                duration: const Duration(milliseconds: 200),
                child: const Icon(
                  Icons.keyboard_arrow_down,
                  color: AppColors.accent_color,
                ),
              ),
            ],
          ),
        ),
      ),
      AnimatedSize(
        duration: const Duration(milliseconds: 200),
        curve: Curves.easeInOut,
        child: open
            ? Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.$2,
                      style: AppTextStyles.body.copyWith(
                        fontSize: 12,
                        height: 1.45,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Text(
                          'Was this helpful?',
                          style: AppTextStyles.muted.copyWith(fontSize: 10),
                        ),
                        const SizedBox(width: 8),
                        IconButton(
                          visualDensity: VisualDensity.compact,
                          tooltip: 'Yes, helpful',
                          onPressed: () => onFeedback(true),
                          icon: Icon(
                            Icons.thumb_up_alt_rounded,
                            size: 16,
                            color: feedback == true
                                ? AppColors.accent_color
                                : AppColors.textSubtle,
                          ),
                        ),
                        IconButton(
                          visualDensity: VisualDensity.compact,
                          tooltip: 'No, not helpful',
                          onPressed: () => onFeedback(false),
                          icon: Icon(
                            Icons.thumb_down_alt_rounded,
                            size: 16,
                            color: feedback == false
                                ? AppColors.accent_color
                                : AppColors.textSubtle,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              )
            : const SizedBox(width: double.infinity),
      ),
      const Divider(height: 1),
    ],
  );
}
