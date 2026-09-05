import 'dart:ui';

import 'package:flutter/material.dart';

import 'donation_drive_card.dart' show DriveState;

/// Yung "liquid glass" na pill indicator na nakapatong sa itaas ng larawan
/// ng bawat donation drive card — may kulay na dot + label na nagbabago
/// depende sa `DriveState`.
///
/// Hiwalay ito sa `donation_drive_card.dart` (kahit doon lang ginagamit
/// ngayon) dahil ang dot color/label mapping ay maaaring baguhin nang
/// hiwalay kung sakaling admin-configurable na ang mga status label sa
/// hinaharap, nang hindi na kailangang galawin ang buong card widget.
class DonationStatusBadge extends StatelessWidget {
  final DriveState state;

  const DonationStatusBadge({super.key, required this.state});

  _BadgeStyle get _style {
    switch (state) {
      case DriveState.open:
        return const _BadgeStyle(
          dotColor: Color(0xFF00D9FF),
          label: 'Upcoming',
        );
      case DriveState.joined:
        return const _BadgeStyle(
          dotColor: Color(0xFF11FF00),
          label: 'On-going',
        );
      case DriveState.completed:
        return const _BadgeStyle(
          dotColor: Color(0xFF71FFA7),
          label: 'Completed',
        );
      case DriveState.cancelled:
        return const _BadgeStyle(
          dotColor: Color(0xFFFFE23C),
          label: 'Cancelled',
        );
      case DriveState.postponed:
        return const _BadgeStyle(
          dotColor: Color(0xFFFF6A00),
          label: 'Rescheduled',
        );
      case DriveState.full:
        return const _BadgeStyle(
          dotColor: Color(0xFFFF7A00),
          label: 'Full Slots',
        );
      case DriveState.missed:
        // Hindi na dapat marating dito — awtomatikong tinatanggal na ang
        // mga "missed" na drive sa donation_drive_card.dart bago pa man
        // i-render ang badge na ito (tingnan ang build() sa ibaba, na
        // agad nag-hi-hide kapag DriveState.missed).
        throw StateError(
          'DonationStatusBadge should never render DriveState.missed — '
          'filter it out before rendering.',
        );
    }
  }

  @override
  Widget build(BuildContext context) {
    if (state == DriveState.missed) {
      // Ligtas na fallback — kung sakaling narating pa rin ito (hal.
      // nagbago ang filtering logic sa ibang lugar), wala na lang ipapakita
      // sa halip na magpakita ng maling/lumang "Missed" na badge.
      return const SizedBox.shrink();
    }

    final style = _style;
    return ClipRRect(
      borderRadius: BorderRadius.circular(100),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 6, sigmaY: 6),
        child: Container(
          // Pinaliit mula 14/8 -> 10/5 na padding para mas compact/maliit
          // ang buong pill (dati ay medyo malaki/mataba tingnan).
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.14),
            borderRadius: BorderRadius.circular(100),
            border: Border.all(
              color: Colors.white.withValues(alpha: 0.45),
              width: 1,
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.08),
                blurRadius: 8,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                // Pinaliit ang dot mula 8 -> 6
                width: 6,
                height: 6,
                decoration: BoxDecoration(
                  color: style.dotColor,
                  shape: BoxShape.circle,
                ),
              ),
              const SizedBox(width: 6),
              Text(
                style.label,
                style: const TextStyle(
                  fontFamily: 'GoogleSans',
                  // Pinaliit ang font mula 13 -> 11
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: Colors.white,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _BadgeStyle {
  final Color dotColor;
  final String label;

  const _BadgeStyle({required this.dotColor, required this.label});
}