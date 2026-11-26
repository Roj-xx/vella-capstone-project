import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';
import '../../core/utils/responsive.dart';
import 'donation_hero_image.dart';
import 'donation_status_badge.dart';

// Defining the drive states for strict status evaluations matching image_653dc9.png
enum DriveState { open, joined, completed, missed, cancelled, full, postponed }

// Defining the primary data structure model for all blood donation campaigns
class DonationDriveInfo {
  final String id;
  final String title;
  final String location;
  final String municipality;
  final String date;
  final String time;
  int currentDonors;
  final int maxDonors;
  final String imageUrl;
  DriveState state;

  DonationDriveInfo({
    required this.id,
    required this.title,
    required this.location,
    required this.municipality,
    required this.date,
    required this.time,
    required this.currentDonors,
    required this.maxDonors,
    required this.imageUrl,
    required this.state,
  });

  factory DonationDriveInfo.fromJson(Map<String, dynamic> json) {
    final status = json['status']?.toString().toLowerCase();

    DriveState state;

    switch (status) {
      case 'upcoming':
      case 'ongoing':
        state = DriveState.open;
        break;
      case 'completed':
        state = DriveState.completed;
        break;
      case 'cancelled':
        state = DriveState.cancelled;
        break;
      case 'rescheduled':
        state = DriveState.postponed;
        break;
      case 'full':
        state = DriveState.full;
        break;
      default:
        state = DriveState.open;
    }

    return DonationDriveInfo(
      id: json['driveId']?.toString() ?? '',
      title: json['title']?.toString() ?? '',
      location: json['venue']?.toString() ?? '',
      municipality: json['municipality']?.toString() ?? '',
      date: json['driveDate']?.toString() ?? '',
      time: [
        json['startTime']?.toString() ?? '',
        json['endTime']?.toString() ?? '',
      ].where((value) => value.isNotEmpty).join(' - '),
      currentDonors: (json['registeredCount'] as num?)?.toInt() ?? 0,
      maxDonors: (json['targetDonors'] as num?)?.toInt() ?? 0,
      imageUrl: json['bannerImage']?.toString() ?? '',
      state: state,
    );
  }
}

class DonationDriveCard extends StatefulWidget {
  final DonationDriveInfo drive;
  final VoidCallback? onJoinTap;
  final VoidCallback? onCancelTap;
  final bool browseOnly;

  const DonationDriveCard({
    super.key,
    required this.drive,
    this.onJoinTap,
    this.onCancelTap,
    this.browseOnly = false,
  });

  @override
  State<DonationDriveCard> createState() => _DonationDriveCardState();
}

class _DonationDriveCardState extends State<DonationDriveCard>
    with TickerProviderStateMixin {
  // Animation controllers for micro-interactions and initial list-entry slides
  late AnimationController _entryController;
  late AnimationController _pressController;

  late Animation<double> _fadeAnimation;
  late Animation<Offset> _slideAnimation;
  late Animation<double> _scaleAnimation;

  @override
  void initState() {
    super.initState();

    // Initializing standard decelerated list-entry transition
    _entryController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    );

    _fadeAnimation = CurvedAnimation(
      parent: _entryController,
      curve: Curves.easeIn,
    );

    _slideAnimation =
        Tween<Offset>(begin: const Offset(0.0, 0.08), end: Offset.zero).animate(
          CurvedAnimation(parent: _entryController, curve: Curves.easeOutCubic),
        );

    // Initializing micro-tactile scaling on press gestures
    _pressController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 100),
    );

    _scaleAnimation = Tween<double>(begin: 1.0, end: 0.98).animate(
      CurvedAnimation(parent: _pressController, curve: Curves.easeInOut),
    );

    _entryController.forward();
  }

  @override
  void dispose() {
    _entryController.dispose();
    _pressController.dispose();
    super.dispose();
  }

  void _onTapDown(TapDownDetails details) {
    if (widget.drive.state == DriveState.open) {
      _pressController.forward();
    }
  }

  void _onTapUp(TapUpDetails details) {
    _pressController.reverse();
  }

  void _onTapCancel() {
    _pressController.reverse();
  }

  @override
  Widget build(BuildContext context) {
    final double progress = widget.drive.maxDonors > 0
        ? (widget.drive.currentDonors / widget.drive.maxDonors)
        : 0;
    final int percentage = (progress * 100).toInt();

    return FadeTransition(
      opacity: _fadeAnimation,
      child: SlideTransition(
        position: _slideAnimation,
        child: ScaleTransition(
          scale: _scaleAnimation,
          child: Container(
            margin: EdgeInsets.only(bottom: context.rs(20)),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(context.rs(24)),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.04),
                  blurRadius: 18,
                  offset: const Offset(0, 6),
                ),
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.02),
                  blurRadius: 8,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Stack(
                  children: [
                    // Hero na naka-wrap sa larawan lang (hindi sa buong
                    // card) — parehong tag ito ng Hero na nasa loob ng
                    // confirmation bottom sheet, kaya ang IMAGE lang ang
                    // "lumalaki"/lumilipad papunta doon pag pinindot ang
                    // "Join". May custom flightShuttleBuilder ang
                    // DonationHeroImage para "smart"/tuluy-tuloy ang
                    // pag-morph ng corner radius at sukat habang
                    // naglilipad, sa halip na biglaang "snap".
                    DonationHeroImage(
                      heroTag: 'donation-drive-image-${widget.drive.id}',
                      imageUrl: widget.drive.imageUrl,
                      height: context.rs(180),
                      borderRadius: kDonationCardImageRadius,
                    ),
                    // Red gradient scrim sa ibabaw ng na-upload na larawan —
                    // halos transparent sa taas, papuntang malalim na red
                    // sa ibaba, para mas madaling mabasa ang badge at
                    // bumagay sa red theme ng app.
                    Positioned.fill(
                      child: ClipRRect(
                        borderRadius: const BorderRadius.only(
                          topLeft: Radius.circular(24),
                          topRight: Radius.circular(24),
                        ),
                        child: const DecoratedBox(
                          decoration: BoxDecoration(
                            gradient: AppColors.imageOverlayGradient,
                          ),
                        ),
                      ),
                    ),
                    Positioned(
                      right: context.rs(16),
                      bottom: context.rs(16),
                      child: DonationStatusBadge(state: widget.drive.state),
                    ),
                  ],
                ),

                Padding(
                  padding: EdgeInsets.all(context.rs(20)),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.drive.title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: context.rf(18),
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF1D2939),
                        ),
                      ),
                      SizedBox(height: context.rs(12)),

                      Row(
                        children: [
                          const Icon(
                            Icons.location_on_outlined,
                            size: 16,
                            color: Color(0xFF667085),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text.rich(
                              TextSpan(
                                style: const TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: 13,
                                  color: Color(0xFF667085),
                                ),
                                children: [
                                  TextSpan(
                                    text: widget.drive.municipality,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w700,
                                      color: Color(0xFF344054),
                                    ),
                                  ),
                                  TextSpan(text: ' - ${widget.drive.location}'),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),

                      Row(
                        children: [
                          const Icon(
                            Icons.calendar_today_outlined,
                            size: 14,
                            color: Color(0xFF667085),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              '${widget.drive.date} • ${widget.drive.time}', // Replaced asterisk with clean bullet dot matching image_653dc9.png
                              style: const TextStyle(
                                fontFamily: 'GoogleSans',
                                fontSize: 13,
                                color: Color(0xFF667085),
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 18),

                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Row(
                            children: [
                              const Icon(
                                Icons.people_outline_rounded,
                                size: 16,
                                color: Color(0xFF667085),
                              ),
                              const SizedBox(width: 6),
                              Text(
                                '${widget.drive.currentDonors} / ${widget.drive.maxDonors}',
                                style: const TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: 14,
                                  fontWeight: FontWeight.w700,
                                  color: Color(0xFF344054),
                                ),
                              ),
                            ],
                          ),
                          Text(
                            '$percentage%',
                            style: const TextStyle(
                              fontFamily: 'GoogleSans',
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: Color(0xFF667085),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(10),
                        child: LinearProgressIndicator(
                          value: progress,
                          minHeight: 6,
                          backgroundColor: const Color(0xFFF2F4F7),
                          valueColor: const AlwaysStoppedAnimation<Color>(
                            AppColors.accent_color,
                          ),
                        ),
                      ),
                      if (!widget.browseOnly ||
                          (widget.drive.state != DriveState.open &&
                              widget.drive.state != DriveState.postponed)) ...[
                        const SizedBox(height: 20),
                        _buildDynamicSection(context),
                      ],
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

  Widget _buildDynamicSection(BuildContext context) {
    switch (widget.drive.state) {
      // STATE 1: Default Open to Join (Join Button matching image_653dc9.png)
      case DriveState.open:
        return GestureDetector(
          onTapDown: _onTapDown,
          onTapUp: _onTapUp,
          onTapCancel: _onTapCancel,
          child: _buildActionButton(
            text: 'Join',
            backgroundColor:
                AppColors.accent_color, // Explicitly solid Accent Red
            textColor: Colors.white,
            onTap: widget.onJoinTap,
          ),
        );

      // STATE 2: Joined (Joined • Successfully Registered matching image_653da8.png)
      case DriveState.joined:
        return Column(
          children: [
            _buildActionButton(
              text: 'Joined - Successfully Registered',
              icon: Icons.check_circle_outline,
              backgroundColor: const Color(0xFFECFDF3),
              textColor: const Color(0xFF027A48),
              borderColor: const Color(0xFF027A48),
              onTap: null,
            ),
            const SizedBox(height: 10),
            _buildActionButton(
              text: 'Cancel',
              icon: Icons.cancel_outlined,
              backgroundColor: const Color(0xFFF2F4F7),
              textColor: const Color(0xFF98A2B3),
              onTap: widget.onCancelTap,
            ),
          ],
        );

      // STATE 3: Event Attended / Completed (Completed matching image_653adf.png)
      case DriveState.completed:
        return Column(
          children: [
            _buildActionButton(
              text: 'Completed',
              icon: Icons.check_circle_outline,
              backgroundColor: Colors.white, // Pure White background
              textColor: const Color(0xFF027A48), // Dark Forest Green text
              borderColor: const Color(0xFF027A48), // Thin pine green border
              onTap: null,
            ),
            const SizedBox(height: 12),
            _buildStatusBanner(
              title: 'Donation Verified',
              message:
                  'Your donation has been recorded. Total donations updated and rewards unlocked!',
              icon: Icons.check_circle_outline,
              backgroundColor: const Color(
                0xFFECFDF3,
              ), // Soft Green box background
              titleColor: const Color(0xFF027A48), // Forest green title text
              borderColor: const Color(
                0xFF6CE9A6,
              ), // Green surrounding border frame
            ),
          ],
        );

      // STATE 4: Event Missed (matching image_653ac0.png)
      case DriveState.missed:
        return Column(
          children: [
            _buildActionButton(
              text: 'Event Missed',
              icon: Icons.cancel_outlined,
              backgroundColor: const Color(
                0xFFF2F4F7,
              ), // Disabled Gray container
              textColor: const Color(0xFF98A2B3), // Gray font color
              onTap: null,
            ),
            const SizedBox(height: 12),
            _buildStatusBanner(
              title: 'Event Missed',
              message:
                  'You did not attend this event. Please join future drives to continue helping!',
              icon: Icons.error_outline,
              backgroundColor: const Color(
                0xFFFEF3F2,
              ), // Pale red box background
              titleColor: const Color(0xFFB42318), // Red title text
              borderColor: const Color(0xFFFEE4E2), // Light pink border frame
            ),
          ],
        );

      // STATE 5: Event Cancelled (matching image_653aa1.png)
      case DriveState.cancelled:
        return Column(
          children: [
            _buildActionButton(
              text: 'Cancelled',
              icon: Icons.cancel_outlined,
              backgroundColor: const Color(
                0xFFF2F4F7,
              ), // Disabled Gray container
              textColor: const Color(0xFF98A2B3), // Gray font color
              onTap: null,
            ),
            const SizedBox(height: 12),
            _buildStatusBanner(
              title: 'Event Cancelled',
              message:
                  'This donation drive registration was cancelled and no participation was recorded.',
              icon: Icons.error_outline,
              backgroundColor: const Color(
                0xFFFEF3F2,
              ), // Pale red box background
              titleColor: const Color(0xFFB42318), // Red title text
              borderColor: const Color(0xFFFEE4E2), // Light pink border frame
            ),
          ],
        );

      // STATE 6: Slots Full / Closed (matching image_653a82.png)
      case DriveState.full:
        return Column(
          children: [
            _buildActionButton(
              text: 'Closed', // Explicitly "Closed" as seen in image_653a82.png
              icon: Icons.cancel_outlined,
              backgroundColor: const Color(
                0xFFF2F4F7,
              ), // Disabled Gray container
              textColor: const Color(0xFF98A2B3), // Gray font color
              onTap: null,
            ),
            const SizedBox(height: 12),
            _buildStatusBanner(
              title: 'Slots Full', // Bold title text "Slots Full"
              message:
                  'This donation drive has reached its maximum number of participants and is no longer accepting registrations.',
              icon: Icons.error_outline,
              backgroundColor: const Color(
                0xFFFEF3F2,
              ), // Pale red box background
              titleColor: const Color(0xFFB42318), // Red title text
              borderColor: const Color(0xFFFEE4E2), // Light pink border frame
            ),
          ],
        );

      // STATE 7: Rescheduled — stays joinable; only the status indicator changes
      case DriveState.postponed:
        return GestureDetector(
          onTapDown: _onTapDown,
          onTapUp: _onTapUp,
          onTapCancel: _onTapCancel,
          child: _buildActionButton(
            text: 'Join',
            backgroundColor: AppColors.accent_color,
            textColor: Colors.white,
            onTap: widget.onJoinTap,
          ),
        );
    }
  }

  Widget _buildActionButton({
    required String text,
    IconData? icon,
    required Color backgroundColor,
    required Color textColor,
    Color? borderColor,
    VoidCallback? onTap,
  }) {
    // Standard 44 na height (dating 52 — pakiramdam ay "matambok") —
    // pareho na ito ngayon ng standard button height sa buong app
    // (tingnan din ang blood_request_card.dart).
    return Container(
      constraints: BoxConstraints(minHeight: context.rs(44)),
      width: double.infinity,
      padding: EdgeInsets.symmetric(horizontal: context.rs(10)),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(context.rs(14)),
        border: borderColor != null
            ? Border.all(color: borderColor, width: 1.2)
            : null,
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(context.rs(14)),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(context.rs(14)),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (icon != null) ...[
                Icon(icon, color: textColor, size: context.rs(17)),
                SizedBox(width: context.rs(7)),
              ],
              Flexible(
                child: Text(
                  text,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: context.rf(13.5),
                    fontWeight: FontWeight.w700,
                    color: textColor,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildStatusBanner({
    required String title,
    required String message,
    required IconData icon,
    required Color backgroundColor,
    required Color titleColor,
    required Color borderColor,
  }) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(context.rs(16)),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(context.rs(16)),
        border: Border.all(color: borderColor, width: 1.2),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, color: titleColor, size: context.rs(18)),
              SizedBox(width: context.rs(8)),
              Expanded(
                child: Text(
                  title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: context.rf(14),
                    fontWeight: FontWeight.w700,
                    color: titleColor,
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: context.rs(6)),
          Text(
            message,
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: context.rf(12),
              height: 1.4,
              color: titleColor.withValues(alpha: 0.85),
            ),
          ),
        ],
      ),
    );
  }
}
