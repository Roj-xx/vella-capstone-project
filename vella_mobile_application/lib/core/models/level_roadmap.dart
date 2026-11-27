class RoadmapLevel {
  const RoadmapLevel({
    required this.level,
    required this.minXp,
    required this.maxXp,
    this.reachedDate,
  });

  final int level;
  final int minXp;
  final int? maxXp;
  final String? reachedDate;
}

const levelsPreviewXp = 385;

// Approved levels (Rewards Hub workflow §4): 0 / 100 / 250 / 500 / 1000+ XP.
const levelRoadmap = [
  RoadmapLevel(level: 1, minXp: 0, maxXp: 99),
  RoadmapLevel(level: 2, minXp: 100, maxXp: 249),
  RoadmapLevel(level: 3, minXp: 250, maxXp: 499),
  RoadmapLevel(level: 4, minXp: 500, maxXp: 999),
  RoadmapLevel(level: 5, minXp: 1000, maxXp: null),
];

class RoadmapProgress {
  RoadmapProgress(this.levels, {required int totalXp})
    : assert(levels.isNotEmpty),
      totalXp = totalXp < 0 ? 0 : totalXp,
      currentIndex = levels
          .lastIndexWhere((level) => level.minXp <= totalXp)
          .clamp(0, levels.length - 1);

  final List<RoadmapLevel> levels;
  final int totalXp;
  final int currentIndex;

  RoadmapLevel get current => levels[currentIndex];

  RoadmapLevel? get next =>
      currentIndex + 1 < levels.length ? levels[currentIndex + 1] : null;

  int? get xpToNextLevel {
    final threshold = next?.minXp;
    return threshold == null ? null : threshold - totalXp;
  }

  double get progress {
    final nextLevel = next;
    if (nextLevel == null) return 0;
    return ((totalXp - current.minXp) / (nextLevel.minXp - current.minXp))
        .clamp(0.0, 1.0);
  }
}
