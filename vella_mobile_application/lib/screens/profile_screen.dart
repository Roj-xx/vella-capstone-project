import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../core/theme/theme.dart';
import '../core/utils/app_snackbar.dart';
import '../services/api_client.dart';
import '../services/auth_service.dart';
import '../services/user_session.dart';
import '../core/modals/eligibility_details_modal.dart';
import 'edit_profile_screen.dart';
import '../widgets/sidemenu/app_side_menu.dart'; // 👈 In-update ang import path dito
import '../widgets/history/donation_history_launcher.dart';
import '../widgets/profile/donor_card_launcher.dart';
import 'package:vella_mobileapp/widgets/profile/donation_history_card.dart';
import '../widgets/profile/donor_status.dart';
import '../widgets/profile/profile_header_card.dart';
import '../widgets/profile/profile_rewards_section.dart';
import '../widgets/profile/profile_section_title.dart';
import '../widgets/profile/profile_status_banner.dart';
import '../widgets/view_application/view_application.dart';
import 'rewards_screen.dart';

double _rs(
  BuildContext context,
  double value, {
  double min = 0.85,
  double max = 1.15,
}) {
  final width = MediaQuery.of(context).size.width;
  final scale = (width / 360.0).clamp(min, max);
  return value * scale;
}

class ProfileScreen extends StatefulWidget {
  final ValueChanged<int>? onNavigateToTab;

  const ProfileScreen({super.key, this.onNavigateToTab});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  late VellaUser _user;
  DonorStatus _status = DonorStatus.verifiedFirstTime;
  bool _isUploadingImage = false;

  String get _displayDonorType =>
      _status == DonorStatus.verifiedFirstTime ? 'First-Time' : _user.donorType;

  /// Petsa ng muling pagka-eligible — 3 buwan pagkatapos ng huling donasyon.
  DateTime? get _nextEligibleDate =>
      nextEligibleDateFrom(_user.lastDonationDate);

  int get _daysUntilEligible {
    final next = _nextEligibleDate;
    if (next == null) return 0;
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final diff = next.difference(today).inDays;
    return diff < 0 ? 0 : diff;
  }

  @override
  void initState() {
    super.initState();
    _loadUserData();
    _refreshFromBackend();
  }

  void _loadUserData() {
    final session = UserSession();
    setState(() {
      _user = session.currentUser!;
      _status = session.donorStatus;
    });
  }

  /// Nagre-refresh ng profile data (donor, status, at donation stats)
  /// mula sa backend para laging bago ang kuha kahit may nabago sa
  /// huling donasyon. `restoreSession` ay READ-ONLY (GET lang), kaya
  /// ligtas itong tawagin — hindi nito kino-overwrite ang donor data.
  Future<void> _refreshFromBackend() async {
    if (!await AuthService.isSignedIn()) return;
    try {
      await AuthService.restoreSession();
      if (!mounted) return;
      _loadUserData();
    } catch (e) {
      debugPrint('Failed to refresh profile: $e');
    }
  }

  Future<void> _pickAndUploadProfileImage(ImageSource source) async {
    if (_isUploadingImage) return;

    final picker = ImagePicker();
    XFile? picked;

    try {
      picked = await picker.pickImage(
        source: source,
        maxWidth: 1024,
        maxHeight: 1024,
        imageQuality: 85,
      );
    } catch (_) {
      if (source != ImageSource.gallery) {
        try {
          picked = await picker.pickImage(
            source: ImageSource.gallery,
            maxWidth: 1024,
            maxHeight: 1024,
            imageQuality: 85,
          );
        } catch (_) {}
      }
    }

    if (picked == null) return;

    final bytes = await picked.readAsBytes();
    if (bytes.isEmpty) return;

    if (bytes.length > 5 * 1024 * 1024) {
      if (!mounted) return;
      showAppSnackBar(
        context,
        message: 'Profile picture must be 5MB or smaller.',
        icon: Icons.error_outline_rounded,
        iconColor: AppColors.error,
      );
      return;
    }

    setState(() => _isUploadingImage = true);

    try {
      final result = await ApiClient().putMultipart(
        '/users/profile/image',
        field: 'image',
        filename: picked.name.isNotEmpty ? picked.name : 'profile.jpg',
        bytes: bytes,
      );

      final dynamic data = result['data'];
      final dynamic profile = (data is Map && data['profile'] is Map)
          ? data['profile']
          : null;
      final String? url = (profile is Map)
          ? profile['profileImage'] as String?
          : null;

      if (url == null || url.isEmpty) {
        throw Exception('Upload succeeded but no image URL was returned.');
      }

      if (!mounted) return;
      UserSession().currentUser = _user.copyWith(imageUrl: url);
      setState(() {
        _user = UserSession().currentUser!;
        _isUploadingImage = false;
      });

      showAppSnackBar(
        context,
        message: 'Profile picture updated!',
        icon: Icons.check_circle_rounded,
        iconColor: AppColors.success,
      );
    } catch (error) {
      if (!mounted) return;
      setState(() => _isUploadingImage = false);
      showAppSnackBar(
        context,
        message:
            'Failed to update profile picture: '
            '${error.toString().replaceFirst('Exception: ', '')}',
        icon: Icons.error_outline_rounded,
        iconColor: AppColors.error,
      );
    }
  }

  void _onUploadPicture() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (BuildContext context) {
        final horizontalPad = _rs(context, 24);
        final buttonSpacing = _rs(context, 12);

        return SafeArea(
          child: Padding(
            padding: EdgeInsets.symmetric(
              horizontal: horizontalPad,
              vertical: _rs(context, 20),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 5,
                    decoration: BoxDecoration(
                      color: Colors.grey[300],
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                ),
                SizedBox(height: _rs(context, 20)),
                Text(
                  'Change Profile Photo',
                  textAlign: TextAlign.center,
                  style: AppTextStyles.headingSmall.copyWith(
                    color: AppColors.textPrimary,
                    fontSize: _rs(context, 18),
                  ),
                ),
                SizedBox(height: _rs(context, 24)),
                SizedBox(
                  height: 44,
                  child: ElevatedButton.icon(
                    onPressed: () {
                      Navigator.pop(context);
                      _pickAndUploadProfileImage(ImageSource.camera);
                    },
                    icon: const Icon(
                      Icons.add_a_photo_outlined,
                      color: Colors.white,
                      size: 18,
                    ),
                    label: const Text(
                      'Take photo',
                      style: TextStyle(fontSize: 13),
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.success,
                      padding: EdgeInsets.zero,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                  ),
                ),
                SizedBox(height: buttonSpacing),
                SizedBox(
                  height: 44,
                  child: OutlinedButton.icon(
                    onPressed: () {
                      Navigator.pop(context);
                      _pickAndUploadProfileImage(ImageSource.gallery);
                    },
                    icon: const Icon(
                      Icons.photo_library_outlined,
                      color: AppColors.accent_color,
                      size: 18,
                    ),
                    label: const Text(
                      'Choose from Gallery',
                      style: TextStyle(
                        color: AppColors.accent_color,
                        fontSize: 13,
                      ),
                    ),
                    style: OutlinedButton.styleFrom(
                      side: const BorderSide(color: AppColors.accent_color),
                      padding: EdgeInsets.zero,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                  ),
                ),
                SizedBox(height: _rs(context, 8)),
              ],
            ),
          ),
        );
      },
    );
  }

  void _onViewDonorCard() {
    showDonorCardForStatus(
      context,
      status: _status,
      user: _user,
      displayDonorType: _displayDonorType,
      onEditProfile: () => _onEditProfile(),
      onResubmit: () => _onEditProfile(isCorrection: true),
    );
  }

  void _openSideMenu() {
    showAppSideMenu(
      context: context,
      name: _user.name,
      donorId: _user.displayDonorId,
      bloodType: _user.bloodType,
      donorType: _displayDonorType,
      status: _status,
      imageUrl: _user.imageUrl,
    );
  }

  void _onBannerActionTap() {
    switch (_status) {
      case DonorStatus.rejected:
        _onEditProfile(isCorrection: true);
        break;
      case DonorStatus.incompleteProfile:
        _onEditProfile();
        break;
      case DonorStatus.pendingVerification:
        _onViewApplication();
        break;
      case DonorStatus.verifiedIneligible:
        _showEligibilityDetailsModal();
        break;
      case DonorStatus.verifiedEligible:
      case DonorStatus.verifiedFirstTime:
        _onFindDonationDrives();
        break;
    }
  }

  void _onHistoryLinkTap() {
    switch (_status) {
      case DonorStatus.rejected:
        _onEditProfile(isCorrection: true);
        break;
      case DonorStatus.incompleteProfile:
        _onEditProfile();
        break;
      case DonorStatus.pendingVerification:
        _onViewApplication();
        break;
      case DonorStatus.verifiedFirstTime:
        _onFindDonationDrives();
        break;
      case DonorStatus.verifiedEligible:
      case DonorStatus.verifiedIneligible:
        _onViewDonationHistory();
        break;
    }
  }

  void _onFindDonationDrives() {
    widget.onNavigateToTab?.call(2);
  }

  void _onViewDonationHistory() {
    openDonationHistory(
      context,
      status: _status,
      onJoinDrive: () {
        Navigator.of(context).pop();
        _onFindDonationDrives();
      },
      onViewRequests: () {
        Navigator.of(context).pop();
        widget.onNavigateToTab?.call(1);
      },
    );
  }

  void _onViewApplication() {
    Navigator.push(
      context,
      PageRouteBuilder(
        pageBuilder: (context, animation, secondaryAnimation) =>
            ViewApplicationScreen(user: _user),
        transitionsBuilder: (context, animation, secondaryAnimation, child) {
          const begin = Offset(0.0, 0.4);
          const end = Offset.zero;
          const curve = Curves.easeOutCubic;
          var tween = Tween(
            begin: begin,
            end: end,
          ).chain(CurveTween(curve: curve));
          var offsetAnimation = animation.drive(tween);

          return FadeTransition(
            opacity: animation,
            child: SlideTransition(position: offsetAnimation, child: child),
          );
        },
      ),
    );
  }

  void _showEligibilityDetailsModal() {
    final nextEligibleDate = _nextEligibleDate ?? DateTime.now();
    showEligibilityDetailsModal(
      context,
      nextEligibleDate: nextEligibleDate,
      daysUntilEligible: _daysUntilEligible,
      onReferDonor: () => _showReferDonorComingSoon(),
    );
  }

  void _showReferDonorComingSoon() {
    showAppSnackBar(context, message: 'Refer Donor — Coming Soon');
  }

  void _onEditProfile({bool isCorrection = false, String? correctionRemarks}) {
    Navigator.push(
      context,
      PageRouteBuilder(
        pageBuilder: (context, animation, secondaryAnimation) =>
            EditProfileScreen(
              isCorrection: isCorrection,
              correctionRemarks: correctionRemarks,
            ),
        transitionsBuilder: (context, animation, secondaryAnimation, child) {
          const begin = Offset(0.0, 0.4);
          const end = Offset.zero;
          const curve = Curves.easeOutCubic;
          var tween = Tween(
            begin: begin,
            end: end,
          ).chain(CurveTween(curve: curve));
          var offsetAnimation = animation.drive(tween);

          return FadeTransition(
            opacity: animation,
            child: SlideTransition(position: offsetAnimation, child: child),
          );
        },
      ),
    ).then((_) {
      _loadUserData();
      _refreshFromBackend();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF7F7F7),
      body: Column(
        children: [
          ProfileHeaderCard(
            name: _user.name,
            imageUrl: _user.imageUrl,
            status: _status,
            bloodType: _user.bloodType,
            donorType: _displayDonorType,
            donorId: _user.displayDonorId,
            onUploadPicture: _onUploadPicture,
            onMenuTap: _openSideMenu,
            onViewDonorCard: _onViewDonorCard,
            onEditProfile: () =>
                _onEditProfile(isCorrection: _status == DonorStatus.rejected),
          ),

          Expanded(
            child: SingleChildScrollView(
              padding: EdgeInsets.fromLTRB(
                _rs(context, 20),
                _rs(context, 16),
                _rs(context, 20),
                _rs(context, 100), // Dagdag na clearance para sa nav bar
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ProfileStatusBanner(
                    status: _status,
                    onActionTap: _onBannerActionTap,
                  ),
                  const SizedBox(height: 24),

                  const ProfileSectionTitle(title: 'DONATION HISTORY'),
                  const SizedBox(height: 10),
                  DonationHistoryCard(
                    status: _status,
                    onLinkTap: _onHistoryLinkTap,
                    totalVerifiedDonations: _user.donationCount,
                    lastDonationDate: _user.lastDonated,
                    daysRemaining: _daysUntilEligible,
                    nextEligibleDateText: _nextEligibleDate == null
                        ? null
                        : formatDonationMonthDay(_nextEligibleDate!),
                    onViewCompleteHistory: _onViewDonationHistory,
                  ),
                  const SizedBox(height: 24),

                  const ProfileSectionTitle(title: 'REWARDS'),
                  const SizedBox(height: 10),
                  ProfileRewardsSection(
                    onTap: () {
                      final navigator = Navigator.of(context);
                      final dashboardRoute = ModalRoute.of(context);
                      final navigateToTab = widget.onNavigateToTab;
                      navigator.push<void>(
                        MaterialPageRoute(
                          builder: (_) => RewardsScreen(
                            onNavigateToDashboardTab:
                                dashboardRoute == null || navigateToTab == null
                                ? null
                                : (index) {
                                    navigator.popUntil(
                                      (route) => identical(route, dashboardRoute),
                                    );
                                    navigateToTab(index);
                                  },
                          ),
                        ),
                      );
                    },
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
