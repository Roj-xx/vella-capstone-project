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

const levelRoadmap = [
  RoadmapLevel(level: 1, minXp: 0, maxXp: 99, reachedDate: 'Jan 8'),
  RoadmapLevel(level: 2, minXp: 100, maxXp: 249, reachedDate: 'Feb 14'),
  RoadmapLevel(level: 3, minXp: 250, maxXp: 499),
  RoadmapLevel(level: 4, minXp: 500, maxXp: 999),
  // ignore: todo
  // TODO: confirm with product. Level 5's upper bound applies to this preview only.
  RoadmapLevel(level: 5, minXp: 1000, maxXp: 1499),
  RoadmapLevel(level: 6, minXp: 1500, maxXp: 2099),
  RoadmapLevel(level: 7, minXp: 2100, maxXp: 2799),
  RoadmapLevel(level: 8, minXp: 2800, maxXp: 3599),
  RoadmapLevel(level: 9, minXp: 3600, maxXp: 4499),
  RoadmapLevel(level: 10, minXp: 4500, maxXp: 5499),
  RoadmapLevel(level: 11, minXp: 5500, maxXp: 6699),
  RoadmapLevel(level: 12, minXp: 6700, maxXp: 7999),
  RoadmapLevel(level: 13, minXp: 8000, maxXp: 9399),
  RoadmapLevel(level: 14, minXp: 9400, maxXp: 10999),
  RoadmapLevel(level: 15, minXp: 11000, maxXp: 12699),
  RoadmapLevel(level: 16, minXp: 12700, maxXp: 14499),
  RoadmapLevel(level: 17, minXp: 14500, maxXp: 16499),
  RoadmapLevel(level: 18, minXp: 16500, maxXp: 18699),
  RoadmapLevel(level: 19, minXp: 18700, maxXp: 21099),
  RoadmapLevel(level: 20, minXp: 21100, maxXp: 23699),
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
