import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';
import 'learn_content.dart';
import 'learn_shared.dart';

class LearnDonationTypes extends StatelessWidget {
  const LearnDonationTypes({super.key});
  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const LearnSectionLabel(title: 'Types of Donation'),
      SizedBox(
        height: 197,
        child: ListView.separated(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          scrollDirection: Axis.horizontal,
          itemCount: donationTypes.length,
          separatorBuilder: (_, _) => const SizedBox(width: 10),
          itemBuilder: (context, i) =>
              _FlipDonationCard(info: donationTypes[i]),
        ),
      ),
    ],
  );
}

class _FlipDonationCard extends StatefulWidget {
  const _FlipDonationCard({required this.info});
  final DonationTypeInfo info;
  @override
  State<_FlipDonationCard> createState() => _FlipDonationCardState();
}

class _FlipDonationCardState extends State<_FlipDonationCard> {
  bool _flipped = false;
  @override
  Widget build(BuildContext context) => GestureDetector(
    onTap: () => setState(() => _flipped = !_flipped),
    child: TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: _flipped ? math.pi : 0),
      duration: const Duration(milliseconds: 400),
      curve: Curves.easeInOutBack,
      builder: (context, v, _) => Transform(
        alignment: Alignment.center,
        transform: Matrix4.identity()
          ..setEntry(3, 2, .001)
          ..rotateY(v),
        child: Container(
          width: 220,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: _flipped ? AppColors.accent_color : Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: AppColors.alertBorder),
            boxShadow: const [
              BoxShadow(
                color: Color(0x10000000),
                blurRadius: 10,
                offset: Offset(0, 3),
              ),
            ],
          ),
          child: Transform(
            alignment: Alignment.center,
            transform: Matrix4.identity()
              ..rotateY(v > math.pi / 2 ? math.pi : 0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: _flipped
                  ? [
                      Text(
                        widget.info.title,
                        style: AppTextStyles.headingSmall.copyWith(
                          color: Colors.white,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        widget.info.detail,
                        style: AppTextStyles.body.copyWith(
                          fontSize: 11,
                          height: 1.4,
                          color: Colors.white,
                        ),
                      ),
                      const Spacer(),
                      const Text(
                        'Tap to turn back',
                        style: TextStyle(color: Colors.white70, fontSize: 9),
                      ),
                    ]
                  : [
                      Icon(
                        widget.info.icon,
                        size: 26,
                        color: AppColors.accent_color,
                      ),
                      const SizedBox(height: 8),
                      Text(
                        widget.info.title,
                        style: AppTextStyles.headingSmall.copyWith(
                          fontSize: 15,
                        ),
                      ),
                      const SizedBox(height: 5),
                      Text(
                        widget.info.duration,
                        style: AppTextStyles.headingSmall.copyWith(
                          fontSize: 11,
                          color: AppColors.accent_color,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'Can help: ${widget.info.helps}',
                        maxLines: 2,
                        style: AppTextStyles.muted.copyWith(fontSize: 11),
                      ),
                      const Spacer(),
                      const Text(
                        'Tap to learn more  ↗',
                        style: TextStyle(
                          fontSize: 10,
                          color: AppColors.textSubtle,
                        ),
                      ),
                    ],
            ),
          ),
        ),
      ),
    ),
  );
}
