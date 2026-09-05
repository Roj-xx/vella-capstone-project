import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../../core/utils/responsive.dart';

/// Yung search pill lang ng Donation Screen (icon + text field + clear
/// button). Hiwalay ito sa filter dropdown — tignan ang
/// donation_filter_sheet.dart para doon.
///
/// Kapag `fullWidth: true` at `isExpanded: true`, kinukuha nito ang buong
/// lapad ng parent (ginagamit ito ng DonationScreen bilang isang
/// full-width bar na dumudulas pababa sa ilalim ng tabs+icons row —
/// kagaya ng behavior ng search sa Blood Requests screen — sa halip na
/// isang "growing pill" na kasama sa parehong row ng ibang controls.
class DonationSearchBar extends StatelessWidget {
  final TextEditingController controller;
  final ValueChanged<String> onChanged;
  final bool isExpanded;
  final VoidCallback onExpand;
  final VoidCallback onCollapse;
  final bool fullWidth;
  final String hintText;

  const DonationSearchBar({
    super.key,
    required this.controller,
    required this.onChanged,
    required this.isExpanded,
    required this.onExpand,
    required this.onCollapse,
    this.fullWidth = false,
    this.hintText = 'Search blood drives...',
  });

  @override
  Widget build(BuildContext context) {
    final double expandedWidth = fullWidth
        ? double.infinity
        : context.wp(62).clamp(190, 280).toDouble();

    return AnimatedContainer(
      duration: const Duration(milliseconds: 220),
      curve: Curves.easeOutCubic,
      width: isExpanded ? expandedWidth : context.rs(46),
      height: context.rs(46),
      padding: EdgeInsets.symmetric(horizontal: context.rs(13)),
      decoration: BoxDecoration(
        color: const Color(0xFFF0F0F0),
        borderRadius: BorderRadius.circular(context.rs(24)),
      ),
      child: Row(
        children: [
          InkWell(
            onTap: onExpand,
            child: Icon(
              Icons.search,
              color: AppColors.textMuted,
              size: context.rs(20),
            ),
          ),
          if (isExpanded) ...[
            SizedBox(width: context.rs(8)),
            Expanded(
              child: TextField(
                controller: controller,
                autofocus: true,
                onChanged: onChanged,
                style: AppTextStyles.body.copyWith(fontSize: context.rf(12)),
                decoration: InputDecoration(
                  hintText: hintText,
                  hintStyle: const TextStyle(
                    color: AppColors.textSubtle,
                    fontSize: 12,
                  ),
                  border: InputBorder.none,
                  isDense: true,
                ),
              ),
            ),
            if (controller.text.isNotEmpty)
              InkWell(
                onTap: () {
                  controller.clear();
                  onChanged('');
                },
                child: Icon(
                  Icons.close,
                  size: context.rs(18),
                  color: AppColors.textMuted,
                ),
              ),
          ],
        ],
      ),
    );
  }
}