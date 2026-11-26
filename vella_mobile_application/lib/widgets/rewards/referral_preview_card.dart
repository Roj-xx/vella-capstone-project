import 'package:flutter/material.dart';

import 'rewards_preview_data.dart';
import 'rewards_progress_bar.dart';
import 'rewards_section_header.dart';
import 'rewards_tokens.dart';

class ReferralPreviewCard extends StatelessWidget {
  const ReferralPreviewCard({
    super.key,
    this.onSeeAll,
    this.onCopy,
    this.onShare,
  });

  final VoidCallback? onSeeAll;
  final VoidCallback? onCopy;
  final VoidCallback? onShare;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      RewardsSectionHeader(
        title: 'Referrals',
        subtitle: 'Sample referral activity',
        actionKey: const Key('referrals-see-all'),
        // ignore: todo
        // TODO(rewards): wire up the referrals detail.
        onSeeAll: onSeeAll,
      ),
      const SizedBox(height: 8),
      Container(
        padding: const EdgeInsets.all(RewardsTokens.cardPadding),
        decoration: RewardsTokens.card(),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // ignore: todo
            // TODO(rewards): wire up copying the referral code.
            _ReferralTicket(onTap: onCopy),
            const SizedBox(height: 16),
            DecoratedBox(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(RewardsTokens.buttonRadius),
                color: onShare == null ? RewardsTokens.muted : null,
                gradient: onShare == null
                    ? null
                    : const LinearGradient(
                        colors: [
                          RewardsTokens.crimson,
                          RewardsTokens.burgundyDark,
                        ],
                      ),
                border: Border.all(
                  color: RewardsTokens.white.withValues(alpha: .2),
                ),
                boxShadow: onShare == null ? null : RewardsTokens.buttonShadow,
              ),
              child: Material(
                type: MaterialType.transparency,
                child: InkWell(
                  key: const Key('referrals-share'),
                  // ignore: todo
                  // TODO(rewards): wire up sharing the referral code.
                  onTap: onShare,
                  borderRadius: BorderRadius.circular(
                    RewardsTokens.buttonRadius,
                  ),
                  child: Semantics(
                    button: true,
                    enabled: onShare != null,
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(minHeight: 52),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 10,
                        ),
                        child: Wrap(
                          alignment: WrapAlignment.center,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          spacing: 8,
                          children: [
                            const Icon(
                              Icons.share_outlined,
                              size: 20,
                              color: RewardsTokens.white,
                            ),
                            Text(
                              'Share code',
                              style: RewardsTokens.text(
                                15,
                                color: RewardsTokens.white,
                                weight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Container(
                  width: 3,
                  height: 16,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(2),
                    gradient: RewardsTokens.goldGradient,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    RewardsPreviewData.referralSummary,
                    style: RewardsTokens.text(15, weight: FontWeight.w500),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              RewardsPreviewData.referralGoal,
              style: RewardsTokens.text(12, color: RewardsTokens.muted),
            ),
            const SizedBox(height: 4),
            const RewardsProgressBar(
              progress: RewardsPreviewData.referralProgress,
              height: 8,
              knobSize: 10,
              label: 'Progress to Bronze referral badge',
            ),
            const SizedBox(height: 14),
            const Divider(height: 1, color: RewardsTokens.hairline),
            const SizedBox(height: 14),
            Text(
              RewardsPreviewData.referralNote,
              style: RewardsTokens.text(
                12,
                color: RewardsTokens.muted,
                height: 1.4,
              ),
            ),
          ],
        ),
      ),
    ],
  );
}

class _ReferralTicket extends StatelessWidget {
  const _ReferralTicket({this.onTap});

  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => Stack(
    clipBehavior: Clip.none,
    alignment: Alignment.center,
    children: [
      Container(
        constraints: const BoxConstraints(minHeight: 72),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        decoration: BoxDecoration(
          color: RewardsTokens.white,
          borderRadius: BorderRadius.circular(RewardsTokens.ticketRadius),
          border: Border.all(color: RewardsTokens.hairline),
        ),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    onTap == null ? 'Sample code' : 'Your code',
                    style: RewardsTokens.text(12, color: RewardsTokens.muted),
                  ),
                  const SizedBox(height: 4),
                  SizedBox(
                    width: double.infinity,
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: AlignmentDirectional.centerStart,
                      child: Text(
                        RewardsPreviewData.referralCode,
                        style: RewardsTokens.text(
                          18,
                          weight: FontWeight.w700,
                          caps: true,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            const CustomPaint(size: Size(1, 46), painter: _TicketPerforation()),
            const SizedBox(width: 12),
            Material(
              type: MaterialType.transparency,
              child: InkWell(
                key: const Key('referrals-copy'),
                onTap: onTap,
                borderRadius: BorderRadius.circular(RewardsTokens.tileRadius),
                child: Semantics(
                  button: true,
                  enabled: onTap != null,
                  label: 'Copy referral code',
                  child: Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(
                      color: onTap == null ? RewardsTokens.lockedFill : null,
                      gradient: onTap == null
                          ? null
                          : RewardsTokens.goldGradient,
                      borderRadius: BorderRadius.circular(
                        RewardsTokens.tileRadius,
                      ),
                    ),
                    child: Icon(
                      Icons.content_copy_rounded,
                      size: 20,
                      color: onTap == null
                          ? RewardsTokens.muted
                          : RewardsTokens.burgundyDark,
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
      const Positioned(left: -7, child: _TicketNotch()),
      const Positioned(right: -7, child: _TicketNotch()),
    ],
  );
}

class _TicketNotch extends StatelessWidget {
  const _TicketNotch();

  @override
  Widget build(BuildContext context) => IgnorePointer(
    child: Container(
      width: 14,
      height: 14,
      decoration: BoxDecoration(
        color: RewardsTokens.cardBottom,
        shape: BoxShape.circle,
        border: Border.all(color: RewardsTokens.hairline),
      ),
    ),
  );
}

class _TicketPerforation extends CustomPainter {
  const _TicketPerforation();

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = RewardsTokens.hairline;
    for (var i = 0.0; i + 3 <= size.height; i += 5) {
      canvas.drawLine(Offset(.5, i), Offset(.5, i + 3), paint);
    }
  }

  @override
  bool shouldRepaint(_TicketPerforation oldDelegate) => false;
}
