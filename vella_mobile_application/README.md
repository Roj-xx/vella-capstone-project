# vella_mobileapp

A new Flutter project.

## Getting Started

This project is a starting point for a Flutter application.

A few resources to get you started if this is your first Flutter project:

- [Lab: Write your first Flutter app](https://docs.flutter.dev/get-started/codelab)
- [Cookbook: Useful Flutter samples](https://docs.flutter.dev/cookbook)

For help getting started with Flutter development, view the
[online documentation](https://docs.flutter.dev/), which offers tutorials,
samples, guidance on mobile development, and a full API reference.
# vella-mobile-frontend

## Levels roadmap

Open **Profile → Rewards → Your levels → See all**. The roadmap reads
`RoadmapLevel` entries from `lib/core/models/level_roadmap.dart`.
Each entry has a level number, minimum XP, nullable maximum XP, and
optional reached date. The screen derives the current level, progress,
and remaining XP from the mock XP total and the next threshold.

To extend the roadmap, append entries in ascending order by level and
minimum XP. Keep the XP ranges contiguous. Thresholds for Level 6 and
above are placeholders pending product confirmation. The roadmap
preview uses 385 XP and its own thresholds. The Rewards overview reads
its existing mock data separately.
