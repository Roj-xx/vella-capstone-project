import 'package:flutter/material.dart';

import 'rewards_tokens.dart';

class RewardsHeader extends StatelessWidget {
  const RewardsHeader({
    super.key,
    this.onBack,
    this.title = 'Rewards',
    this.titleSize = 18,
    this.horizontalInset = RewardsTokens.pageInset,
  });

  final VoidCallback? onBack;
  final String title;
  final double titleSize;
  final double horizontalInset;

  @override
  Widget build(BuildContext context) => SafeArea(
    bottom: false,
    child: Padding(
      padding: EdgeInsets.symmetric(horizontal: horizontalInset, vertical: 6),
      child: Row(
        children: [
          if (onBack == null)
            const SizedBox.square(dimension: RewardsTokens.tapSize)
          else
            _HeaderButton(
              icon: Icons.arrow_back_ios_new_rounded,
              label: MaterialLocalizations.of(context).backButtonTooltip,
              color: RewardsTokens.crimson,
              onTap: onBack,
            ),
          Expanded(
            child: Semantics(
              header: true,
              child: Text(
                title,
                textAlign: TextAlign.center,
                style: RewardsTokens.text(titleSize, weight: FontWeight.w700),
              ),
            ),
          ),
          const SizedBox.square(dimension: RewardsTokens.tapSize),
        ],
      ),
    ),
  );
}

class _HeaderButton extends StatelessWidget {
  const _HeaderButton({
    required this.icon,
    required this.label,
    required this.color,
    this.onTap,
  });

  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => Tooltip(
    message: label,
    excludeFromSemantics: true,
    child: DecoratedBox(
      decoration: const BoxDecoration(
        color: RewardsTokens.white,
        shape: BoxShape.circle,
        boxShadow: RewardsTokens.headerButtonShadow,
      ),
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          onTap: onTap,
          customBorder: const CircleBorder(),
          child: Semantics(
            label: label,
            button: true,
            child: SizedBox.square(
              dimension: RewardsTokens.tapSize,
              child: DecoratedBox(
                decoration: const ShapeDecoration(
                  shape: CircleBorder(
                    side: BorderSide(color: RewardsTokens.hairline),
                  ),
                ),
                child: Icon(icon, size: 18, color: color),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}
