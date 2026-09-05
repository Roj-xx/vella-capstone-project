import 'dart:async';

import 'package:flutter/material.dart';

import 'donation_drive_card.dart' show DonationDriveInfo;

/// Auto-playing na carousel sa itaas ng Donation Screen — nagpapakita na
/// ngayon ng mga TOTOONG "Open Donation Drives" (drives na open pa ang
/// registration), hindi na static/hardcoded na promotional slides.
/// Kung walang open drive, itinatago ang buong banner (tingnan ang unang
/// `if` sa `build`).
class DonationCarousel extends StatefulWidget {
  final List<DonationDriveInfo> drives;
  final ValueChanged<DonationDriveInfo> onViewDetails;
  final Duration autoPlayInterval;

  const DonationCarousel({
    super.key,
    required this.drives,
    required this.onViewDetails,
    this.autoPlayInterval = const Duration(seconds: 4),
  });

  @override
  State<DonationCarousel> createState() => _DonationCarouselState();
}

class _DonationCarouselState extends State<DonationCarousel> {
  late final PageController _pageController;
  Timer? _carouselTimer;
  int _carouselIndex = 0;

  @override
  void initState() {
    super.initState();
    _pageController = PageController(initialPage: 0);
    _startCarouselTimer();
  }

  void _startCarouselTimer() {
    _carouselTimer?.cancel();
    if (widget.drives.length <= 1) return;
    _carouselTimer = Timer.periodic(widget.autoPlayInterval, (timer) {
      if (!_pageController.hasClients) return;
      final total = widget.drives.length;
      if (total <= 1) return;
      final nextPage = (_carouselIndex + 1) % total;
      _pageController.animateToPage(
        nextPage,
        duration: const Duration(milliseconds: 800),
        curve: Curves.easeInOutCubic,
      );
    });
  }

  @override
  void didUpdateWidget(covariant DonationCarousel oldWidget) {
    super.didUpdateWidget(oldWidget);
    // Kung nagbago ang bilang ng open drives (hal. may na-join na kaya
    // bumaba ang count), siguraduhing hindi ma-"out of range" ang index
    // at i-restart ang timer base sa bagong bilang.
    if (widget.drives.length != oldWidget.drives.length) {
      final total = widget.drives.length;
      setState(() {
        if (total == 0) {
          _carouselIndex = 0;
        } else if (_carouselIndex >= total) {
          _carouselIndex = total - 1;
        }
      });
      _startCarouselTimer();
    }
  }

  @override
  void dispose() {
    _carouselTimer?.cancel();
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    // Walang open drive — itago na lang ang buong banner sa halip na
    // magpakita ng generic/hardcoded na content na hindi naman totoong
    // "open" na drive.
    if (widget.drives.isEmpty) return const SizedBox.shrink();

    return Column(
      children: [
        SizedBox(
          height: 160,
          child: PageView.builder(
            controller: _pageController,
            itemCount: widget.drives.length,
            onPageChanged: (index) => setState(() => _carouselIndex = index),
            itemBuilder: (context, index) {
              final drive = widget.drives[index];
              return _Slide(
                drive: drive,
                onViewDetails: () => widget.onViewDetails(drive),
              );
            },
          ),
        ),
        if (widget.drives.length > 1) ...[
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: List.generate(widget.drives.length, (index) {
              return Container(
                margin: const EdgeInsets.symmetric(horizontal: 3),
                width: _carouselIndex == index ? 14 : 6,
                height: 6,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(100),
                  color: _carouselIndex == index
                      ? const Color(0xFF870013)
                      : const Color(0xFFD0D5DD),
                ),
              );
            }),
          ),
        ],
      ],
    );
  }
}

class _Slide extends StatelessWidget {
  final DonationDriveInfo drive;
  final VoidCallback onViewDetails;

  const _Slide({required this.drive, required this.onViewDetails});

  @override
  Widget build(BuildContext context) {
    final bool isRemoteImage =
        drive.imageUrl.startsWith('http://') ||
        drive.imageUrl.startsWith('https://');

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 4),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(20),
        color: const Color(0xFF870013), // fallback kung mawawala ang asset
        image: drive.imageUrl.isEmpty
            ? null
            : DecorationImage(
                image: isRemoteImage
                    ? NetworkImage(drive.imageUrl)
                    : AssetImage(drive.imageUrl),
                fit: BoxFit.cover,
              ),
      ),
      child: Stack(
        children: [
          Positioned.fill(
            child: Container(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(20),
                gradient: LinearGradient(
                  begin: Alignment.bottomCenter,
                  end: Alignment.topCenter,
                  colors: [
                    const Color(0xFF870013).withValues(alpha: 0.95),
                    const Color(0xFF870013).withValues(alpha: 0.85),
                    const Color(0xFF870013).withValues(alpha: 0.40),
                    const Color(0xFF870013).withValues(alpha: 0.0),
                  ],
                  stops: const [0.0, 0.30, 0.55, 1.0],
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                Row(
                  children: [
                    Container(
                      width: 6,
                      height: 6,
                      decoration: const BoxDecoration(
                        color: Colors.white,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 6),
                    const Text(
                      '• Open Donation Drive',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        color: Colors.white70,
                        fontSize: 11,
                        fontWeight: FontWeight.w500,
                        letterSpacing: 0.3,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  drive.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontFamily: 'GoogleSans',
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Text(
                  drive.location,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontFamily: 'GoogleSans',
                    color: Colors.white70,
                    fontSize: 11,
                  ),
                ),
                const SizedBox(height: 10),
                Align(
                  alignment: Alignment.bottomLeft,
                  // Dating hindi wired-up (walang onTap) — ngayon,
                  // tinatawag na nito ang `onViewDetails`, na siyang
                  // mag-sscroll papunta sa mismong katugmang card sa
                  // listahan sa ibaba.
                  child: InkWell(
                    onTap: onViewDetails,
                    borderRadius: BorderRadius.circular(100),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 7,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.20),
                        borderRadius: BorderRadius.circular(100),
                        border: Border.all(
                          color: Colors.white.withValues(alpha: 0.30),
                          width: 1,
                        ),
                      ),
                      child: const Text(
                        'View Details',
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          color: Colors.white,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}