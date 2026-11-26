import 'package:flutter/material.dart';

import 'gallooner_tokens.dart';

enum GalloonerDemoEligibility {
  eligible('Eligible'),
  notYetEligible('Not yet eligible'),
  pending('Pending');

  const GalloonerDemoEligibility(this.label);

  final String label;
}

class GalloonerDemoControl extends StatelessWidget {
  const GalloonerDemoControl({
    super.key,
    required this.eligibility,
    required this.onEligibilityChanged,
  });

  final GalloonerDemoEligibility eligibility;
  final ValueChanged<GalloonerDemoEligibility> onEligibilityChanged;

  void _showEligibility(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      showDragHandle: true,
      isScrollControlled: true,
      backgroundColor: palette.surface,
      builder: (context) => SafeArea(
        top: false,
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('PROTOTYPE ONLY', style: palette.milestoneLabel),
              const SizedBox(height: 4),
              Text('Donation eligibility', style: palette.sectionTitle),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 4,
                children: [
                  for (final state in GalloonerDemoEligibility.values)
                    ChoiceChip(
                      label: Text(state.label),
                      labelStyle: palette.supportingTitle,
                      selected: state == eligibility,
                      selectedColor: palette.goldWash,
                      onSelected: (_) {
                        onEligibilityChanged(state);
                        Navigator.of(context).pop();
                      },
                    ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => TextButton.icon(
    onPressed: () => _showEligibility(context),
    icon: const Icon(Icons.science_outlined, size: 16),
    label: const Text('Demo eligibility options'),
    style: TextButton.styleFrom(
      foregroundColor: GalloonerTokens.of(context).inkSecondary,
      textStyle: GalloonerTokens.of(context).caption,
    ),
  );
}
