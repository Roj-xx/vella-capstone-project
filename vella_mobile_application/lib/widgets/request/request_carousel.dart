import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../../core/models/blood_request_model.dart';

/// Banner/carousel na nasa itaas ng Blood Requests screen.
///
/// Dating static/hardcoded na 3 "sample" items ang ipinapakita dito
/// (walang kinalaman sa totoong datos, walang tap handler). Ngayon,
/// ipinapasa na dito mismo ng screen ang listahan ng mga totoong
/// "Matched Active Blood Requests" — ibig sabihin, mga request na (a)
/// "active" pa ang status AT (b) compatible sa blood type ng
/// kasalukuyang donor. Kung walang tumutugma, wala munang ipapakita ang
/// buong banner (tingnan ang unang `if` sa loob ng `build`).
class RequestCarousel extends StatelessWidget {
  final PageController controller;
  final int index;
  final List<BloodRequestModel> requests;
  final ValueChanged<int> onPageChanged;
  final ValueChanged<BloodRequestModel> onViewDetails;

  const RequestCarousel({
    super.key,
    required this.controller,
    required this.index,
    required this.requests,
    required this.onPageChanged,
    required this.onViewDetails,
  });

  @override
  Widget build(BuildContext context) {
    // Walang matched active request — itago na lang ang buong banner sa
    // halip na magpakita ng generic/random na content na hindi naman
    // totoong "matched" sa donor.
    if (requests.isEmpty) {
      return const SizedBox.shrink();
    }

    return Column(
      children: [
        SizedBox(
          height: 160,
          child: PageView.builder(
            controller: controller,
            itemCount: requests.length,
            onPageChanged: onPageChanged,
            itemBuilder: (_, i) => _Card(
              request: requests[i],
              onViewDetails: () => onViewDetails(requests[i]),
            ),
          ),
        ),
        // Kapag iisa lang ang matched active request, hindi na
        // kailangan ng page indicator dots — mukhang mali/kulang kapag
        // isang tuldok lang laging naka-highlight.
        if (requests.length > 1) ...[
          const SizedBox(height: 6),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: List.generate(requests.length, (i) {
              final active = i == index;
              return AnimatedContainer(
                duration: const Duration(milliseconds: 250),
                width: active ? 14 : 5,
                height: 5,
                margin: const EdgeInsets.symmetric(horizontal: 2),
                decoration: BoxDecoration(
                  color: active ? AppColors.accent_color : AppColors.divider,
                  borderRadius: BorderRadius.circular(5),
                ),
              );
            }),
          ),
        ],
      ],
    );
  }
}

class _Card extends StatelessWidget {
  final BloodRequestModel request;
  final VoidCallback onViewDetails;

  const _Card({required this.request, required this.onViewDetails});

  @override
  Widget build(BuildContext context) {
    final bool isHighPriority =
        request.urgencyLevel.toLowerCase() == 'urgent' ||
        request.urgencyLevel.toLowerCase() == 'high priority' ||
        request.urgencyLevel.toLowerCase() == 'high';

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 5),
      padding: const EdgeInsets.fromLTRB(16, 13, 12, 13),
      decoration: BoxDecoration(
        gradient: AppColors.accentLinearGradient,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Text(
                  '• Matched Active Blood Requests',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 8,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const Spacer(),
                Text(
                  'Your ${request.bloodType} Blood is Needed',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Text(
                  request.hospitalName,
                  style: const TextStyle(color: Colors.white70, fontSize: 9),
                ),
                const Spacer(),
                // Dating hindi na-wire-up na Container lang ito (walang
                // tap handler) — ngayon, tinatawag na nito ang
                // `onViewDetails`, na siyang mag-nanavigate/mag-sscroll
                // papunta sa mismong katugmang card sa listahan sa
                // ibaba.
                InkWell(
                  onTap: onViewDetails,
                  borderRadius: BorderRadius.circular(20),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 5,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.white24,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: const Text(
                      'View Details',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 9,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          Column(
            children: [
              if (isHighPriority)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 9,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFEDF0),
                    borderRadius: BorderRadius.circular(15),
                  ),
                  child: const Text(
                    'ⓘ High Priority',
                    style: TextStyle(
                      color: AppColors.accent_color,
                      fontSize: 8,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              const Spacer(),
              Container(
                width: 65,
                height: 65,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: const Color(0xFFFF5970),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  request.bloodType,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 28,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}