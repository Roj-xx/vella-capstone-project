import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';

import '../../core/theme/app_colors.dart';
import 'rewards_preview_data.dart';
import 'rewards_progress_bar.dart';
import 'rewards_tokens.dart';

const pointsHistoryCategoryStyles = {
  PreviewArtwork.donation: (
    icon: Icons.water_drop_rounded,
    light: Color(0xFFFF5179),
    dark: Color(0xFFB90D29),
    ink: Color(0xFFC90F34),
    chart: Color(0xFFFF8FA8),
    tint: Color(0xFFFFE1E7),
  ),
  PreviewArtwork.referral: (
    icon: Icons.person_add_alt_1_rounded,
    light: Color(0xFFFFC751),
    dark: Color(0xFFDC7800),
    ink: Color(0xFFAC5200),
    chart: Color(0xFFFFD574),
    tint: Color(0xFFFFEEC6),
  ),
  PreviewArtwork.quiz: (
    icon: Icons.lightbulb_rounded,
    light: Color(0xFF9682FF),
    dark: Color(0xFF4C36BA),
    ink: Color(0xFF523BCE),
    chart: Color(0xFFB6A8FF),
    tint: Color(0xFFECE8FF),
  ),
};

const _caption = Color(0xFF796B74);
const _pendingFill = Color(0xFFFFEFCB);
const _pendingInk = Color(0xFF855000);

class PointsHistorySection extends StatelessWidget {
  const PointsHistorySection({super.key, required this.entry});

  final PreviewPoints entry;

  @override
  Widget build(BuildContext context) {
    final xp = MaterialLocalizations.of(context).formatDecimal(entry.xp);
    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 540),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(
                RewardsTokens.pageInset,
                22,
                RewardsTokens.pageInset,
                24,
              ),
              children: [
                Align(
                  alignment: AlignmentDirectional.centerStart,
                  child: TextButton.icon(
                    onPressed: () => Navigator.maybePop(context),
                    icon: const Icon(Icons.arrow_back_rounded, size: 18),
                    label: const Text('Points history'),
                    style: TextButton.styleFrom(
                      foregroundColor: RewardsTokens.burgundyDark,
                      padding: EdgeInsets.zero,
                      minimumSize: const Size(0, RewardsTokens.tapSize),
                      textStyle: RewardsTokens.text(
                        14,
                        weight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    PointsHistoryCategoryIcon(art: entry.art),
                    const SizedBox(width: 13),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Semantics(
                            header: true,
                            child: Text(
                              entry.title,
                              style: RewardsTokens.text(
                                24,
                                weight: FontWeight.w700,
                                height: 1.15,
                                letterSpacing: -.5,
                              ),
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            '+$xp XP this month',
                            style: RewardsTokens.text(13, color: _caption),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 22),
                DecoratedBox(
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: const Color(0xFFEBDAD3)),
                  ),
                  child: Column(
                    children: [
                      for (final (index, activity)
                          in entry.activities.indexed) ...[
                        if (index > 0)
                          const Divider(
                            height: 1,
                            color: RewardsTokens.hairline,
                          ),
                        _ActivityRow(activity: activity, art: entry.art),
                      ],
                    ],
                  ),
                ),
                if (entry.art == PreviewArtwork.donation) ...[
                  const SizedBox(height: 16),
                  const _PointsNote(
                    'XP is awarded only after the MBD Team verifies your donation.',
                  ),
                ],
                if (entry.art == PreviewArtwork.referral) ...[
                  const SizedBox(height: 16),
                  const _ReferralActions(),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class PointsHistoryCategoryIcon extends StatelessWidget {
  const PointsHistoryCategoryIcon({super.key, required this.art});

  final PreviewArtwork art;

  @override
  Widget build(BuildContext context) {
    final style = pointsHistoryCategoryStyles[art]!;
    return Container(
      width: 44,
      height: 44,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(15),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [style.light, style.dark],
        ),
      ),
      child: Icon(style.icon, color: Colors.white, size: 21),
    );
  }
}

class _ActivityRow extends StatelessWidget {
  const _ActivityRow({required this.activity, required this.art});

  final PreviewPointActivity activity;
  final PreviewArtwork art;

  @override
  Widget build(BuildContext context) {
    final xp = activity.xp;
    final pending = xp == null;
    final style = pointsHistoryCategoryStyles[art]!;
    return Container(
      constraints: const BoxConstraints(minHeight: 72),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      child: Row(
        children: [
          CircleAvatar(
            radius: 14,
            backgroundColor: pending ? _pendingFill : style.tint,
            foregroundColor: pending ? _pendingInk : style.ink,
            child: Icon(
              pending ? Icons.schedule_rounded : Icons.check_rounded,
              size: 16,
            ),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  activity.title,
                  style: RewardsTokens.text(14, weight: FontWeight.w500),
                ),
                const SizedBox(height: 4),
                Text(
                  activity.detail,
                  style: RewardsTokens.text(12, color: _caption),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          if (xp != null)
            Text(
              '+${MaterialLocalizations.of(context).formatDecimal(xp)} XP',
              style: RewardsTokens.text(
                12,
                color: style.ink,
                weight: FontWeight.w700,
              ),
            )
          else
            DecoratedBox(
              decoration: const ShapeDecoration(
                shape: StadiumBorder(),
                color: _pendingFill,
              ),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
                child: Text(
                  'Pending',
                  style: RewardsTokens.text(
                    11,
                    color: _pendingInk,
                    weight: FontWeight.w600,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _ReferralActions extends StatelessWidget {
  const _ReferralActions();

  static const _code = RewardsPreviewData.referralCode;
  static const _codeInk = Color(0xFF553600);

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Container(
        constraints: const BoxConstraints(minHeight: 82),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(RewardsTokens.ticketRadius),
          gradient: const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFFFFF1C4), Color(0xFFF5C45C)],
          ),
        ),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
        child: Row(
          children: [
            Expanded(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Your referral code',
                    style: RewardsTokens.text(
                      12,
                      color: _codeInk,
                      weight: FontWeight.w500,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    _code,
                    style: RewardsTokens.text(
                      18,
                      color: _codeInk,
                      weight: FontWeight.w700,
                      caps: true,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 12),
            IconButton(
              tooltip: 'Copy referral code',
              onPressed: () => _copyCode(context),
              icon: const Icon(Icons.content_copy_rounded, size: 18),
              style: IconButton.styleFrom(
                foregroundColor: _codeInk,
                backgroundColor: const Color(0xFFFFEDC1),
                minimumSize: const Size.square(RewardsTokens.tapSize),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
            ),
          ],
        ),
      ),
      const SizedBox(height: 12),
      DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(RewardsTokens.buttonRadius),
          gradient: const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFFDC1C47), Color(0xFF920E2D)],
          ),
        ),
        child: Builder(
          builder: (buttonContext) => TextButton.icon(
            onPressed: () => _shareCode(buttonContext),
            icon: const Icon(Icons.share_outlined, size: 18),
            label: const Text('Share code'),
            style: TextButton.styleFrom(
              foregroundColor: Colors.white,
              minimumSize: const Size.fromHeight(50),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(RewardsTokens.buttonRadius),
              ),
              textStyle: RewardsTokens.text(15, weight: FontWeight.w700),
            ),
          ),
        ),
      ),
      const SizedBox(height: 16),
      Text(
        RewardsPreviewData.referralGoal,
        style: RewardsTokens.text(12, color: _caption, weight: FontWeight.w500),
      ),
      const SizedBox(height: 8),
      const RewardsProgressBar(
        progress: RewardsPreviewData.referralProgress,
        height: 8,
        knobSize: 0,
        trackColor: Color(0xFFE8DDD7),
        label: 'Progress to Bronze referral badge',
      ),
      const SizedBox(height: 16),
      const _PointsNote(RewardsPreviewData.referralNote),
    ],
  );

  Future<void> _copyCode(BuildContext context) async {
    await Clipboard.setData(const ClipboardData(text: _code));
    if (!context.mounted) return;
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(const SnackBar(content: Text('Referral code copied')));
  }

  Future<void> _shareCode(BuildContext context) async {
    final button = context.findRenderObject()! as RenderBox;
    try {
      await SharePlus.instance.share(
        ShareParams(
          text: _code,
          sharePositionOrigin: button.localToGlobal(Offset.zero) & button.size,
        ),
      );
    } on PlatformException {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Sharing is unavailable. Copy the code to share it manually.',
          ),
        ),
      );
    }
  }
}

class _PointsNote extends StatelessWidget {
  const _PointsNote(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(horizontal: 3),
    child: Text(
      text,
      style: RewardsTokens.text(12, color: _caption, height: 1.4),
    ),
  );
}
