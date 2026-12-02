import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

import '../core/modals/continue_as_new_donor_modal.dart';
import '../core/theme/theme.dart';
import '../core/utils/responsive.dart';
import '../core/utils/app_snackbar.dart';
import '../services/auth_service.dart';
import '../services/google_auth_service.dart';
import '../services/registration_service.dart';
import 'dashboard_screen.dart';
import 'donor_record_matching_screen.dart';
import 'donor_record_otp_sheet.dart';

class DonorRecordFoundScreen extends StatefulWidget {
  final DonorMatchInfo info;

  /// Ang email + password na pinili ng registrant sa unang hakbang — ginagamit
  /// ang mga ito para i-link ang account sa natuklasang manual (ML-...) record.
  final String email;
  final String password;

  /// Kapag galing sa "Sign up with Google" — nandito ang Google credential na
  /// gagamitin para sa adoption (custom-token + link) sa halip na email+password.
  final AuthCredential? googleCredential;

  const DonorRecordFoundScreen({
    super.key,
    required this.info,
    required this.email,
    required this.password,
    this.googleCredential,
  });

  @override
  State<DonorRecordFoundScreen> createState() =>
      _DonorRecordFoundScreenState();
}

class _DonorRecordFoundScreenState extends State<DonorRecordFoundScreen>
    with TickerProviderStateMixin {
  late final AnimationController _pageEntranceController;
  late final AnimationController _heartPulseController;
  late final AnimationController _badgeController;
  late final AnimationController _ellipsisController;

  bool _isLinking = false;

  @override
  void initState() {
    super.initState();

    _pageEntranceController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    )..forward();

    _heartPulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1600),
    )..repeat(reverse: true);

    _badgeController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 500),
    );

    _ellipsisController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    )..repeat();

    Future.delayed(const Duration(milliseconds: 450), () {
      if (mounted) _badgeController.forward();
    });
  }

  @override
  void dispose() {
    _pageEntranceController.dispose();
    _heartPulseController.dispose();
    _badgeController.dispose();
    _ellipsisController.dispose();
    super.dispose();
  }

  // Step 1: text a verification code to the number saved on the record, then
  // ask for it. Linking only happens once the code is entered (step 2).
  Future<Map<String, dynamic>> _sendCode() {
    return RegistrationService.sendLinkOtp(
      firstName: widget.info.firstName,
      lastName: widget.info.lastName,
      middleName: widget.info.middleName,
      nameSuffix: widget.info.nameSuffix,
      mobileNumber: widget.info.mobileNumber,
      dateOfBirth: widget.info.dateOfBirth,
    );
  }

  Future<void> _handleContinueWithExistingRecord() async {
    if (_isLinking) return;
    setState(() => _isLinking = true);

    try {
      final sent = await _sendCode();
      if (!mounted) return;
      setState(() => _isLinking = false);

      final linked = await showDonorRecordOtpSheet(
        context,
        sentTo: '${sent['sentTo'] ?? 'your number on file'}',
        resendAfterSeconds: (sent['resendAfterSeconds'] as num?)?.toInt() ?? 60,
        onResend: _sendCode,
        onVerify: _verifyAndLink,
      );
      if (linked != true || !mounted) return;

      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute(builder: (_) => const DashboardScreen()),
        (route) => false,
      );
    } catch (error) {
      if (!mounted) return;
      setState(() => _isLinking = false);
      showAppSnackBar(
        context,
        message: error.toString().replaceFirst('Exception: ', ''),
        icon: Icons.error_outline_rounded,
        iconColor: AppColors.error,
      );
    }
  }

  // Step 2: link with the typed code. Returns null on success, or the message
  // the code sheet shows so the donor can try again.
  Future<String?> _verifyAndLink(String code) async {
    try {
      await _linkRecord(code);
      return null;
    } catch (error) {
      return error.toString().replaceFirst('Exception: ', '');
    }
  }

  Future<void> _linkRecord(String otp) async {
    {
      if (widget.googleCredential != null) {
        // --- GOOGLE ADOPTION PATH --------------------------------
        // I-link ang Google-signed-in registrant sa natuklasang manual
        // (ML-...) account. Nagde-delete ang backend ng pansamantalang
        // googleUid, gumagawa ng auth user na may uid = ML-... + email, at
        // nagbabalik ng custom token para mai-link dito ang Google provider.
        final currentUser = FirebaseAuth.instance.currentUser;
        if (currentUser == null) {
          throw Exception('Google session is missing. Please start again.');
        }

        final String? firebaseToken = await currentUser.getIdToken();
        if (firebaseToken == null || firebaseToken.isEmpty) {
          throw Exception('Unable to verify your Google session.');
        }

        final linkResult = await RegistrationService.linkGoogleAccount(
          firebaseToken: firebaseToken,
          firstName: widget.info.firstName,
          lastName: widget.info.lastName,
          middleName: widget.info.middleName,
          nameSuffix: widget.info.nameSuffix,
          mobileNumber: widget.info.mobileNumber,
          dateOfBirth: widget.info.dateOfBirth,
          otp: otp,
        );

        final customToken = linkResult['customToken'] as String?;
        if (customToken == null || customToken.isEmpty) {
          throw Exception('Unable to link your donor record.');
        }

        // Mag-sign in bilang ML-... (custom token) at i-link dito ang Google
        // provider para ang mga susunod na Google login ay parehong account.
        await GoogleAuthService.adoptAndLink(
          customToken: customToken,
          googleCredential: widget.googleCredential!,
        );
      } else {
        // --- EMAIL + PASSWORD PATH (existing) ---------------------
        await RegistrationService.linkDonorAccount(
          email: widget.email,
          password: widget.password,
          firstName: widget.info.firstName,
          lastName: widget.info.lastName,
          middleName: widget.info.middleName,
          nameSuffix: widget.info.nameSuffix,
          mobileNumber: widget.info.mobileNumber,
          dateOfBirth: widget.info.dateOfBirth,
          otp: otp,
        );

        // Mag-log in gamit ang bagong credential para ang session UID ay
        // maging ML-... (kayang i-address ng /users/profile at /donors/profile).
        await FirebaseAuth.instance.signInWithEmailAndPassword(
          email: widget.email.trim(),
          password: widget.password,
        );
      }

      await AuthService.restoreSession();
    }
  }

  Future<void> _handleNotMyRecord() async {
    if (_isLinking) return;

    final continueAsNewDonor = await showContinueAsNewDonorModal(context);
    if (!mounted) return;

    if (continueAsNewDonor == true) {
      Navigator.of(context)
        ..pop()
        ..pop(DonorRecordDecision.notMine);
    }
  }

  Widget _staggeredSection(
    int index,
    int totalSections,
    Widget child, {
    double slideDistance = 0.06,
    double intervalSpan = 1.6,
  }) {
    final start = (index / totalSections).clamp(0.0, 1.0);
    final end = ((index + intervalSpan) / totalSections).clamp(0.0, 1.0);
    final animation = CurvedAnimation(
      parent: _pageEntranceController,
      curve: Interval(start, end, curve: Curves.easeOutCubic),
    );
    return FadeTransition(
      opacity: animation,
      child: SlideTransition(
        position: Tween<Offset>(
          begin: Offset(0, slideDistance),
          end: Offset.zero,
        ).animate(animation),
        child: child,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(24, 40, 24, 24),
          child: Column(
            children: [
              _staggeredSection(
                0,
                6,
                _buildHeartBadge(),
                slideDistance: 0.1,
                intervalSpan: 2.4,
              ),
              const SizedBox(height: 24),
              _staggeredSection(
                1,
                6,
                const Text(
                  'Welcome Back! We Found\nYour Donor Record',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 20,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                    height: 1.3,
                  ),
                ),
              ),
              const SizedBox(height: 10),
              _staggeredSection(
                2,
                6,
                const Text(
                  "We found an existing donor profile that matches your "
                  "information. We'll securely link your new account to "
                  "avoid duplicate records.",
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 12,
                    color: AppColors.textMuted,
                    height: 1.4,
                  ),
                ),
              ),
              const SizedBox(height: 24),
              _staggeredSection(3, 6, _buildInfoCard()),
              const SizedBox(height: 14),
              _staggeredSection(4, 6, _buildPrivacyBanner()),
              const SizedBox(height: 20),
              _staggeredSection(5, 6, _buildActionButtons(context)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildHeartBadge() {
    return SizedBox(
      width: 130,
      height: 130,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Center(
            child: AnimatedBuilder(
              animation: _heartPulseController,
              builder: (context, child) {
                final scale = 1.0 + (_heartPulseController.value * 0.06);
                return Transform.scale(scale: scale, child: child);
              },
              child: Container(
                width: 110,
                height: 110,
                decoration: const BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: LinearGradient(
                    colors: [Color(0xFFFF7A7A), Color(0xFFE0324B)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                ),
                child: const Icon(
                  Icons.favorite,
                  color: Colors.white,
                  size: 52,
                ),
              ),
            ),
          ),
          Positioned(
            bottom: 4,
            right: 4,
            child: ScaleTransition(
              scale: CurvedAnimation(
                parent: _badgeController,
                curve: Curves.elasticOut,
              ),
              child: Container(
                width: 34,
                height: 34,
                decoration: const BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white,
                ),
                child: const Icon(
                  Icons.check_circle,
                  color: AppColors.success,
                  size: 34,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildInfoCard() {
    final rows = <(IconData, String, String)>[
      (Icons.person_outline, 'FULL NAME', widget.info.fullName),
      (
        Icons.calendar_today_outlined,
        'DATE OF BIRTH',
        widget.info.dateOfBirthVerified
            ? widget.info.dateOfBirth
            : 'Not yet confirmed',
      ),
      (Icons.wc_outlined, 'GENDER', widget.info.gender),
      (Icons.location_on_outlined, 'ADDRESS', widget.info.address),
      (Icons.call_outlined, 'MOBILE NUMBER', widget.info.mobileNumber),
    ];

    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(context.rs(16)),
      decoration: BoxDecoration(
        color: AppColors.softInputFill,
        borderRadius: BorderRadius.circular(context.rs(16)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                Icons.description,
                color: AppColors.accent_color,
                size: context.rs(19),
              ),
              SizedBox(width: context.rs(8)),
              Text(
                'Matched Donor Record',
                style: TextStyle(
                  fontFamily: AppTextStyles.fontFamily,
                  fontSize: context.rf(13),
                  fontWeight: FontWeight.w700,
                  color: AppColors.textPrimary,
                ),
              ),
            ],
          ),
          SizedBox(height: context.rs(12)),
          const Divider(height: 1, color: Color(0xFFE5E5E8)),
          SizedBox(height: context.rs(2)),
          for (int i = 0; i < rows.length; i++) ...[
            Padding(
              padding: EdgeInsets.symmetric(vertical: context.rs(8)),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(
                    rows[i].$1,
                    size: context.rs(14),
                    color: AppColors.textMuted,
                  ),
                  SizedBox(width: context.rs(8)),
                  Expanded(
                    flex: 4,
                    child: Text(
                      rows[i].$2,
                      style: TextStyle(
                        fontFamily: AppTextStyles.fontFamily,
                        fontSize: context.rf(9.5),
                        fontWeight: FontWeight.w600,
                        color: AppColors.textMuted,
                        letterSpacing: 0.3,
                      ),
                    ),
                  ),
                  SizedBox(width: context.rs(8)),
                  Expanded(
                    flex: 5,
                    child: Text(
                      rows[i].$3,
                      textAlign: TextAlign.right,
                      softWrap: true,
                      style: TextStyle(
                        fontFamily: AppTextStyles.fontFamily,
                        fontSize: context.rf(11),
                        fontWeight: FontWeight.w600,
                        color: AppColors.textPrimary,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: EdgeInsets.symmetric(horizontal: context.rs(2)),
              child: Divider(
                height: context.rs(1),
                thickness: 0.6,
                color: const Color(0xFFE5E5E8),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildPrivacyBanner() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFEFF6FF),
        borderRadius: BorderRadius.circular(12),
      ),
      child: const Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.info_outline, color: Color(0xFF1D6FE0), size: 18),
          SizedBox(width: 8),
          Expanded(
            child: Text(
              'For your privacy, only basic information is displayed until '
              'your account is linked.',
              style: TextStyle(
                fontFamily: AppTextStyles.fontFamily,
                fontSize: 11,
                color: Color(0xFF1D6FE0),
                height: 1.4,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildActionButtons(BuildContext context) {
    return Column(
      children: [
        SizedBox(
          width: double.infinity,
          height: 44,
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: AppColors.accentLinearGradient,
              borderRadius: BorderRadius.circular(14),
            ),
            child: ElevatedButton(
              onPressed: _isLinking
                  ? null
                  : _handleContinueWithExistingRecord,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.transparent,
                disabledBackgroundColor: Colors.transparent,
                shadowColor: Colors.transparent,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 250),
                child: _isLinking
                    ? Row(
                        key: const ValueKey('linking'),
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(
                              strokeWidth: 2.2,
                              color: Colors.white,
                            ),
                          ),
                          const SizedBox(width: 10),
                          const Text(
                            'Sending Verification Code',
                            style: TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w700,
                              fontSize: 14,
                            ),
                          ),
                          SizedBox(
                            width: 18,
                            child: AnimatedBuilder(
                              animation: _ellipsisController,
                              builder: (context, _) {
                                final dotCount =
                                    1 + (_ellipsisController.value * 3).floor() % 3;
                                return Text(
                                  '.' * dotCount,
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w700,
                                    fontSize: 14,
                                  ),
                                );
                              },
                            ),
                          ),
                        ],
                      )
                    : const Row(
                        key: ValueKey('idle'),
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            'Continue with Existing Record',
                            style: TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w700,
                              fontSize: 14,
                            ),
                          ),
                          SizedBox(width: 8),
                          Icon(
                            Icons.arrow_forward_rounded,
                            color: Colors.white,
                            size: 18,
                          ),
                        ],
                      ),
              ),
            ),
          ),
        ),
        AnimatedSize(
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOutCubic,
          alignment: Alignment.topCenter,
          child: !_isLinking
              ? const SizedBox(width: double.infinity, height: 0)
              : Padding(
                  padding: const EdgeInsets.only(top: 10, bottom: 2),
                  child: Text(
                    'Please wait while we text a code to the mobile number on your record.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontFamily: AppTextStyles.fontFamily,
                      fontSize: 11,
                      color: AppColors.textMuted,
                      height: 1.4,
                    ),
                  ),
                ),
        ),
        const SizedBox(height: 10),
        SizedBox(
          width: double.infinity,
          height: 44,
          child: TextButton(
            onPressed: _isLinking ? null : _handleNotMyRecord,
            style: TextButton.styleFrom(
              backgroundColor: const Color(0xFFF0F0F0),
              disabledBackgroundColor: const Color(0xFFF0F0F0),
              foregroundColor: AppColors.textMuted,
              disabledForegroundColor: AppColors.textMuted.withValues(alpha: 0.5),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
            child: const Text(
              "This Isn't My Record",
              style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
            ),
          ),
        ),
      ],
    );
  }
}