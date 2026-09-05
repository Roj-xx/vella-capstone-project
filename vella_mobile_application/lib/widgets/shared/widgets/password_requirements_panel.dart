import 'package:flutter/material.dart';

import '../../../core/theme/theme.dart';
import '../../../core/utils/responsive.dart';

class PasswordRequirementsPanel extends StatelessWidget {
  final TextEditingController controller;
  final bool hasMinLength;
  final bool hasUpper;
  final bool hasLower;
  final bool hasNumber;
  final bool hasSpecial;

  const PasswordRequirementsPanel({
    super.key,
    required this.controller,
    required this.hasMinLength,
    required this.hasUpper,
    required this.hasLower,
    required this.hasNumber,
    required this.hasSpecial,
  });

  int get _score =>
      [hasMinLength, hasUpper, hasLower, hasNumber, hasSpecial]
          .where((met) => met)
          .length;

  int get _level {
    if (controller.text.isEmpty) return 0;
    if (_score <= 2) return 1;
    if (_score <= 4) return 2;
    return 3;
  }

  String get _label {
    switch (_level) {
      case 1:
        return 'Weak';
      case 2:
        return 'Fair';
      case 3:
        return 'Strong';
      default:
        return '';
    }
  }

  Color get _color {
    switch (_level) {
      case 1:
        return const Color(0xFFE53935);
      case 2:
        return const Color(0xFFFB8C00);
      case 3:
        return const Color(0xFF22A354);
      default:
        return const Color(0xFFE4E7EC);
    }
  }

  @override
  Widget build(BuildContext context) {
    final show = controller.text.isNotEmpty;

    return AnimatedSize(
      duration: const Duration(milliseconds: 220),
      curve: Curves.easeInOut,
      alignment: Alignment.topCenter,
      child: !show
          ? const SizedBox.shrink()
          : Container(
              width: double.infinity,
              margin: EdgeInsets.only(top: context.rs(8)),
              padding: EdgeInsets.symmetric(
                horizontal: context.rs(12),
                vertical: context.rs(10),
              ),
              decoration: BoxDecoration(
                color: AppColors.softInputFill,
                borderRadius: BorderRadius.circular(context.rs(12)),
                border: Border.all(color: AppColors.divider),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'Password must contain:',
                    style: TextStyle(
                      fontFamily: AppTextStyles.fontFamily,
                      fontSize: context.rf(11),
                      fontWeight: FontWeight.w600,
                      color: AppColors.textSubtle,
                    ),
                  ),
                  SizedBox(height: context.rs(4)),
                  _RequirementRow(
                    label: 'At least 8 characters',
                    met: hasMinLength,
                  ),
                  _RequirementRow(label: 'Uppercase letter', met: hasUpper),
                  _RequirementRow(label: 'Lowercase letter', met: hasLower),
                  _RequirementRow(label: 'Number', met: hasNumber),
                  _RequirementRow(label: 'Special character', met: hasSpecial),
                  SizedBox(height: context.rs(8)),
                  _StrengthBar(level: _level, color: _color, label: _label),
                ],
              ),
            ),
    );
  }
}

class _RequirementRow extends StatelessWidget {
  final String label;
  final bool met;

  const _RequirementRow({required this.label, required this.met});

  @override
  Widget build(BuildContext context) {
    final color = met ? const Color(0xFF22A354) : AppColors.textSubtle;

    return Padding(
      padding: EdgeInsets.symmetric(vertical: context.rs(2.5)),
      child: Row(
        children: [
          AnimatedContainer(
            duration: const Duration(milliseconds: 180),
            width: context.rs(16),
            height: context.rs(16),
            decoration: BoxDecoration(
              color: met ? color : Colors.transparent,
              shape: BoxShape.circle,
              border: Border.all(
                color: met ? color : const Color(0xFFD0D5DD),
                width: 1.4,
              ),
            ),
            child: met
                ? Icon(Icons.check, size: context.rs(10), color: Colors.white)
                : null,
          ),
          SizedBox(width: context.rs(8)),
          Expanded(
            child: Text(
              label,
              style: TextStyle(
                fontFamily: AppTextStyles.fontFamily,
                fontSize: context.rf(12),
                fontWeight: FontWeight.w600,
                color: color,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _StrengthBar extends StatelessWidget {
  final int level;
  final Color color;
  final String label;

  const _StrengthBar({
    required this.level,
    required this.color,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: Row(
            children: List.generate(3, (index) {
              return Expanded(
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 220),
                  height: context.rs(4),
                  margin: EdgeInsets.only(right: index == 2 ? 0 : context.rs(5)),
                  decoration: BoxDecoration(
                    color: index < level ? color : const Color(0xFFE4E7EC),
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
              );
            }),
          ),
        ),
        SizedBox(width: context.rs(8)),
        Text(
          label,
          style: TextStyle(
            fontFamily: AppTextStyles.fontFamily,
            fontSize: context.rf(11),
            fontWeight: FontWeight.w700,
            color: color,
          ),
        ),
      ],
    );
  }
}
