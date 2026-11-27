import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart' show CustomSemanticsAction;

import '../../core/theme/theme.dart';
import '../profile/verified_donor_card.dart' show CornerRippleCircles;
import 'learn_shared.dart';

class LearnDailyInsight extends StatefulWidget {
  const LearnDailyInsight({super.key, this.compact = false});

  final bool compact;

  @override
  State<LearnDailyInsight> createState() => _LearnDailyInsightState();
}

class _LearnDailyInsightState extends State<LearnDailyInsight> {
  late int _day;
  int _manualOffset = 0;
  Timer? _midnight;
  late final AppLifecycleListener _lifecycle;

  static const _insights = <(String, String)>[
    (
      'One donation, different needs',
      'Whole blood can be separated into components such as red cells, platelets, and plasma for patients with different needs.',
    ),
    (
      'Safety starts with screening',
      'A private health conversation helps staff decide whether donation is safe for you and the blood supply that day.',
    ),
    (
      'Blood needs regular donors',
      'Blood products have limited storage periods, so blood services rely on a steady supply of voluntary donations.',
    ),
    (
      'Every visit has a recovery step',
      'Donation staff provide a rest period and aftercare guidance before you leave.',
    ),
  ];

  int _localDay(DateTime date) =>
      DateTime.utc(date.year, date.month, date.day).millisecondsSinceEpoch ~/
      Duration.millisecondsPerDay;

  @override
  void initState() {
    super.initState();
    _day = _localDay(DateTime.now());
    _lifecycle = AppLifecycleListener(onResume: _refreshDay);
    _refreshDay();
  }

  void _refreshDay() {
    _midnight?.cancel();
    final now = DateTime.now();
    final day = _localDay(now);
    if (day != _day) {
      setState(() {
        _day = day;
        _manualOffset = 0;
      });
    }
    final tomorrow = DateTime(now.year, now.month, now.day + 1);
    _midnight = Timer(tomorrow.difference(now), _refreshDay);
  }

  @override
  void dispose() {
    _midnight?.cancel();
    _lifecycle.dispose();
    super.dispose();
  }

  static const _radius = 16.0;
  static const _gradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [
      Color(0xFFC4001F),
      Color(0xFFB3001B),
      Color(0xFF7A0013),
      Color(0xFF4A000C),
    ],
    stops: [0, .28, .68, 1],
  );

  void _advanceFact() => setState(() {
    _manualOffset = (_manualOffset + 1) % _insights.length;
  });

  @override
  Widget build(BuildContext context) {
    final index = (_day + _manualOffset) % _insights.length;
    final (title, body) = _insights[index];
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    return Padding(
      padding: EdgeInsets.symmetric(
        horizontal: widget.compact ? 0 : 20,
        vertical: widget.compact ? 4 : 8,
      ),
      child: Stack(
        children: [
          Positioned(
            top: 7,
            left: 7,
            right: 7,
            bottom: 0,
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: _gradient,
                borderRadius: BorderRadius.circular(_radius),
                border: Border.all(color: const Color(0x66FFC0CB)),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Dismissible(
              key: ValueKey((_day, _manualOffset)),
              direction: DismissDirection.horizontal,
              dismissThresholds: const {DismissDirection.horizontal: .24},
              resizeDuration: null,
              movementDuration: reduceMotion
                  ? Duration.zero
                  : const Duration(milliseconds: 280),
              onDismissed: (_) => _advanceFact(),
              child: Semantics(
                liveRegion: true,
                customSemanticsActions: {
                  const CustomSemanticsAction(label: 'Show next fact'):
                      _advanceFact,
                },
                child: Container(
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(_radius),
                    gradient: _gradient,
                    boxShadow: const [
                      BoxShadow(
                        color: Color(0x38870013),
                        blurRadius: 9,
                        offset: Offset(0, 3),
                      ),
                    ],
                  ),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(_radius),
                    child: Stack(
                      children: [
                        if (!reduceMotion)
                          const Positioned(
                            right: -40,
                            bottom: -50,
                            child: CornerRippleCircles(
                              size: 112,
                              maxOpacity: .12,
                            ),
                          ),
                        Padding(
                          padding: EdgeInsets.all(widget.compact ? 12 : 14),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  const Icon(
                                    Icons.auto_awesome_rounded,
                                    color: Colors.white,
                                    size: 18,
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      'Did You Know?',
                                      style: AppTextStyles.headingSmall
                                          .copyWith(color: Colors.white),
                                    ),
                                  ),
                                  const Icon(
                                    Icons.swipe_rounded,
                                    color: Colors.white,
                                    size: 17,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    'Swipe',
                                    style: AppTextStyles.muted.copyWith(
                                      fontSize: 11,
                                      color: Colors.white,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              const Divider(
                                height: 1,
                                color: Color(0x44FFFFFF),
                              ),
                              const SizedBox(height: 8),
                              LearnTextFade(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      title,
                                      style: AppTextStyles.headingSmall
                                          .copyWith(
                                            fontSize: 14,
                                            color: Colors.white,
                                          ),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      body,
                                      style: AppTextStyles.muted.copyWith(
                                        fontSize: 12,
                                        height: 1.45,
                                        color: const Color(0xFFFBE9ED),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
