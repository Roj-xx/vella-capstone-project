import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';
import 'learn_content.dart';
import 'learn_quiz_hub.dart';
import 'learn_shared.dart';

class LearnFeaturedTopics extends StatefulWidget {
  const LearnFeaturedTopics({
    super.key,
    this.onQuizComplete,
    this.onTopicTap,
    this.itemLimit,
    this.compact = false,
  });
  final LearnQuizComplete? onQuizComplete;
  final VoidCallback? onTopicTap;
  final int? itemLimit;
  final bool compact;
  @override
  State<LearnFeaturedTopics> createState() => _LearnFeaturedTopicsState();
}

class _LearnFeaturedTopicsState extends State<LearnFeaturedTopics> {
  final Set<String> _saved = {};
  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      widget.compact
          ? Padding(
              padding: const EdgeInsets.only(top: 12, bottom: 8),
              child: Text(
                'Featured Topics',
                style: AppTextStyles.headingSmall.copyWith(fontSize: 16),
              ),
            )
          : LearnSectionLabel(
              title: 'Featured Topics',
              action: TextButton(
                onPressed: () => LearnQuizHub.open(
                  context,
                  onComplete: widget.onQuizComplete,
                ),
                child: Text(
                  'Quick quiz  ›',
                  style: AppTextStyles.headingSmall.copyWith(
                    fontSize: 12,
                    color: AppColors.accent_color,
                  ),
                ),
              ),
            ),
      SizedBox(
        height: widget.compact ? 168 : 152,
        child: ListView.separated(
          padding: widget.compact
              ? EdgeInsets.zero
              : const EdgeInsets.symmetric(horizontal: 16),
          scrollDirection: Axis.horizontal,
          itemCount: widget.compact
              ? (widget.itemLimit ?? 3).clamp(0, learnTopics.length).toInt()
              : learnTopics.length,
          separatorBuilder: (_, _) => const SizedBox(width: 12),
          itemBuilder: (context, index) {
            final topic = learnTopics[index];
            final saved = _saved.contains(topic.title);
            return TweenAnimationBuilder<double>(
              key: ValueKey(topic.title),
              tween: Tween(begin: 0, end: 1),
              duration: Duration(milliseconds: 300 + index * 60),
              curve: Curves.easeOutCubic,
              builder: (context, v, child) => Opacity(
                opacity: v,
                child: Transform.translate(
                  offset: Offset(0, 12 * (1 - v)),
                  child: child,
                ),
              ),
              child: _TopicCard(
                topic: topic,
                saved: saved,
                onBookmark: () => setState(
                  () => saved
                      ? _saved.remove(topic.title)
                      : _saved.add(topic.title),
                ),
                onTap: () {
                  if (widget.onTopicTap != null) {
                    widget.onTopicTap!.call();
                  } else if (topic.quiz) {
                    LearnQuizHub.open(
                      context,
                      onComplete: widget.onQuizComplete,
                    );
                  } else {
                    showLearnStory(
                      context,
                      title: topic.title,
                      icon: topic.icon,
                      body:
                          '${topic.subtitle}. This short learning card introduces key ideas about safe blood donation and how donations support patient care.',
                    );
                  }
                },
              ),
            );
          },
        ),
      ),
    ],
  );
}

class _TopicCard extends StatefulWidget {
  const _TopicCard({
    required this.topic,
    required this.saved,
    required this.onBookmark,
    required this.onTap,
  });
  final LearnTopic topic;
  final bool saved;
  final VoidCallback onBookmark, onTap;
  @override
  State<_TopicCard> createState() => _TopicCardState();
}

class _TopicCardState extends State<_TopicCard> {
  bool _pressed = false;
  @override
  Widget build(BuildContext context) => GestureDetector(
    onTapDown: (_) => setState(() => _pressed = true),
    onTapCancel: () => setState(() => _pressed = false),
    onTapUp: (_) => setState(() => _pressed = false),
    onTap: widget.onTap,
    child: AnimatedScale(
      scale: _pressed ? .97 : 1,
      duration: const Duration(milliseconds: 100),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(20),
        clipBehavior: Clip.antiAlias,
        child: Container(
          width: 222,
          decoration: BoxDecoration(
            image: widget.topic.image == null
                ? null
                : DecorationImage(
                    image: AssetImage(widget.topic.image!),
                    onError: (_, _) {}, // the gradient shows instead
                    fit: BoxFit.cover,
                    colorFilter: const ColorFilter.mode(
                      Color(0x55000000),
                      BlendMode.darken,
                    ),
                  ),
            gradient: AppColors.accentLinearGradient,
            borderRadius: BorderRadius.circular(20),
            boxShadow: const [
              BoxShadow(
                color: Color(0x1E000000),
                blurRadius: 12,
                offset: Offset(0, 5),
              ),
            ],
          ),
          child: Stack(
            children: [
              if (widget.topic.image != null)
                const Positioned.fill(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: AppColors.imageOverlayGradient,
                    ),
                  ),
                ),
              Positioned(
                right: -3,
                top: 20,
                child: Icon(
                  widget.topic.icon,
                  size: 114,
                  color: Colors.white.withValues(alpha: .12),
                ),
              ),
              Positioned(
                left: 14,
                top: 13,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 9,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: widget.topic.quiz
                        ? const Color(0xFFFFE7B2)
                        : Colors.white.withValues(alpha: .2),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    widget.topic.category.toUpperCase(),
                    style: TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w700,
                      color: widget.topic.quiz
                          ? AppColors.accent_color
                          : Colors.white,
                    ),
                  ),
                ),
              ),
              Positioned(
                right: 8,
                top: 6,
                child: IconButton(
                  tooltip: widget.saved ? 'Remove bookmark' : 'Bookmark topic',
                  onPressed: widget.onBookmark,
                  icon: AnimatedSwitcher(
                    duration: const Duration(milliseconds: 220),
                    child: Icon(
                      widget.saved
                          ? Icons.bookmark_rounded
                          : Icons.bookmark_border_rounded,
                      key: ValueKey(widget.saved),
                      color: Colors.white,
                      size: 21,
                    ),
                  ),
                ),
              ),
              Positioned(
                left: 16,
                right: 14,
                bottom: 15,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      widget.topic.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.headingSmall.copyWith(
                        color: Colors.white,
                        fontSize: 16,
                        height: 1.1,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        Icon(
                          widget.topic.quiz
                              ? Icons.play_circle_outline
                              : Icons.schedule,
                          size: 13,
                          color: Colors.white,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          widget.topic.quiz
                              ? 'Start quiz'
                              : '${widget.topic.minutes} min read',
                          style: AppTextStyles.body.copyWith(
                            fontSize: 10,
                            color: Colors.white,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class LearnWhoNeedsBlood extends StatelessWidget {
  const LearnWhoNeedsBlood({super.key});
  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const LearnSectionLabel(title: 'When Blood Saves Lives'),
      SizedBox(
        height: 186,
        child: ListView.separated(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          scrollDirection: Axis.horizontal,
          itemCount: learnStories.length,
          separatorBuilder: (_, _) => const SizedBox(width: 11),
          itemBuilder: (context, index) {
            final story = learnStories[index];
            return Material(
              color: AppColors.accent_color,
              borderRadius: BorderRadius.circular(20),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: () => showLearnStory(
                  context,
                  title: story.title,
                  body: story.body,
                  icon: story.icon,
                ),
                child: Container(
                  width: 202,
                  decoration: BoxDecoration(
                    gradient: AppColors.accentLinearGradient,
                  ),
                  child: Stack(
                    children: [
                      Positioned.fill(
                        child: Image.asset(
                          story.image,
                          fit: BoxFit.cover,
                          errorBuilder: (_, _, _) => const SizedBox.shrink(),
                        ),
                      ),
                      Positioned.fill(
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            gradient: AppColors.imageOverlayGradient,
                          ),
                        ),
                      ),
                      Positioned(
                        right: -15,
                        top: -8,
                        child: Icon(
                          story.icon,
                          size: 122,
                          color: Colors.white.withValues(alpha: .16),
                        ),
                      ),
                      Positioned(
                        left: 14,
                        right: 12,
                        bottom: 14,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Icon(story.icon, color: Colors.white, size: 24),
                            const SizedBox(height: 10),
                            Text(
                              story.title,
                              style: AppTextStyles.headingSmall.copyWith(
                                fontSize: 14,
                                color: Colors.white,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              story.subtitle,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: AppTextStyles.body.copyWith(
                                fontSize: 10,
                                color: Colors.white.withValues(alpha: .88),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    ],
  );
}
