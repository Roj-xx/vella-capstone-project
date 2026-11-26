import 'package:flutter/material.dart';

import 'gallooner_tokens.dart';

class GalloonerDonationCta extends StatelessWidget {
  const GalloonerDonationCta({
    super.key,
    required this.unlocked,
    required this.eligible,
    required this.onDrives,
    required this.onHistory,
    this.nextEligibleDate,
  });

  final bool unlocked;
  final bool eligible;
  final DateTime? nextEligibleDate;
  final VoidCallback onDrives;
  final VoidCallback onHistory;

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    if (unlocked) {
      return DecoratedBox(
        decoration: palette.card(
          fill: const Color(0xFFFFFBF2),
          border: palette.goldLine,
        ),
        child: Padding(
          padding: GalloonerTokens.cardPadding,
          child: Row(
            children: [
              Icon(Icons.favorite_border_rounded, color: palette.goldDeep),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  'Thank you for giving. Eligible donors may continue to donate during future drives.',
                  style: palette.body,
                ),
              ),
            ],
          ),
        ),
      );
    }

    final nextDate = nextEligibleDate;
    final canFindDrive = eligible && nextDate == null;
    final status = nextDate != null
        ? MaterialLocalizations.of(context).formatShortMonthDay(nextDate)
        : eligible
        ? "You're eligible to donate"
        : 'Not yet eligible';
    return DecoratedBox(
      decoration: palette.card(),
      child: Padding(
        padding: GalloonerTokens.cardPadding,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: GalloonerTokens.roseSurface,
                borderRadius: BorderRadius.circular(16),
              ),
              child: Row(
                children: [
                  DecoratedBox(
                    decoration: BoxDecoration(
                      color: palette.surface,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: SizedBox.square(
                      dimension: 44,
                      child: Icon(
                        Icons.calendar_today_outlined,
                        color: palette.brand,
                        size: 18,
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          nextDate != null
                              ? 'NEXT ELIGIBLE TO DONATE'
                              : 'DONATION ELIGIBILITY',
                          style: palette.milestoneLabel.copyWith(
                            color: palette.inkSecondary,
                            fontSize: 12,
                            letterSpacing: .5,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          status,
                          style: palette.milestoneName.copyWith(
                            color: palette.brand,
                            fontSize: nextDate == null ? 17 : 28,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            FilledButton(
              onPressed: onDrives,
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFFA8112B),
                foregroundColor: palette.surface,
                minimumSize: const Size(44, 52),
                padding: const EdgeInsets.symmetric(
                  horizontal: 20,
                  vertical: 10,
                ),
                elevation: 5,
                shadowColor: palette.brand.withValues(alpha: .28),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
                textStyle: palette.action,
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Flexible(
                    child: Text(
                      canFindDrive
                          ? 'Find a blood drive'
                          : 'See upcoming drives',
                      textAlign: TextAlign.center,
                    ),
                  ),
                  const SizedBox(width: 5),
                  const Icon(Icons.chevron_right_rounded, size: 20),
                ],
              ),
            ),
            Center(
              child: TextButton(
                onPressed: onHistory,
                style: TextButton.styleFrom(
                  foregroundColor: palette.brand,
                  textStyle: palette.supportingTitle.copyWith(fontSize: 12),
                ),
                child: const Text(
                  'View my donation history',
                  textAlign: TextAlign.center,
                ),
              ),
            ),
            Divider(height: 12, color: palette.line),
            const SizedBox(height: 6),
            Text(
              'Donors can give once every 3 months.',
              textAlign: TextAlign.center,
              style: palette.supporting,
            ),
          ],
        ),
      ),
    );
  }
}
