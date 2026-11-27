import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';

class LearnQuickAccess extends StatelessWidget {
  const LearnQuickAccess({
    super.key,
    required this.onSelect,
    this.compact = false,
  });

  final ValueChanged<String> onSelect;
  final bool compact;

  static const _items = <(String, String, IconData)>[
    ('Lessons', 'library', Icons.menu_book_rounded),
    ('Blood basics', 'components', Icons.opacity_rounded),
    ('Eligibility', 'eligibility', Icons.fact_check_rounded),
    ('Quick quiz', 'quiz', Icons.quiz_rounded),
  ];

  @override
  Widget build(BuildContext context) => Padding(
    padding: compact
        ? const EdgeInsets.only(bottom: 3)
        : const EdgeInsets.fromLTRB(16, 16, 16, 3),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (!compact)
          Padding(
            padding: const EdgeInsets.only(left: 4, bottom: 10),
            child: Row(
              children: [
                const Icon(
                  Icons.bolt_rounded,
                  color: AppColors.accent_color,
                  size: 18,
                ),
                const SizedBox(width: 6),
                Text(
                  'Jump into a topic',
                  style: AppTextStyles.headingSmall.copyWith(fontSize: 14),
                ),
              ],
            ),
          ),
        SizedBox(
          height: 43,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: _items.length,
            separatorBuilder: (_, _) => const SizedBox(width: 8),
            itemBuilder: (context, index) {
              final (label, id, icon) = _items[index];
              return Material(
                color: Colors.white,
                borderRadius: BorderRadius.circular(22),
                child: InkWell(
                  borderRadius: BorderRadius.circular(22),
                  onTap: () => onSelect(id),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 13),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(22),
                      border: Border.all(color: AppColors.divider),
                    ),
                    child: Row(
                      children: [
                        Icon(icon, size: 16, color: AppColors.accent_color),
                        const SizedBox(width: 7),
                        Text(
                          label,
                          style: AppTextStyles.bodyMedium.copyWith(
                            fontSize: 11,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      ],
    ),
  );
}
