import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';
import 'learn_blood_bag.dart';
import 'learn_blood_connection_painter.dart';
import 'learn_blood_human_node.dart';
import 'learn_blood_type_selector.dart';
import 'learn_shared.dart';

const Map<String, Set<String>> compatibleRecipientsByDonor = {
  'O-': {'O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'},
  'O+': {'O+', 'A+', 'B+', 'AB+'},
  'A-': {'A-', 'A+', 'AB-', 'AB+'},
  'A+': {'A+', 'AB+'},
  'B-': {'B-', 'B+', 'AB-', 'AB+'},
  'B+': {'B+', 'AB+'},
  'AB-': {'AB-', 'AB+'},
  'AB+': {'AB+'},
};

class LearnBloodCompatibility extends StatefulWidget {
  const LearnBloodCompatibility({super.key});
  @override
  State<LearnBloodCompatibility> createState() =>
      _LearnBloodCompatibilityState();
}

class _LearnBloodCompatibilityState extends State<LearnBloodCompatibility>
    with SingleTickerProviderStateMixin {
  String _selected = 'O+';
  late final AnimationController _motion;
  late final Animation<double> _bagPulse;

  @override
  void initState() {
    super.initState();
    _motion = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    )..forward();
    _bagPulse = TweenSequence<double>([
      TweenSequenceItem(
        tween: Tween<double>(
          begin: 0.0,
          end: 1.0,
        ).chain(CurveTween(curve: Curves.easeOutBack)),
        weight: 42,
      ),
      TweenSequenceItem(
        tween: Tween<double>(
          begin: 1.0,
          end: 0.0,
        ).chain(CurveTween(curve: Curves.easeIn)),
        weight: 58,
      ),
    ]).animate(_motion);
  }

  @override
  void dispose() {
    _motion.dispose();
    super.dispose();
  }

  void _select(String type) {
    if (type == _selected) return;
    setState(() => _selected = type);
    if (MediaQuery.disableAnimationsOf(context)) {
      _motion.value = 1;
    } else {
      _motion.forward(from: 0);
    }
  }

  @override
  Widget build(BuildContext context) {
    final compatible = compatibleRecipientsByDonor[_selected]!;
    return LearnCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const LearnSectionTitle(
            icon: Icons.bloodtype_rounded,
            title: 'Blood Type Compatibility',
            subtitle: 'Tap your blood type to explore red cell matches',
          ),
          const SizedBox(height: 16),
          LearnBloodTypeSelector(selected: _selected, onSelected: _select),
          const SizedBox(height: 12),
          Wrap(
            alignment: WrapAlignment.spaceBetween,
            runSpacing: 5,
            children: [
              const Text(
                'Selected donor',
                style: TextStyle(fontSize: 11, color: AppColors.textSecondary),
              ),
              _LegendDot(color: AppColors.accent_color, label: 'Can donate'),
              const SizedBox(width: 10),
              const _LegendDot(color: AppColors.textSubtle, label: 'Cannot'),
            ],
          ),
          const SizedBox(height: 2),
          SizedBox(
            height: 470,
            width: double.infinity,
            child: LayoutBuilder(
              builder: (context, constraints) => Stack(
                clipBehavior: Clip.hardEdge,
                children: [
                  Positioned.fill(
                    child: RepaintBoundary(
                      child: AnimatedBuilder(
                        animation: _motion,
                        builder: (context, _) => CustomPaint(
                          painter: LearnBloodConnectionPainter(
                            progress: _motion.value,
                            compatible: compatible,
                          ),
                        ),
                      ),
                    ),
                  ),
                  for (var i = 0; i < 4; i++)
                    Positioned(
                      left: 0,
                      top: constraints.maxHeight * (.38 + i * .17) - 37,
                      child: LearnBloodHumanNode(
                        type: const ['O+', 'A+', 'B+', 'AB+'][i],
                        compatible: compatible.contains(
                          const ['O+', 'A+', 'B+', 'AB+'][i],
                        ),
                      ),
                    ),
                  for (var i = 0; i < 4; i++)
                    Positioned(
                      left: constraints.maxWidth - 62,
                      top: constraints.maxHeight * (.38 + i * .17) - 37,
                      child: LearnBloodHumanNode(
                        type: const ['O-', 'A-', 'B-', 'AB-'][i],
                        compatible: compatible.contains(
                          const ['O-', 'A-', 'B-', 'AB-'][i],
                        ),
                      ),
                    ),
                  Positioned(
                    left: constraints.maxWidth * .5 - 47,
                    top: 0,
                    child: LearnBloodBag(type: _selected, animation: _bagPulse),
                  ),
                ],
              ),
            ),
          ),
          const Text(
            'Red blood cell donation compatibility. The eight people represent recipient blood types.',
            style: TextStyle(
              fontSize: 11,
              height: 1.45,
              color: AppColors.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

class _LegendDot extends StatelessWidget {
  const _LegendDot({required this.color, required this.label});
  final Color color;
  final String label;
  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Container(
        width: 7,
        height: 7,
        decoration: BoxDecoration(color: color, shape: BoxShape.circle),
      ),
      const SizedBox(width: 4),
      Text(
        label,
        style: const TextStyle(fontSize: 10, color: AppColors.textSecondary),
      ),
    ],
  );
}
