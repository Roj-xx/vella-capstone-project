import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import 'donor_status.dart';
import 'profile_header_badge.dart';

/// Ang pulang gradient card sa itaas ng Profile Screen — avatar (na may
/// upload button), pangalan, status badge (`ProfileHeaderBadge`), burger
/// menu, at ang dalawang aksyon button ("View Donor Card" / "Edit Profile").
class ProfileHeaderCard extends StatelessWidget {
  final String name;
  final String imageUrl;
  final DonorStatus status;
  final String bloodType;
  final String donorType;
  final String donorId;
  final VoidCallback onUploadPicture;
  final VoidCallback onMenuTap;
  final VoidCallback onViewDonorCard;
  final VoidCallback onEditProfile;

  const ProfileHeaderCard({
    super.key,
    required this.name,
    required this.imageUrl,
    required this.status,
    required this.bloodType,
    required this.donorType,
    required this.donorId,
    required this.onUploadPicture,
    required this.onMenuTap,
    required this.onViewDonorCard,
    required this.onEditProfile,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: AppColors.accentLinearGradient,
        borderRadius: BorderRadius.only(
          bottomLeft: Radius.circular(32),
          bottomRight: Radius.circular(32),
        ),
        boxShadow: [
          BoxShadow(
            color: Color(0x29000000),
            blurRadius: 12,
            offset: Offset(0, 4),
          ),
        ],
      ),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  GestureDetector(
                    onTap: onUploadPicture,
                    child: SizedBox(
                      width: 76,
                      height: 76,
                      child: Stack(
                        clipBehavior: Clip.none,
                        children: [
                          Container(
                            width: 76,
                            height: 76,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              border: Border.all(
                                color: Colors.white,
                                width: 2,
                              ),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withValues(alpha: 0.1),
                                  blurRadius: 6,
                                  offset: const Offset(0, 2),
                                ),
                              ],
                            ),
                            child: ClipOval(
                              child: Image.network(
                                imageUrl,
                                width: 76,
                                height: 76,
                                fit: BoxFit.cover,
                                errorBuilder: (context, error, stackTrace) =>
                                    Container(
                                  width: 76,
                                  height: 76,
                                  color: Colors.white24,
                                  child: const Icon(
                                    Icons.person,
                                    color: Colors.white,
                                    size: 40,
                                  ),
                                ),
                              ),
                            ),
                          ),
                          // 🟢 Pinalitan at itinaas nang bahagya ang posisyon ng Status Dot
                          Positioned(
                            bottom: 2,
                            right: 2,
                            child: ProfileAvatarStatusDot(status: status),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 14),

                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          name,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: AppTextStyles.headingSmall.copyWith(
                            color: Colors.white,
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        if (isVerifiedStatus(status)) ...[
                          const SizedBox(height: 2),
                          Text(
                            donorId,
                            style: TextStyle(
                              fontFamily: 'GoogleSans',
                              fontSize: 11,
                              fontWeight: FontWeight.w500,
                              color: Colors.white.withValues(alpha: 0.75),
                            ),
                          ),
                        ],
                        const SizedBox(height: 6),
                        ProfileHeaderBadge(
                          status: status,
                          bloodType: bloodType,
                          donorType: donorType,
                        ),
                      ],
                    ),
                  ),

                  GestureDetector(
                    onTap: onMenuTap,
                    child: Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: Colors.black.withValues(alpha: 0.12),
                      ),
                      child: const Icon(
                        Icons.menu_rounded,
                        color: Colors.white,
                        size: 22,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 24),

              Row(
                children: [
                  Expanded(
                    child: _HeaderActionButton(
                      icon: Icons.badge_outlined,
                      label: 'View Donor Card',
                      onTap: onViewDonorCard,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _HeaderActionButton(
                      icon: Icons.edit_outlined,
                      label: 'Edit Profile',
                      onTap: onEditProfile,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _HeaderActionButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _HeaderActionButton({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 46,
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: Colors.white.withValues(alpha: 0.20),
          width: 1,
        ),
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(14),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(14),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, color: Colors.white, size: 18),
              const SizedBox(width: 8),
              Text(
                label,
                style: AppTextStyles.bodyMedium.copyWith(
                  color: Colors.white,
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}