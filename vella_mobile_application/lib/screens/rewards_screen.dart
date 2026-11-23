import 'package:flutter/material.dart';

import '../core/models/rewards_models.dart';
import '../core/theme/theme.dart';
import '../core/utils/responsive.dart';
import '../services/rewards_service.dart';
import '../widgets/rewards/rewards_widgets.dart';
import '../widgets/shared/widgets/vella_app_bar.dart';

class RewardsScreen extends StatefulWidget {
  const RewardsScreen({super.key});

  @override
  State<RewardsScreen> createState() => _RewardsScreenState();
}

class _RewardsScreenState extends State<RewardsScreen> {
  final RewardsService _rewardsService = RewardsService();
  RewardsOverview? _overview;
  Object? _loadError;
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadOverview();
  }

  Future<void> _loadOverview() async {
    setState(() {
      _isLoading = true;
      _loadError = null;
    });

    try {
      final overview = await _rewardsService.getMockOverview();
      if (!mounted) return;
      setState(() {
        _overview = overview;
        _isLoading = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _loadError = error;
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: const VellaAppBar(
        title: 'Rewards',
        automaticallyImplyLeading: true,
      ),
      body: _buildBody(context),
    );
  }

  Widget _buildBody(BuildContext context) {
    if (_isLoading) {
      return const Center(
        child: CircularProgressIndicator(color: AppColors.accent_color),
      );
    }

    if (_loadError != null || _overview == null) {
      return Center(
        child: Padding(
          padding: EdgeInsets.all(context.rs(24)),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.error_outline_rounded,
                color: AppColors.error,
                size: 36,
              ),
              const SizedBox(height: 12),
              const Text(
                'Rewards could not be loaded.',
                style: AppTextStyles.headingSmall,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 16),
              TextButton(
                onPressed: _loadOverview,
                child: const Text('Try again'),
              ),
            ],
          ),
        ),
      );
    }

    final overview = _overview!;

    return RefreshIndicator(
      color: AppColors.accent_color,
      onRefresh: _loadOverview,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: EdgeInsets.fromLTRB(
          context.rs(20),
          context.rs(20),
          context.rs(20),
          context.rs(32),
        ),
        children: [
          Text(
            'Keep making an impact',
            style: AppTextStyles.headingMedium.copyWith(
              fontSize: context.rf(22),
            ),
          ),
          SizedBox(height: context.rs(6)),
          const Text(
            'Track your progress and the recognition you earn through your lifesaving journey.',
            style: AppTextStyles.body,
          ),
          SizedBox(height: context.rs(20)),
          RewardsSummaryCard(overview: overview),
          SizedBox(height: context.rs(20)),
          GalloonerCard(overview: overview),
          SizedBox(height: context.rs(24)),
          _SectionTitle(
            title: 'Achievement progress',
            subtitle: 'Build recognition across every activity.',
          ),
          SizedBox(height: context.rs(10)),
          SizedBox(
            height: context.rs(214),
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: overview.achievements.length,
              separatorBuilder: (_, _) => SizedBox(width: context.rs(10)),
              itemBuilder: (context, index) =>
                  AchievementCard(achievement: overview.achievements[index]),
            ),
          ),
          SizedBox(height: context.rs(24)),
          RecognitionPreviewSection(recognitions: overview.recognitions),
          SizedBox(height: context.rs(24)),
          _SectionTitle(
            title: 'Leaderboard preview',
            subtitle: 'Recognition only — rankings do not award XP or badges.',
          ),
          SizedBox(height: context.rs(10)),
          LeaderboardSection(leaderboard: overview.leaderboard),
        ],
      ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle({required this.title, required this.subtitle});

  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: AppTextStyles.headingSmall),
        const SizedBox(height: 3),
        Text(subtitle, style: AppTextStyles.muted.copyWith(fontSize: 12)),
      ],
    );
  }
}
