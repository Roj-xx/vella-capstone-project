import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import 'learn_content.dart';
import 'learn_mesh_painter.dart';
import 'learn_shared.dart';

class LearnDonationTypes extends StatefulWidget {
  const LearnDonationTypes({super.key});

  @override
  State<LearnDonationTypes> createState() => _LearnDonationTypesState();
}

class _LearnDonationTypesState extends State<LearnDonationTypes>
    with SingleTickerProviderStateMixin {
  late final _mesh = AnimationController(
    vsync: this,
    duration: const Duration(seconds: 5),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _mesh.stop();
    } else if (!_mesh.isAnimating) {
      _mesh.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _mesh.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const LearnSectionLabel(title: 'Types of Donation'),
      SizedBox(
        height: 208,
        child: ListView.separated(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
          scrollDirection: Axis.horizontal,
          itemCount: donationTypes.length,
          separatorBuilder: (_, _) => const SizedBox(width: 10),
          itemBuilder: (context, i) => _FlipDonationCard(
            info: donationTypes[i],
            mesh: _mesh,
            variant: i,
          ),
        ),
      ),
    ],
  );
}

class _FlipDonationCard extends StatefulWidget {
  const _FlipDonationCard({
    required this.info,
    required this.mesh,
    required this.variant,
  });

  final DonationTypeInfo info;
  final Animation<double> mesh;
  final int variant;

  @override
  State<_FlipDonationCard> createState() => _FlipDonationCardState();
}

class _FlipDonationCardState extends State<_FlipDonationCard> {
  static const _palettes = [
    [Color(0xFF33000F), Color(0xFFE00043), Color(0xFFA91D62)],
    [Color(0xFF390B0C), Color(0xFFC54B24), Color(0xFFB5093B)],
    [Color(0xFF350522), Color(0xFFC91E71), Color(0xFF8D0D9B)],
    [Color(0xFF340005), Color(0xFFD42529), Color(0xFF9A1945)],
  ];

  bool _flipped = false;

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
    tween: Tween(begin: 0, end: _flipped ? math.pi : 0),
    duration: MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(milliseconds: 500),
    curve: Curves.easeInOutCubic,
    builder: (context, angle, _) {
      final back = angle >= math.pi / 2;
      final palette = _palettes[widget.variant % _palettes.length];
      return Transform(
        alignment: Alignment.center,
        transform: Matrix4.identity()
          ..setEntry(3, 2, .0013)
          ..rotateY(back ? angle - math.pi : angle),
        child: SizedBox(
          width: 220,
          child: Material(
            color: palette.first,
            elevation: 3,
            shadowColor: const Color(0x44870013),
            borderRadius: BorderRadius.circular(18),
            clipBehavior: Clip.antiAlias,
            child: Stack(
              children: [
                Positioned.fill(
                  child: RepaintBoundary(
                    child: CustomPaint(
                      painter: LearnMeshPainter(
                        widget.mesh,
                        palette,
                        widget.variant,
                      ),
                    ),
                  ),
                ),
                Material(
                  color: Colors.transparent,
                  child: Semantics(
                    label: back
                        ? 'Turn back'
                        : 'Read more about ${widget.info.title}',
                    button: true,
                    child: InkWell(
                      onTap: () => setState(() => _flipped = !_flipped),
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            if (!back) ...[
                              DecoratedBox(
                                decoration: BoxDecoration(
                                  color: const Color(0x30FFFFFF),
                                  borderRadius: BorderRadius.circular(11),
                                ),
                                child: Padding(
                                  padding: const EdgeInsets.all(7),
                                  child: Icon(
                                    widget.info.icon,
                                    color: Colors.white,
                                    size: 21,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 8),
                            ],
                            Text(
                              widget.info.title,
                              style: AppTextStyles.headingSmall.copyWith(
                                color: Colors.white,
                              ),
                            ),
                            const SizedBox(height: 5),
                            Expanded(
                              child: SingleChildScrollView(
                                primary: false,
                                child: Text(
                                  back
                                      ? widget.info.detail
                                      : '${widget.info.duration}\nCan help: ${widget.info.helps}',
                                  style: AppTextStyles.body.copyWith(
                                    color: Colors.white,
                                    fontSize: 12,
                                    height: 1.35,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 4),
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    back ? 'Turn back' : 'Tap to learn more',
                                    style: AppTextStyles.headingSmall.copyWith(
                                      color: Colors.white,
                                      fontSize: 11,
                                    ),
                                  ),
                                ),
                                Icon(
                                  back
                                      ? Icons.undo_rounded
                                      : Icons.arrow_forward_rounded,
                                  color: Colors.white,
                                  size: 15,
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    },
  );
}
