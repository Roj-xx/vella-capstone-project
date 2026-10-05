import 'package:flutter/material.dart';

import 'donor_status.dart';

/// Ang "Donation History" section sa profile — may 2 anyo:
/// - Empty state (may icon + message + link) para sa rejected,
///   incompleteProfile, pendingVerification, at verifiedFirstTime.
/// - Stats mode (verified donations, last donation date, next eligible)
///   para sa verifiedEligible at verifiedIneligible.
///
/// 🩸 REVISED VERSION — mas "elegant" na tingin:
///   - Soft gradient background sa halip na plain white, para may konting
///     depth (hindi flat).
///   - Mas magandang spacing/typography hierarchy.
///   - Icon chip na may subtle shadow (parang "floating").
///   - Stats mode: bawat stat column ay may sariling maliit na card/chip
///     sa halip na plain divider lines — mas madaling basahin, mas
///     modern ang dating.
///   - Naka-responsive: lahat ng sizes naka-scale base sa available width,
///     kaya maayos siya sa lahat ng Android screen sizes.
///
/// 📏 SIZING PASS — pinaliit ang lahat ng font sizes at elements (icon
/// circles, padding, chip heights, atbp.) dahil sobrang laki nito kapag
/// tumatakbo sa aktwal na Android devices. Mga ginawa:
///   - Ang reference width ay binaba mula 340 → 375 (karaniwang laki ng
///     mobile viewport), at ang scale factor ay naka-clamp na sa
///     `(0.78, 1.0)` sa halip na `(0.82, 1.15)` — kaya hindi na
///     "nag-oover-scale" pataas ang mga element sa mas malalapad na
///     phone screens; ang pinakamalaki nito ay ang designed/base size
///     na lang mismo.
///   - Bawat base font size, icon size, padding, at spacing ay pinaliit
///     nang manu-mano (hal. heading 16.5 → 14, value 19 → 16, icon
///     circle 68 → 52), habang pinapanatili pa rin ang parehong
///     hierarchy/proportion sa pagitan ng mga elemento.
///
/// Parehong pangalan pa rin ng class (`DonationHistoryCard`) at parehong
/// constructor params — kaya drop-in replacement lang ito, walang
/// kailangang baguhin sa mga tumatawag dito.
class DonationHistoryCard extends StatelessWidget {
  final DonorStatus status;
  final VoidCallback onLinkTap;

  // Dynamic data — ginagamit lang sa stats mode
  final int totalVerifiedDonations;
  final String lastDonationDate;
  final int daysRemaining;

  /// Pre-formatted na "next eligible donation date" (format na `Mon DD, YYYY`)
  /// para sa Recent Summary.
  ///
  /// Itinatago ito bilang hiwalay na param KASI `lastDonationDate` ay
  /// display-formatted na string (hal. `Feb. 15, 2026`), kaya hindi ito
  /// mababasa ng [parseDonationDate] at hindi kayang kalkulahin ang
  /// +3 buwan dito. Kaya ang tawag dito ang nagko-compute ng tunay na petsa
  /// mula sa raw `lastDonationDate` ng user session, gaya ng ginagawa ng
  /// donation history screen.
  final String? nextEligibleDateText;

  final VoidCallback? onViewCompleteHistory;

  const DonationHistoryCard({
    super.key,
    required this.status,
    required this.onLinkTap,
    this.totalVerifiedDonations = 0,
    this.lastDonationDate = '—',
    this.daysRemaining = 0,
    this.nextEligibleDateText,
    this.onViewCompleteHistory,
  });

  bool get _showsStats =>
      status == DonorStatus.verifiedEligible ||
      status == DonorStatus.verifiedIneligible;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final double width = constraints.maxWidth.isFinite
            ? constraints.maxWidth
            : MediaQuery.of(context).size.width;
        // Reference width 375 (karaniwang mobile viewport) — clamp na
        // (0.78, 1.0) para hindi na lalagpas pa sa "designed" na size
        // kahit sa mas malapad na phone screens; sa maliliit na screen
        // lang ito bababa (mas maliit pa) para umangkop.
        final double scale = (width / 375.0).clamp(0.78, 1.0);

        return _showsStats
            ? _buildStatsCard(context, scale)
            : _buildEmptyCard(context, scale);
      },
    );
  }

  // ───────────────────────────────────────────────────────────────────
  // EMPTY STATE
  // ───────────────────────────────────────────────────────────────────

  Widget _buildEmptyCard(BuildContext context, double scale) {
    double s(double v) => v * scale;
    final content = donorStatusContentMap[status]!;

    return Container(
      width: double.infinity,
      padding: EdgeInsets.symmetric(vertical: s(24), horizontal: s(18)),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Colors.white, const Color(0xFFFFFBFB)],
        ),
        borderRadius: BorderRadius.circular(s(18)),
        border: Border.all(color: const Color(0xFFF5E9E9), width: 1),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: [
          Container(
            width: s(52),
            height: s(52),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [Color(0xFFFFF1F1), Color(0xFFFFE3E3)],
              ),
              shape: BoxShape.circle,
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFFB42318).withValues(alpha: 0.12),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Icon(
              Icons.water_drop_outlined,
              color: const Color(0xFFB42318),
              size: s(22),
            ),
          ),
          SizedBox(height: s(14)),
          Text(
            'No Donation History Yet',
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: s(14),
              fontWeight: FontWeight.w800,
              color: const Color(0xFF101828),
            ),
          ),
          SizedBox(height: s(6)),
          Text(
            content.historyEmptyMessage,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: s(11.5),
              height: 1.5,
              color: const Color(0xFF667085),
            ),
          ),
          // Ang link/button na ito ay ipinapakita lang kapag may laman
          // ang `historyLinkLabel` ng kasalukuyang status. Para sa
          // `pendingVerification`, blangko na ito (tingnan
          // donor_status.dart) — kaya walang "View Application" link na
          // lalabas dito, dahil ang aksyon na iyon ay nasa Status Banner
          // na sa itaas.
          if (content.historyLinkLabel.isNotEmpty) ...[
            SizedBox(height: s(14)),
            Material(
              color: Colors.transparent,
              child: InkWell(
                onTap: onLinkTap,
                borderRadius: BorderRadius.circular(100),
                child: Container(
                  padding: EdgeInsets.symmetric(
                      horizontal: s(14), vertical: s(8)),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF1F1),
                    borderRadius: BorderRadius.circular(100),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        content.historyLinkLabel,
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: s(12),
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFFB42318),
                        ),
                      ),
                      SizedBox(width: s(4)),
                      Icon(Icons.arrow_forward_rounded,
                          size: s(12), color: const Color(0xFFB42318)),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  // ───────────────────────────────────────────────────────────────────
  // STATS MODE
  // ───────────────────────────────────────────────────────────────────

  Widget _buildStatsCard(BuildContext context, double scale) {
    double s(double v) => v * scale;
    final eligibleNow = isCurrentlyEligible(status);

    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(s(16)),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Colors.white, Color(0xFFFFFCFC)],
        ),
        borderRadius: BorderRadius.circular(s(18)),
        border: Border.all(color: const Color(0xFFF5E9E9), width: 1),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 14,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: _statChip(
                  icon: Icons.water_drop_outlined,
                  label: 'TOTAL VERIFIED\nDONATIONS',
                  value: '$totalVerifiedDonations',
                  scale: scale,
                ),
              ),
              SizedBox(width: s(8)),
              Expanded(
                child: _statChip(
                  icon: Icons.calendar_today_outlined,
                  label: 'LAST DONATION\nDATE',
                  value: lastDonationDate,
                  isDate: true,
                  scale: scale,
                ),
              ),
              SizedBox(width: s(8)),
              Expanded(
                child: _statChip(
                  icon: Icons.history_rounded,
                  label: 'NEXT\nELIGIBLE',
                  value: '',
                  scale: scale,
                  trailing: Container(
                    padding: EdgeInsets.symmetric(
                        horizontal: s(8), vertical: s(3)),
                    decoration: BoxDecoration(
                      color: eligibleNow
                          ? const Color(0xFFD1FADF)
                          : const Color(0xFFFFF3D6),
                      borderRadius: BorderRadius.circular(100),
                    ),
                    child: Text(
                      eligibleNow
                          ? 'Eligible Now'
                          : '$daysRemaining days Remaining',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: s(9),
                        fontWeight: FontWeight.w700,
                        color: eligibleNow
                            ? const Color(0xFF027A48)
                            : const Color(0xFFB54708),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: s(14)),
          Container(
            width: double.infinity,
            padding: EdgeInsets.all(s(12)),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [Color(0xFFFFF7F7), Color(0xFFFFF1F1)],
              ),
              borderRadius: BorderRadius.circular(s(14)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Recent Summary',
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: s(11),
                          fontWeight: FontWeight.w700,
                          color: const Color(0xFF101828),
                        ),
                      ),
                      SizedBox(height: s(3)),
                      Text(
                        eligibleNow
                            ? "You're ready for your next blood donation."
                            : nextEligibleDateText != null
                                ? 'Your next eligible donation date is $nextEligibleDateText.'
                                : 'Your next eligible donation date is still being computed. Please try again shortly.',
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: s(10.5),
                          height: 1.4,
                          color: const Color(0xFF667085),
                        ),
                      ),
                    ],
                  ),
                ),
                SizedBox(width: s(6)),
                Material(
                  color: Colors.transparent,
                  child: InkWell(
                    onTap: onViewCompleteHistory ?? () {},
                    borderRadius: BorderRadius.circular(100),
                    child: Padding(
                      padding: EdgeInsets.symmetric(
                          horizontal: s(4), vertical: s(4)),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'View Complete History',
                            style: TextStyle(
                              fontFamily: 'GoogleSans',
                              fontSize: s(10.5),
                              fontWeight: FontWeight.w700,
                              color: const Color(0xFFB42318),
                            ),
                          ),
                          SizedBox(width: s(2)),
                          Icon(Icons.arrow_forward_rounded,
                              size: s(11), color: const Color(0xFFB42318)),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _statChip({
    required IconData icon,
    required String label,
    required String value,
    required double scale,
    Widget? trailing,
    bool isDate = false,
  }) {
    double s(double v) => v * scale;
    return Container(
      padding: EdgeInsets.symmetric(vertical: s(10), horizontal: s(5)),
      decoration: BoxDecoration(
        color: const Color(0xFFFCFCFD),
        borderRadius: BorderRadius.circular(s(12)),
        border: Border.all(color: const Color(0xFFF0F0F2)),
      ),
      child: Column(
        children: [
          Container(
            width: s(30),
            height: s(30),
            decoration: const BoxDecoration(
              color: Color(0xFFFFF1F1),
              shape: BoxShape.circle,
            ),
            child: Icon(icon, size: s(14), color: const Color(0xFFB42318)),
          ),
          SizedBox(height: s(6)),
          Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: s(8),
              fontWeight: FontWeight.w600,
              color: const Color(0xFF98A2B3),
              letterSpacing: 0.2,
            ),
          ),
          SizedBox(height: s(5)),
          trailing ??
              Text(
                value,
                textAlign: TextAlign.center,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: isDate ? s(11) : s(16),
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF101828),
                ),
              ),
        ],
      ),
    );
  }
}