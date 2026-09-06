import 'package:flutter/material.dart';
import '../profile/donor_status.dart';

class SideMenuProfileCard extends StatelessWidget {
  final String name;
  final String donorId;
  final String bloodType;
  final String donorType;
  final DonorStatus status;
  final String imageUrl;

  const SideMenuProfileCard({
    super.key,
    required this.name,
    required this.donorId,
    required this.bloodType,
    required this.donorType,
    required this.status,
    required this.imageUrl,
  });

  @override
  Widget build(BuildContext context) {
    final bool isEligible = status == DonorStatus.verifiedEligible ||
        status == DonorStatus.verifiedFirstTime;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        children: [
          Stack(
            children: [
              Container(
                width: 80,
                height: 80,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  image: DecorationImage(
                    image: NetworkImage(imageUrl),
                    fit: BoxFit.cover,
                  ),
                ),
              ),
              Positioned(
                right: 2,
                bottom: 2,
                child: Container(
                  padding: const EdgeInsets.all(2),
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.check_circle,
                    color: Color(0xFF12B76A),
                    size: 20,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            name,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 18,
              fontWeight: FontWeight.w700,
              color: Color(0xFF101828),
            ),
          ),
          const SizedBox(height: 4),
          Text(
            donorId,
            style: const TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: Color(0xFF98A2B3),
              letterSpacing: 0.5,
            ),
          ),
          const SizedBox(height: 10),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              _badgeChip('🩸 ${displayBloodType(bloodType)}', const Color(0xFFFEF3F2), const Color(0xFFB42318)),
              const SizedBox(width: 6),
              _badgeChip(donorType, const Color(0xFFECFDF3), const Color(0xFF027A48)),
              const SizedBox(width: 6),
              _badgeChip(
                isEligible ? 'Eligible' : 'Ineligible',
                isEligible ? const Color(0xFFECFDF3) : const Color(0xFFFFF3D6),
                isEligible ? const Color(0xFF027A48) : const Color(0xFFB54708),
              ),
            ],
          ),
          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            height: 44,
            child: ElevatedButton.icon(
              // Isasara ang drawer para direktang bumalik sa ProfileScreen
              onPressed: () => Navigator.pop(context),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF800000),
                elevation: 2,
                shadowColor: const Color(0xFF800000).withValues(alpha: 0.3),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                ),
              ),
              icon: const Icon(Icons.person_outline_rounded, color: Colors.white, size: 18),
              label: const Text(
                'View Profile',
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  color: Colors.white,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _badgeChip(String label, Color bgColor, Color textColor) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(100),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontFamily: 'GoogleSans',
          fontSize: 10,
          fontWeight: FontWeight.w700,
          color: textColor,
        ),
      ),
    );
  }
}