import 'package:flutter/material.dart';

import 'rewards_tokens.dart';

class RewardsSectionHeader extends StatelessWidget {
  const RewardsSectionHeader({
    super.key,
    required this.title,
    this.onSeeAll,
    this.label = 'See all',
    this.actionKey,
    this.dark = false,
    this.subtitle,
  });

  final String title;
  final VoidCallback? onSeeAll;
  final String label;
  final Key? actionKey;
  final bool dark;
  final String? subtitle;

  @override
  Widget build(BuildContext context) {
    final actionColor = dark ? RewardsTokens.goldLight : RewardsTokens.crimson;
    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Semantics(
                header: true,
                child: Text(
                  title,
                  style: RewardsTokens.text(
                    18,
                    color: dark ? RewardsTokens.white : RewardsTokens.ink,
                    weight: FontWeight.w700,
                  ),
                ),
              ),
              if (subtitle case final description?) ...[
                const SizedBox(height: 4),
                Text(
                  description,
                  style: RewardsTokens.text(
                    12,
                    color: dark
                        ? RewardsTokens.darkCaption
                        : RewardsTokens.muted,
                  ),
                ),
              ],
            ],
          ),
        ),
        if (onSeeAll != null)
          Material(
            type: MaterialType.transparency,
            child: InkWell(
              key: actionKey,
              onTap: onSeeAll,
              borderRadius: BorderRadius.circular(RewardsTokens.chipRadius),
              child: Semantics(
                button: true,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(
                    minHeight: RewardsTokens.tapSize,
                  ),
                  child: Padding(
                    padding: const EdgeInsets.only(left: 8),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          label,
                          style: RewardsTokens.text(
                            13,
                            color: actionColor,
                            weight: FontWeight.w500,
                          ),
                        ),
                        Icon(
                          Icons.chevron_right_rounded,
                          size: 16,
                          color: actionColor,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}
