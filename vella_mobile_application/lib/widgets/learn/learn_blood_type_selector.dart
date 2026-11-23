import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';

const learnBloodTypes = <String>[
  'A+',
  'A-',
  'B+',
  'B-',
  'O+',
  'O-',
  'AB+',
  'AB-',
];

class LearnBloodTypeSelector extends StatelessWidget {
  const LearnBloodTypeSelector({
    super.key,
    required this.selected,
    required this.onSelected,
  });
  final String selected;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) => GridView.builder(
    shrinkWrap: true,
    physics: const NeverScrollableScrollPhysics(),
    itemCount: learnBloodTypes.length,
    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
      crossAxisCount: 4,
      mainAxisExtent: 42,
      crossAxisSpacing: 8,
      mainAxisSpacing: 8,
    ),
    itemBuilder: (context, index) {
      final type = learnBloodTypes[index];
      final active = type == selected;
      return Semantics(
        button: true,
        selected: active,
        label: '$type blood type',
        child: AnimatedScale(
          scale: active ? 1 : .96,
          duration: const Duration(milliseconds: 160),
          curve: Curves.easeOutBack,
          child: Material(
            color: active ? AppColors.accent_color : const Color(0xFFFFF5F6),
            borderRadius: BorderRadius.circular(13),
            child: InkWell(
              borderRadius: BorderRadius.circular(13),
              onTap: () => onSelected(type),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 180),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(13),
                  border: Border.all(
                    color: active
                        ? AppColors.accent_color
                        : AppColors.alertBorder,
                    width: active ? 1.5 : 1,
                  ),
                ),
                child: Text(
                  type,
                  style: AppTextStyles.headingSmall.copyWith(
                    fontSize: 14,
                    color: active ? Colors.white : AppColors.accent_color,
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    },
  );
}
