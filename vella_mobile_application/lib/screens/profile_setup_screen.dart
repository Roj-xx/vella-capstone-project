import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../core/theme/theme.dart';
import '../core/utils/app_snackbar.dart';
import '../services/ph_address_service.dart';
import '../services/registration_service.dart';
import '../widgets/shared/widgets/widgets.dart';
import '../widgets/profile/donor_status.dart';
import '../services/user_session.dart';
import 'login_screen.dart';
import '../services/auth_service.dart';
import '../services/google_auth_service.dart';
import 'donor_record_matching_screen.dart';

class ProfileSetupScreen extends StatefulWidget {
  final VoidCallback? onCancel;
  final VoidCallback? onGoToDashboard;
  final VoidCallback? onSeeStatus;
  final String? email;
  final String? password;

  /// Kapag galing sa "Sign up with Google" — hindi kailangan ng password, at
  /// ito ang credential na ginagamit para i-link sa ML-... kung may tugma.
  final AuthCredential? googleCredential;

  const ProfileSetupScreen({
    super.key,
    this.onCancel,
    this.onGoToDashboard,
    this.onSeeStatus,
    this.email,
    this.password,
    this.googleCredential,
  });

  @override
  State<ProfileSetupScreen> createState() => _ProfileSetupScreenState();
}

class _ProfileSetupScreenState extends State<ProfileSetupScreen>
    with SingleTickerProviderStateMixin {
  static const Color kBrandRed = AppColors.accent_color;
  static const Color kBg = Color(0xFFF6F6F7);
  static const Color kInputFill = Color(0xFFEDEDEF);
  static const Color kTextPrimary = Color(0xFF222222);
  static const Color kTextSecondary = Color(0xFF6B7280);
  static const Color kBorderBlue = Color(0xFFB8D2FF);
  static const Color kFillBlue = Color(0xFFEFF5FF);

  int currentStep = 1; // 1, 2, 3, 4(success)

  final TextEditingController firstNameController =
      TextEditingController();
  final TextEditingController lastNameController =
      TextEditingController();
  final TextEditingController middleNameController =
      TextEditingController();
  final TextEditingController mobileController = TextEditingController();
  final TextEditingController barangayController = TextEditingController();
  final FocusNode _barangayFocusNode = FocusNode();

  String? selectedNameSuffix;

  DateTime? birthDate;
  String? selectedGender;

  String? selectedRegion;
  String? selectedProvince;
  String? selectedMunicipality;
  String? selectedBarangay;
  bool _barangaySuggestionsVisible = false;

  String? selectedBloodType;
  String? selectedDonorType;
  DateTime? lastDonationDate;
  bool step1Submitted = false;
  bool step2Submitted = false;

  bool donorSkipped = false;


  final _step1FormKey = GlobalKey<FormState>();

  final List<String> genders = ['Male', 'Female', 'Prefer not to say'];

  final List<String> nameSuffixes = ['Jr.', 'Sr.', 'II', 'III', 'IV', 'V'];

  final List<String> bloodTypes = [
    'A+',
    'A-',
    'B+',
    'B-',
    'AB+',
    'AB-',
    'O+',
    'O-',
    'Unknown',
  ];

  final List<String> donorTypes = ['First-time', 'Occasional', 'Regular'];

  Map<String, dynamic> phAddressData = {};
  bool isAddressLoading = true;
  bool hasAddressLoadError = false;

  double get _width => MediaQuery.of(context).size.width;

  bool get _isCompact => _width < 360;
  bool get _isTablet => _width >= 600;

  double get _scale => (_width / 390).clamp(0.85, 1.15);

  double get _horizontalPad =>
      _isTablet ? 32.0 : (24 * _scale).clamp(18.0, 28.0);

  double get _maxContentWidth => _isTablet ? 480.0 : double.infinity;

  double get _titleFontSize => (_width * 0.052).clamp(19.0, 21.0);
  double get _subtitleFontSize => (_width * 0.034).clamp(12.5, 13.5);
  double get _sectionLabelFontSize => (_width * 0.036).clamp(13.5, 14.5);
  double get _labelFontSize => (_width * 0.036).clamp(13.0, 14.0);
  double get _fieldFontSize => (_width * 0.036).clamp(13.0, 14.0);
  double get _buttonFontSize => (_width * 0.038).clamp(14.0, 15.0);
  double get _secondaryFontSize => (_width * 0.036).clamp(13.0, 14.0);

  double get _fieldVerticalPad => 12.0;
  double get _fieldHorizontalPad => 12.0;
  double get _fieldHorizontalGap => (12 * _scale).clamp(10.0, 14.0);
  double get _sectionGap => (12 * _scale).clamp(10.0, 14.0);
  double get _buttonHeight => (48 * _scale).clamp(46.0, 50.0);
  double get _secondaryButtonHeight => (48 * _scale).clamp(46.0, 50.0);

  double get _iconSize => 18.0;

  List<String> get regions => PhAddressService.getRegions(phAddressData);

  List<String> get provinces =>
      PhAddressService.getProvinces(phAddressData, selectedRegion);

  List<String> get municipalities => PhAddressService.getMunicipalities(
    phAddressData,
    selectedRegion,
    selectedProvince,
  );

  List<String> get barangays => PhAddressService.getBarangays(
    phAddressData,
    selectedRegion,
    selectedProvince,
    selectedMunicipality,
  );

  List<String> get filteredBarangays {
    final query = barangayController.text.trim().toLowerCase();
    if (query.isEmpty) return [];
    final available = barangays;
    return available.where((b) => b.toLowerCase().contains(query)).toList();
  }

  String get formattedBirthDate =>
      birthDate == null ? '' : _formatDate(birthDate!);

  String get formattedLastDonationDate =>
      lastDonationDate == null ? '' : _formatDate(lastDonationDate!);

  String get fullAddress {
    final parts = [
      selectedBarangay,
      selectedMunicipality,
      selectedProvince,
      selectedRegion,
    ].where((e) => e != null && e.toString().trim().isNotEmpty).toList();
    return parts.join(', ');
  }

  bool get hasDonorInfo {
    return (selectedBloodType != null && selectedBloodType!.isNotEmpty) ||
        (selectedDonorType != null && selectedDonorType!.isNotEmpty) ||
        lastDonationDate != null;
  }

  late final AnimationController _fieldAnimController;

  Animation<double> _fade(double begin, double end) {
    return CurvedAnimation(
      parent: _fieldAnimController,
      curve: Interval(begin, end, curve: Curves.easeOut),
    );
  }

  Animation<Offset> _slideUp(double begin, double end) {
    return Tween<Offset>(
      begin: const Offset(0, 0.18),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(
        parent: _fieldAnimController,
        curve: Interval(begin, end, curve: Curves.easeOutCubic),
      ),
    );
  }

  Widget _animatedIn({
    required double begin,
    required double end,
    required Widget child,
  }) {
    return FadeTransition(
      opacity: _fade(begin, end),
      child: SlideTransition(position: _slideUp(begin, end), child: child),
    );
  }

  void _playFieldAnimation() {
    _fieldAnimController.forward(from: 0);
  }

  @override
  void initState() {
    super.initState();
    _fieldAnimController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 700),
    );
    _loadAddressData();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _playFieldAnimation();
    });
  }

  @override
  void dispose() {
    firstNameController.dispose();
    lastNameController.dispose();
    middleNameController.dispose();
    mobileController.dispose();
    barangayController.dispose();
    _barangayFocusNode.dispose();
    _fieldAnimController.dispose();
    super.dispose();
  }

  Future<void> _loadAddressData() async {
    try {
      final data = await PhAddressService.loadAddresses();

      if (!mounted) return;

      setState(() {
        phAddressData = data;
        isAddressLoading = false;
        hasAddressLoadError = false;
      });
    } catch (_) {
      if (!mounted) return;

      setState(() {
        isAddressLoading = false;
        hasAddressLoadError = true;
      });

      _showSnack('Failed to load address data.');
    }
  }

  Future<void> _pickBirthDate() async {
    final now = DateTime.now();
    final minAgeCutoff = DateTime(now.year - 15, now.month, now.day);
    final picked = await showDatePicker(
      context: context,
      initialDate: birthDate ?? DateTime(now.year - 18, now.month, now.day),
      firstDate: DateTime(1900),
      lastDate: minAgeCutoff,
      builder: _compactDatePickerBuilder,
    );

    if (picked != null) {
      setState(() => birthDate = picked);
    }
  }

  Future<void> _pickDonationDate() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: lastDonationDate ?? now,
      firstDate: DateTime(2000),
      lastDate: now,
      builder: _compactDatePickerBuilder,
    );

    if (picked != null) {
      setState(() => lastDonationDate = picked);
    }
  }

  Widget _compactDatePickerBuilder(BuildContext dialogContext, Widget? child) {
    return Theme(
      data: Theme.of(dialogContext).copyWith(
        colorScheme: Theme.of(dialogContext).colorScheme.copyWith(
              primary: const Color(0xFFC4001F),
              onPrimary: Colors.white,
              surface: Colors.white,
              onSurface: kTextPrimary,
            ),
        datePickerTheme: DatePickerThemeData(
          backgroundColor: Colors.white,
          headerBackgroundColor: Colors.transparent,
          headerForegroundColor: Colors.white,
          surfaceTintColor: Colors.transparent,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(24),
          ),
          headerHeadlineStyle: const TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: 20,
            fontWeight: FontWeight.w700,
          ),
          headerHelpStyle: const TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: 12,
            fontWeight: FontWeight.w600,
          ),
          weekdayStyle: const TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: Color(0xFF7A0013),
          ),
          dayStyle: const TextStyle(fontFamily: 'GoogleSans', fontSize: 13),
          yearStyle: const TextStyle(fontFamily: 'GoogleSans', fontSize: 14),
        ),
      ),
      child: TweenAnimationBuilder<double>(
        tween: Tween(begin: 0.0, end: 1.0),
        duration: const Duration(milliseconds: 650),
        curve: Curves.easeOutCubic,
        builder: (context, t, innerChild) {
          return Stack(
            children: [
              Positioned.fill(
                child: AnimatedOpacity(
                  opacity: t.clamp(0.0, 1.0),
                  duration: const Duration(milliseconds: 120),
                  child: Container(
                    color: Colors.black.withValues(alpha: 0.22 * t),
                  ),
                ),
              ),
              Center(
                child: Opacity(
                  opacity: t.clamp(0.0, 1.0),
                  child: Transform.translate(
                    offset: Offset(0, 48.0 * (1.0 - t)),
                    child: Dialog(
                      insetPadding: const EdgeInsets.symmetric(
                        horizontal: 24,
                        vertical: 24,
                      ),
                      clipBehavior: Clip.antiAlias,
                      elevation: 8,
                      backgroundColor: Colors.transparent,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(24),
                      ),
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(24),
                        child: Container(
                          constraints: const BoxConstraints(
                            maxWidth: 340,
                            maxHeight: 520,
                          ),
                          color: Colors.white,
                          child: Stack(
                            children: [
                              Positioned(
                                top: 0,
                                left: 0,
                                right: 0,
                                height: 125,
                                child: Container(
                                  decoration: const BoxDecoration(
                                    gradient: LinearGradient(
                                      begin: Alignment.topLeft,
                                      end: Alignment.bottomRight,
                                      colors: [
                                        Color(0xFFC4001F),
                                        Color(0xFFB3001B),
                                        Color(0xFF7A0013),
                                        Color(0xFF4A000C),
                                      ],
                                      stops: [0.0, 0.28, 0.68, 1.0],
                                    ),
                                  ),
                                  child: const Stack(
                                    clipBehavior: Clip.hardEdge,
                                    children: [
                                      Positioned(
                                        right: -25,
                                        top: -15,
                                        child: IgnorePointer(
                                          child: _CornerRippleCircles(
                                            size: 120,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                              innerChild ?? const SizedBox.shrink(),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          );
        },
        child: child,
      ),
    );
  }

  void _goToStep(int step) {
    setState(() {
      currentStep = step;
    });
    _playFieldAnimation();
  }

  Future<void> _handleStep1Next() async {
    FocusScope.of(context).unfocus();

    setState(() {
      step1Submitted = true;
    });

    if (isAddressLoading) {
      _showSnack('Address data is still loading. Please wait.');
      return;
    }

    if (hasAddressLoadError) {
      _showSnack('Address data failed to load. Please retry.');
      return;
    }

    final isFormValid = _step1FormKey.currentState?.validate() ?? false;
    final isBirthDateValid = birthDate != null;
    final isGenderValid = selectedGender != null;
    final isRegionValid = selectedRegion != null;
    final isProvinceValid = selectedProvince != null;
    final isMunicipalityValid = selectedMunicipality != null;
    final isBarangayValid = selectedBarangay != null;

    if (!isFormValid ||
        !isBirthDateValid ||
        !isGenderValid ||
        !isRegionValid ||
        !isProvinceValid ||
        !isMunicipalityValid ||
        !isBarangayValid) {
      setState(() {});
      _showSnack('Please complete all required basic information.');
      return;
    }

    // --- ACCOUNT LINK CHECK (pagkatapos ng basic info, bago ang donor
    // info) — kung tumutugma ang firstName + lastName + middleName + mobile + DOB sa umiiral nang
    // MANUAL account, ipapakita ang existing record-matching flow. Kung WALANG
    // tugma, ipapakita pa rin ang matching check para sa "no record" animation
    // bago magpatuloy sa susunod na hakbang. ---
    bool matchedRecord = false;
    bool linkCheckOk = true;
    Map<String, dynamic>? candidate;
    try {
      final matchResult = await RegistrationService.checkDonorLink(
        firstName: firstNameController.text.trim(),
        lastName: lastNameController.text.trim(),
        middleName: middleNameController.text.trim(),
        nameSuffix: selectedNameSuffix ?? '',
        mobileNumber: mobileController.text.trim(),
        dateOfBirth: RegistrationService.formatDateForApi(birthDate),
      );
      matchedRecord = (matchResult['matched'] as bool?) ?? false;
      if (matchedRecord) {
        candidate = Map<String, dynamic>.from(
          matchResult['candidate'] as Map? ?? const <String, dynamic>{},
        );
      }
    } catch (_) {
      // Kung hindi ma-access ang link check, tuloy lang ang regular flow.
      linkCheckOk = false;
      matchedRecord = false;
    }

    // Ipapakita ang matching screen kapag may tugma (existing flow) at kapag
    // walang tugma (para sa no-match animation). Sa error ng check, direktang
    // itutuloy sa Step 2.
    if (mounted && (matchedRecord || linkCheckOk)) {
      final info = matchedRecord
          ? DonorMatchInfo(
              fullName: candidate?['fullName'] as String? ??
                  RegistrationService.buildFullName(
                    firstName: firstNameController.text.trim(),
                    lastName: lastNameController.text.trim(),
                    middleName: middleNameController.text.trim(),
                    nameSuffix: selectedNameSuffix ?? '',
                  ),
              firstName: candidate?['firstName'] as String? ??
                  firstNameController.text.trim(),
              lastName: candidate?['lastName'] as String? ??
                  lastNameController.text.trim(),
              middleName: candidate?['middleName'] as String? ?? '',
              nameSuffix: candidate?['nameSuffix'] as String? ?? '',
              dateOfBirth: candidate?['dateOfBirth'] as String? ?? '',
              gender: candidate?['gender'] as String? ?? '',
              address: candidate?['address'] as String? ?? '',
              // Typed number, not the server's masked one: it is sent back
              // when linking and must match the stored record.
              mobileNumber: mobileController.text.trim(),
              isDuplicate:
                  candidate?['registrationType'] == 'app' ||
                  candidate?['registrationType'] == 'linked',
              dateOfBirthVerified: VellaUser.parseDateOfBirthVerified(
                candidate?['dateOfBirthVerified'],
              ),
            )
          : DonorMatchInfo(
              fullName: RegistrationService.buildFullName(
                firstName: firstNameController.text.trim(),
                lastName: lastNameController.text.trim(),
                middleName: middleNameController.text.trim(),
                nameSuffix: selectedNameSuffix ?? '',
              ),
              firstName: firstNameController.text.trim(),
              lastName: lastNameController.text.trim(),
              middleName: middleNameController.text.trim(),
              nameSuffix: selectedNameSuffix ?? '',
              dateOfBirth: RegistrationService.formatDateForApi(birthDate),
              gender: selectedGender ?? '',
              address: fullAddress,
              mobileNumber: mobileController.text.trim(),
            );

      final decision = await Navigator.of(context)
          .push<DonorRecordDecision>(
            MaterialPageRoute(
              builder: (_) => DonorRecordMatchingScreen(
                info: info,
                email: widget.email ?? '',
                password: widget.password ?? '',
                googleCredential: widget.googleCredential,
                onCheckRecord: (matchInfo) async {
                  try {
                    final res =
                        await RegistrationService.checkDonorLink(
                      firstName: matchInfo.firstName,
                      lastName: matchInfo.lastName,
                      middleName: matchInfo.middleName,
                      nameSuffix: matchInfo.nameSuffix,
                      mobileNumber: matchInfo.mobileNumber,
                      dateOfBirth: matchInfo.dateOfBirth,
                    );
                    return (res['matched'] as bool?) ?? false;
                  } catch (_) {
                    return false;
                  }
                },
              ),
            ),
          );

      if (!mounted) return;

      if (decision == DonorRecordDecision.continueExisting) {
        return;
      }

      if (decision == DonorRecordDecision.notMine ||
          decision == DonorRecordDecision.noMatch) {
        _goToStep(2);
        return;
      }

      // Kung walang bumalik na desisyon (hal. na-navigate na sa dashboard),
      // ang profile setup ay tinanggal na sa stack — huwag nang magpatuloy.
      if (decision == null) return;
    }

    if (!matchedRecord) {
      _goToStep(2);
    }
  }

  void _handleStep2Next() {
    FocusScope.of(context).unfocus();

    setState(() {
      step2Submitted = true;
    });

    final validForReview =
        selectedBloodType != null && selectedDonorType != null;

    if (!validForReview) {
      _showSnack('Please complete donor information or tap Skip for Now.');
      return;
    }

    setState(() {
      donorSkipped = false;
    });
    _goToStep(3);
  }

  void _handleSkipForNow() {
    FocusScope.of(context).unfocus();

    setState(() {
      donorSkipped = true;
      selectedBloodType = null;
      selectedDonorType = null;
      lastDonationDate = null;
      currentStep = 3;
    });
    _playFieldAnimation();
  }

  Future<void> _handleConfirmComplete() async {
    FocusScope.of(context).unfocus();

    final isBasicComplete =
        firstNameController.text.trim().isNotEmpty &&
        lastNameController.text.trim().isNotEmpty &&
        birthDate != null &&
        selectedGender != null &&
        selectedRegion != null &&
        selectedProvince != null &&
        selectedMunicipality != null &&
        selectedBarangay != null &&
        mobileController.text.trim().isNotEmpty;

    if (!isBasicComplete) {
      _showSnack('Basic information is incomplete.');
      return;
    }

    try {
      final email = widget.email?.trim();
      final password = widget.password ?? '';
      final currentUser = FirebaseAuth.instance.currentUser;

      if (currentUser == null) {
        if (email == null || email.isEmpty || password.isEmpty) {
          _showSnack('Registration data is missing. Please start again.');
          return;
        }

        await RegistrationService.createFirebaseUser(
          email: email,
          password: password,
        );
      }

      final profilePayload = RegistrationService.buildProfilePayload(
        firstName: firstNameController.text,
        lastName: lastNameController.text,
        middleName: middleNameController.text,
        nameSuffix: selectedNameSuffix ?? '',
        dateOfBirth: RegistrationService.formatDateForApi(birthDate),
        gender: selectedGender ?? '',
        mobileNumber: mobileController.text,
        region: selectedRegion ?? '',
        province: selectedProvince ?? '',
        municipality: selectedMunicipality ?? '',
        barangay: selectedBarangay ?? '',
      );

      Map<String, dynamic> createdProfile;
      try {
        createdProfile = await RegistrationService.createUserProfile({
          ...profilePayload,
          'referralCode': ?RegistrationService.pendingReferralCode,
        });
        RegistrationService.pendingReferralCode = null;
      } catch (profileError) {
        if (RegistrationService.isProfileExistsError(profileError)) {
          // May umiiral nang profile sa uid na ito. I-update lang ito kung
          // wala pang kumpletong application (incomplete) — ibig sabihin,
          // na-interrupt lang ang pag-apply at ito nga ang retry. Huwag
          // i-overwrite kapag verified/pending/rejected nang account.
          final existingStatus =
              await RegistrationService.getUserDonorStatus();
          if (existingStatus == null ||
              existingStatus.trim().toLowerCase() == 'incomplete') {
            createdProfile = await RegistrationService.updateUserProfile(
              profilePayload,
            );
          } else {
            _showSnack(
              'An account with this email already exists. Please log in instead.',
            );
            return;
          }
        } else {
          rethrow;
        }
      }

      final donorPayload = RegistrationService.buildDonorPayload(
        bloodType: normalizeBloodTypeToApi(selectedBloodType),
        donorType: selectedDonorType,
        lastDonationDate: lastDonationDate == null
            ? null
            : RegistrationService.formatDateForApi(lastDonationDate),
      );

      Map<String, dynamic>? createdDonor;
      if (donorPayload.isNotEmpty) {
        createdDonor = await RegistrationService.submitDonorProfileResilient(
          donorPayload,
        );
      } else {
        // Na-skip ang donor info ("Skip for Now"): sabihin sa backend para
        // magpadala ng "incomplete application" notice (kung kailangan).
        await RegistrationService.finishApplicationSkipped();
      }

      final profile = Map<String, dynamic>.from(
        createdProfile['profile'] as Map? ?? profilePayload,
      );
      final donor = createdDonor ?? const <String, dynamic>{};

      final firstName = (profile['firstName'] as String? ?? profilePayload['firstName'] as String).trim();
      final lastName = (profile['lastName'] as String? ?? profilePayload['lastName'] as String).trim();
      final middleName = (profile['middleName'] as String? ?? profilePayload['middleName'] as String).trim();
      final nameSuffix = (profile['nameSuffix'] as String? ?? profilePayload['nameSuffix'] as String).trim();

      UserSession().currentUser = VellaUser(
        firstName: firstName,
        lastName: lastName,
        middleName: middleName,
        nameSuffix: nameSuffix,
        name: RegistrationService.buildFullName(
          firstName: firstName,
          lastName: lastName,
          middleName: middleName,
          nameSuffix: nameSuffix,
        ),
        imageUrl: profile['profileImage'] as String? ?? '',
        bloodType: donor['bloodType'] as String? ?? '',
        gender: profile['gender'] as String? ?? profilePayload['gender'] as String,
        birthdate: profile['dateOfBirth'] as String? ?? profilePayload['dateOfBirth'] as String,
        mobileNumber: profile['mobileNumber'] as String? ?? profilePayload['mobileNumber'] as String,
        address: '${profile['barangay'] ?? profilePayload['barangay']}, '
            '${profile['municipality'] ?? profilePayload['municipality']}, '
            '${profile['province'] ?? profilePayload['province']}',
        donorType: RegistrationService.donorTypeForDisplay(
          donor['donorType'] as String? ?? '',
        ),
        lastDonationDate: donor['lastDonationDate'] as String? ?? '',
      );
      UserSession().donorStatus = donor.isNotEmpty
          ? DonorStatus.pendingVerification
          : DonorStatus.incompleteProfile;

      if (!mounted) return;
      _goToStep(4);
    } on FirebaseAuthException catch (e) {
      if (!mounted) return;
      _showSnack(e.message ?? 'Registration failed.');
    } catch (e) {
      if (!mounted) return;
      _showSnack(
        e.toString().replaceFirst('Exception: ', ''),
      );
    }
  }

  void _showSnack(String message) {
    showAppSnackBar(context, message: message);
  }

  String _formatDate(DateTime date) {
    final mm = date.month.toString().padLeft(2, '0');
    final dd = date.day.toString().padLeft(2, '0');
    final yyyy = date.year.toString();
    return '$mm/$dd/$yyyy';
  }

  InputDecoration _inputDecoration({
    required String hintText,
    Widget? prefixIcon,
    Widget? suffixIcon,
  }) {
    return InputDecoration(
      isDense: true,
      hintText: hintText,
      hintStyle: TextStyle(
        fontFamily: 'GoogleSans',
        color: const Color(0xFF8B90A0),
        fontSize: _fieldFontSize,
      ),
      filled: true,
      fillColor: kInputFill,
      prefixIcon: prefixIcon,
      suffixIcon: suffixIcon,
      contentPadding: EdgeInsets.symmetric(
        horizontal: _fieldHorizontalPad,
        vertical: _fieldVerticalPad,
      ),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: BorderSide.none,
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: BorderSide.none,
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: const BorderSide(color: kBrandRed, width: 1.2),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: const BorderSide(color: Colors.red, width: 1),
      ),
      focusedErrorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: const BorderSide(color: Colors.red, width: 1.2),
      ),
    );
  }

  TextStyle get _labelStyle => TextStyle(
    fontFamily: 'GoogleSans',
    fontSize: _labelFontSize,
    fontWeight: FontWeight.w500,
    color: kTextPrimary,
  );

  TextStyle get _titleStyle => TextStyle(
    fontFamily: 'GoogleSans',
    fontSize: _titleFontSize,
    fontWeight: FontWeight.w700,
    color: kTextPrimary,
  );

  TextStyle get _subtitleStyle => TextStyle(
    fontFamily: 'GoogleSans',
    fontSize: _subtitleFontSize,
    height: 1.5,
    color: kTextSecondary,
  );

  TextStyle get _sectionLabelStyle => TextStyle(
    fontFamily: 'GoogleSans',
    fontSize: _sectionLabelFontSize,
    fontWeight: FontWeight.w700,
    color: kTextPrimary,
  );

  @override
  Widget build(BuildContext context) {
    final mq = MediaQuery.of(context);
    final clampedTextScale = mq.textScaler.scale(1.0).clamp(0.9, 1.12);

    return Scaffold(
      backgroundColor: kBg,
      body: SafeArea(
        child: MediaQuery(
          data: mq.copyWith(textScaler: TextScaler.linear(clampedTextScale)),
          child: Column(
            children: [
              if (currentStep != 4)
                Container(
                  color: kBg,
                  padding: EdgeInsets.fromLTRB(
                    _horizontalPad,
                    20 * _scale,
                    _horizontalPad,
                    12 * _scale,
                  ),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: BoxConstraints(maxWidth: _maxContentWidth),
                      child: _StepIndicator(
                        currentStep: currentStep,
                        brandColor: kBrandRed,
                        donorSkipped: donorSkipped,
                        scale: _scale,
                        isCompact: _isCompact,
                      ),
                    ),
                  ),
                ),
              Expanded(
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 380),
                  switchInCurve: Curves.easeOut,
                  switchOutCurve: Curves.easeIn,
                  transitionBuilder: (child, animation) {
                    final fade = FadeTransition(opacity: animation, child: child);
                    final slide = Tween<Offset>(
                      begin: const Offset(0, 0.035),
                      end: Offset.zero,
                    ).animate(animation);
                    return SlideTransition(position: slide, child: fade);
                  },
                  child: Center(
                    child: ConstrainedBox(
                      constraints: BoxConstraints(maxWidth: _maxContentWidth),
                      child: _buildStepContent(),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildStepContent() {
    switch (currentStep) {
      case 1:
        return _step1View();
      case 2:
        return _step2View();
      case 3:
        return _step3View();
      case 4:
        return _successView();
      default:
        return _step1View();
    }
  }

  Widget _step1View() {
    final missingBirthDate = step1Submitted && birthDate == null;
    final missingGender = step1Submitted && selectedGender == null;
    final missingRegion = step1Submitted && selectedRegion == null;
    final missingProvince = step1Submitted && selectedProvince == null;
    final missingMunicipality = step1Submitted && selectedMunicipality == null;
    final missingBarangay = step1Submitted && selectedBarangay == null;

    return SingleChildScrollView(
      key: const ValueKey('step1'),
      padding: EdgeInsets.fromLTRB(
        _horizontalPad,
        8 * _scale,
        _horizontalPad,
        32 * _scale,
      ),
      child: Form(
        key: _step1FormKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(height: 4 * _scale),
            _animatedIn(
              begin: 0.00,
              end: 0.45,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Tell us about yourself', style: _titleStyle),
                  SizedBox(height: 8 * _scale),
                  Text(
                    'This information helps us identify and connect you properly.',
                    style: _subtitleStyle,
                  ),
                ],
              ),
            ),
            SizedBox(height: _sectionGap + 10 * _scale),

            _animatedIn(
              begin: 0.04,
              end: 0.49,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('First Name', style: _labelStyle),
                  SizedBox(height: 10 * _scale),
                  TextFormField(
                    controller: firstNameController,
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: _fieldFontSize,
                    ),
                    decoration: _inputDecoration(
                      hintText: 'e.g. Juan',
                      prefixIcon: Icon(
                        Icons.person_outline,
                        color: const Color(0xFF98A2B3),
                        size: _iconSize,
                      ),
                    ),
                    validator: (value) {
                      if (!step1Submitted) return null;
                      if (value == null || value.trim().isEmpty) {
                        return 'First name is required';
                      }
                      return null;
                    },
                  ),
                  SizedBox(height: _sectionGap),
                  Text('Middle Name', style: _labelStyle),
                  SizedBox(height: 10 * _scale),
                  TextFormField(
                    controller: middleNameController,
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: _fieldFontSize,
                    ),
                    decoration: _inputDecoration(
                      hintText: 'Leave blank only if not applicable',
                      prefixIcon: Icon(
                        Icons.person_outline,
                        color: const Color(0xFF98A2B3),
                        size: _iconSize,
                      ),
                    ),
                  ),
                  SizedBox(height: _sectionGap),
                  Text('Last Name', style: _labelStyle),
                  SizedBox(height: 10 * _scale),
                  TextFormField(
                    controller: lastNameController,
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: _fieldFontSize,
                    ),
                    decoration: _inputDecoration(
                      hintText: 'e.g. Dela Cruz',
                      prefixIcon: Icon(
                        Icons.person_outline,
                        color: const Color(0xFF98A2B3),
                        size: _iconSize,
                      ),
                    ),
                    validator: (value) {
                      if (!step1Submitted) return null;
                      if (value == null || value.trim().isEmpty) {
                        return 'Last name is required';
                      }
                      return null;
                    },
                  ),
                  SizedBox(height: _sectionGap),
                  Text('Name Suffix', style: _labelStyle),
                  SizedBox(height: 10 * _scale),
                  _DropdownField<String>(
                    value: selectedNameSuffix,
                    hint: 'Select suffix',
                    items: nameSuffixes,
                    fontSize: _fieldFontSize,
                    onChanged: (value) {
                      setState(() => selectedNameSuffix = value);
                    },
                    onClear: () {
                      setState(() => selectedNameSuffix = null);
                    },
                    decoration: _inputDecoration(
                      hintText: 'Select suffix',
                      prefixIcon: Icon(
                        Icons.person_add_alt_1_outlined,
                        color: const Color(0xFF98A2B3),
                        size: _iconSize,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(height: _sectionGap),

            _animatedIn(
              begin: 0.08,
              end: 0.53,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Date of Birth', style: _labelStyle),
                  SizedBox(height: 10 * _scale),
                  _PickerField(
                    text: birthDate == null ? 'mm/dd/yyyy' : formattedBirthDate,
                    isPlaceholder: birthDate == null,
                    onTap: _pickBirthDate,
                    fontSize: _fieldFontSize,
                    decoration: _inputDecoration(
                      hintText: 'mm/dd/yyyy',
                      prefixIcon: Icon(
                        Icons.calendar_today_outlined,
                        color: const Color(0xFF98A2B3),
                        size: _iconSize - 2,
                      ),
                    ),
                    showError: missingBirthDate,
                    errorText: 'Date of birth is required',
                  ),
                ],
              ),
            ),
            SizedBox(height: _sectionGap),

            _animatedIn(
              begin: 0.12,
              end: 0.57,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Gender', style: _labelStyle),
                  SizedBox(height: 10 * _scale),
                  _DropdownField<String>(
                    value: selectedGender,
                    hint: 'Select your gender',
                    items: genders,
                    fontSize: _fieldFontSize,
                    onChanged: (value) {
                      setState(() => selectedGender = value);
                    },
                    decoration: _inputDecoration(
                      hintText: 'Select your gender',
                      prefixIcon: Icon(
                        Icons.person_2_outlined,
                        color: const Color(0xFF98A2B3),
                        size: _iconSize,
                      ),
                    ),
                    showError: missingGender,
                    errorText: 'Gender is required',
                  ),
                ],
              ),
            ),
            SizedBox(height: _sectionGap),

            _animatedIn(
              begin: 0.14,
              end: 0.59,
              child: Text('Address', style: _labelStyle),
            ),
            SizedBox(height: 10 * _scale),

            if (isAddressLoading)
              _animatedIn(
                begin: 0.16,
                end: 0.61,
                child: Container(
                  width: double.infinity,
                  padding: EdgeInsets.symmetric(vertical: 18 * _scale),
                  decoration: BoxDecoration(
                    color: kInputFill,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Center(
                    child: SizedBox(
                      width: 22,
                      height: 22,
                      child: CircularProgressIndicator(
                        strokeWidth: 2.4,
                        color: kBrandRed,
                      ),
                    ),
                  ),
                ),
              )
            else if (hasAddressLoadError)
              _animatedIn(
                begin: 0.16,
                end: 0.61,
                child: Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF1F1),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFFFFCACA)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Failed to load address data.',
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: _fieldFontSize,
                          fontWeight: FontWeight.w500,
                          color: Colors.red,
                        ),
                      ),
                      const SizedBox(height: 8),
                      TextButton(
                        onPressed: _loadAddressData,
                        child: const Text(
                          'Retry',
                          style: TextStyle(fontFamily: 'GoogleSans'),
                        ),
                      ),
                    ],
                  ),
                ),
              )
            else ...[
              _animatedIn(
                begin: 0.16,
                end: 0.61,
                child: _DropdownField<String>(
                  value: selectedRegion,
                  hint: 'Select region',
                  items: regions,
                  fontSize: _fieldFontSize,
                  onChanged: (value) {
                    setState(() {
                      selectedRegion = value;
                      selectedProvince = null;
                      selectedMunicipality = null;
                      selectedBarangay = null;
                      barangayController.clear();
                      _barangaySuggestionsVisible = false;
                    });
                  },
                  decoration: _inputDecoration(
                    hintText: 'Select region',
                    prefixIcon: Icon(
                      Icons.public_outlined,
                      color: const Color(0xFF98A2B3),
                      size: _iconSize,
                    ),
                  ),
                  showError: missingRegion,
                  errorText: 'Region is required',
                ),
              ),
              SizedBox(height: _fieldHorizontalGap),
              _animatedIn(
                begin: 0.19,
                end: 0.64,
                child: _DropdownField<String>(
                  value: selectedProvince,
                  hint: 'Select province',
                  items: provinces,
                  fontSize: _fieldFontSize,
                  onChanged: (value) {
                    setState(() {
                      selectedProvince = value;
                      selectedMunicipality = null;
                      selectedBarangay = null;
                      barangayController.clear();
                      _barangaySuggestionsVisible = false;
                    });
                  },
                  decoration: _inputDecoration(
                    hintText: 'Select province',
                    prefixIcon: Icon(
                      Icons.map_outlined,
                      color: const Color(0xFF98A2B3),
                      size: _iconSize,
                    ),
                  ),
                  enabled: selectedRegion != null,
                  showError: missingProvince,
                  errorText: 'Province is required',
                ),
              ),
              SizedBox(height: _fieldHorizontalGap),
              _animatedIn(
                begin: 0.22,
                end: 0.67,
                child: _DropdownField<String>(
                  value: selectedMunicipality,
                  hint: 'Select municipality / city',
                  items: municipalities,
                  fontSize: _fieldFontSize,
                  onChanged: (value) {
                    setState(() {
                      selectedMunicipality = value;
                      selectedBarangay = null;
                      barangayController.clear();
                      _barangaySuggestionsVisible = false;
                    });
                  },
                  decoration: _inputDecoration(
                    hintText: 'Select municipality / city',
                    prefixIcon: Icon(
                      Icons.location_city_outlined,
                      color: const Color(0xFF98A2B3),
                      size: _iconSize,
                    ),
                  ),
                  enabled: selectedProvince != null,
                  showError: missingMunicipality,
                  errorText: 'Municipality is required',
                ),
              ),
              SizedBox(height: _fieldHorizontalGap),
              _animatedIn(
                begin: 0.25,
                end: 0.70,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    TextField(
                      controller: barangayController,
                      focusNode: _barangayFocusNode,
                      enabled: selectedMunicipality != null,
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: _fieldFontSize,
                        color: const Color(0xFF222222),
                      ),
                      onChanged: (value) {
                        setState(() {
                          if (selectedBarangay != null &&
                              selectedBarangay != value.trim()) {
                            selectedBarangay = null;
                          }
                          _barangaySuggestionsVisible =
                              value.trim().isNotEmpty;
                        });
                      },
                      decoration: _inputDecoration(
                        hintText: 'Search barangay',
                        prefixIcon: Icon(
                          Icons.location_on_outlined,
                          color: const Color(0xFF98A2B3),
                          size: _iconSize,
                        ),
                        suffixIcon: barangayController.text.isNotEmpty
                            ? IconButton(
                                icon: const Icon(
                                  Icons.close_rounded,
                                  size: 18,
                                  color: Color(0xFF98A2B3),
                                ),
                                onPressed: () {
                                  setState(() {
                                    barangayController.clear();
                                    selectedBarangay = null;
                                    _barangaySuggestionsVisible = false;
                                    _barangayFocusNode.requestFocus();
                                  });
                                },
                              )
                            : null,
                      ).copyWith(
                        errorText: missingBarangay
                            ? 'Barangay is required'
                            : null,
                      ),
                    ),
                    if (selectedMunicipality != null &&
                        _barangaySuggestionsVisible &&
                        barangayController.text.trim().isNotEmpty &&
                        filteredBarangays.isNotEmpty)
                      Container(
                        width: double.infinity,
                        margin: EdgeInsets.only(top: 6 * _scale),
                        constraints: BoxConstraints(
                          maxHeight: 190 * _scale,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: const Color(0xFFE4E7EC),
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.06),
                              blurRadius: 16,
                              offset: const Offset(0, 6),
                            ),
                          ],
                        ),
                        child: ListView.separated(
                          shrinkWrap: true,
                          padding: EdgeInsets.symmetric(vertical: 4 * _scale),
                          itemCount: filteredBarangays.length,
                          separatorBuilder: (_, _) => const Divider(
                            height: 1,
                            thickness: 0.5,
                            indent: 12,
                            endIndent: 12,
                            color: Color(0xFFF0F0F2),
                          ),
                          itemBuilder: (context, index) {
                            final option = filteredBarangays[index];
                            final isSelected = selectedBarangay == option;
                            return InkWell(
                              key: ValueKey('barangay-suggestion-$option'),
                              onTap: () {
                                setState(() {
                                  barangayController.text = option;
                                  barangayController.selection =
                                      TextSelection.collapsed(
                                    offset: option.length,
                                  );
                                  selectedBarangay = option;
                                  _barangaySuggestionsVisible = false;
                                  _barangayFocusNode.unfocus();
                                });
                              },
                              child: Container(
                                padding: EdgeInsets.symmetric(
                                  horizontal: 14 * _scale,
                                  vertical: 11 * _scale,
                                ),
                                color: isSelected
                                    ? const Color(0xFFFDF0EF)
                                    : Colors.transparent,
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        option,
                                        style: TextStyle(
                                          fontFamily: 'GoogleSans',
                                          fontSize: _fieldFontSize,
                                          fontWeight:
                                              isSelected
                                                  ? FontWeight.w700
                                                  : FontWeight.w500,
                                          color: isSelected
                                              ? kBrandRed
                                              : kTextPrimary,
                                        ),
                                      ),
                                    ),
                                    if (isSelected)
                                      const Icon(
                                        Icons.check_rounded,
                                        size: 16,
                                        color: kBrandRed,
                                      ),
                                  ],
                                ),
                              ),
                            );
                          },
                        ),
                      ),
                    if (selectedMunicipality != null &&
                        _barangaySuggestionsVisible &&
                        barangayController.text.trim().isNotEmpty &&
                        filteredBarangays.isEmpty &&
                        selectedBarangay == null)
                      Container(
                        width: double.infinity,
                        margin: EdgeInsets.only(top: 6 * _scale),
                        padding: EdgeInsets.symmetric(
                          vertical: 12 * _scale,
                          horizontal: 14 * _scale,
                        ),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF7F8FA),
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: Text(
                          'No barangay found for "${barangayController.text.trim()}".',
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: _fieldFontSize,
                            color: const Color(0xFF98A2B3),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ],

            SizedBox(height: _sectionGap),
            _animatedIn(
              begin: 0.30,
              end: 0.72,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Mobile Number', style: _labelStyle),
                  SizedBox(height: 10 * _scale),
                  TextFormField(
                    controller: mobileController,
                    keyboardType: TextInputType.phone,
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      LengthLimitingTextInputFormatter(10),
                    ],
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: _fieldFontSize,
                    ),
                    decoration: _inputDecoration(
                      hintText: '9XX XXX XXXX',
                      prefixIcon: Padding(
                        padding: const EdgeInsets.only(left: 16, right: 8),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.phone_outlined,
                              color: const Color(0xFF98A2B3),
                              size: _iconSize,
                            ),
                            const SizedBox(width: 8),
                            Text(
                              '+63',
                              style: TextStyle(
                                fontFamily: 'GoogleSans',
                                fontSize: _fieldFontSize,
                                color: kTextPrimary,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    validator: (value) {
                      if (!step1Submitted) return null;

                      final v = value?.trim() ?? '';
                      if (v.isEmpty) return 'Mobile number is required';
                      if (v.length != 10 || !v.startsWith('9')) {
                        return 'Enter a valid PH mobile number';
                      }
                      return null;
                    },
                  ),
                ],
              ),
            ),

            SizedBox(height: _sectionGap + 10 * _scale),
            _animatedIn(
              begin: 0.36,
              end: 0.78,
              child: _PrimaryButton(
                text: 'Next',
                onTap: _handleStep1Next,
                height: _buttonHeight,
                fontSize: _buttonFontSize,
              ),
            ),
            SizedBox(height: 14 * _scale),
            _animatedIn(
              begin: 0.40,
              end: 0.82,
              child: _SecondaryButton(
                text: 'Cancel',
                onTap: widget.onCancel ?? () => Navigator.of(context).maybePop(),
                height: _secondaryButtonHeight,
                fontSize: _secondaryFontSize,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _step2View() {
    return SingleChildScrollView(
      key: const ValueKey('step2'),
      padding: EdgeInsets.fromLTRB(
        _horizontalPad,
        8 * _scale,
        _horizontalPad,
        32 * _scale,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(height: 4 * _scale),
          _animatedIn(
            begin: 0.00,
            end: 0.45,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Donor Information', style: _titleStyle),
                SizedBox(height: 8 * _scale),
                Text(
                  'Already a donor? Provide your details to get matched faster.',
                  style: _subtitleStyle,
                ),
              ],
            ),
          ),
          SizedBox(height: _sectionGap + 10 * _scale),

          _animatedIn(
            begin: 0.08,
            end: 0.53,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Blood Type', style: _labelStyle),
                SizedBox(height: 10 * _scale),
                _DropdownField<String>(
                  value: selectedBloodType,
                  hint: 'Select your blood type',
                  items: bloodTypes,
                  fontSize: _fieldFontSize,
                  onChanged: (value) {
                    setState(() => selectedBloodType = value);
                  },
                  decoration: _inputDecoration(
                    hintText: 'Select your blood type',
                    prefixIcon: Icon(
                      Icons.opacity_outlined,
                      color: const Color(0xFF98A2B3),
                      size: _iconSize,
                    ),
                  ),
                ),
              ],
            ),
          ),
          SizedBox(height: _sectionGap),

          _animatedIn(
            begin: 0.16,
            end: 0.61,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Donor Type', style: _labelStyle),
                SizedBox(height: 10 * _scale),
                _DropdownField<String>(
                  value: selectedDonorType,
                  hint: 'Select donor type',
                  items: donorTypes,
                  fontSize: _fieldFontSize,
                  onChanged: (value) {
                    setState(() => selectedDonorType = value);
                  },
                  decoration: _inputDecoration(
                    hintText: 'Select donor type',
                    prefixIcon: Icon(
                      Icons.bloodtype_outlined,
                      color: const Color(0xFF98A2B3),
                      size: _iconSize,
                    ),
                  ),
                ),
              ],
            ),
          ),
          SizedBox(height: _sectionGap),

          _animatedIn(
            begin: 0.24,
            end: 0.69,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Last Donation Date (Optional)', style: _labelStyle),
                SizedBox(height: 10 * _scale),
                _PickerField(
                  text: lastDonationDate == null
                      ? 'mm/dd/yyyy'
                      : formattedLastDonationDate,
                  isPlaceholder: lastDonationDate == null,
                  onTap: _pickDonationDate,
                  fontSize: _fieldFontSize,
                  decoration: _inputDecoration(
                    hintText: 'mm/dd/yyyy',
                    prefixIcon: Icon(
                      Icons.calendar_today_outlined,
                      color: const Color(0xFF98A2B3),
                      size: _iconSize - 2,
                    ),
                  ),
                ),
              ],
            ),
          ),
          SizedBox(height: _sectionGap),

          _animatedIn(
            begin: 0.30,
            end: 0.75,
            child: Container(
              padding: EdgeInsets.symmetric(
                horizontal: 14 * _scale,
                vertical: 14 * _scale,
              ),
              decoration: BoxDecoration(
                color: kFillBlue,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: kBorderBlue),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const CircleAvatar(
                    radius: 13,
                    backgroundColor: Color(0xFF2F80ED),
                    child: Icon(
                      Icons.info_outline,
                      color: Colors.white,
                      size: 16,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      'Not a donor yet? No worries—you can complete this anytime in your profile settings.',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: _fieldFontSize - 1,
                        height: 1.5,
                        color: kTextSecondary,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),

          SizedBox(height: _sectionGap + 10 * _scale),
          _animatedIn(
            begin: 0.38,
            end: 0.82,
            child: _PrimaryButton(
              text: 'Next',
              onTap: _handleStep2Next,
              height: _buttonHeight,
              fontSize: _buttonFontSize,
            ),
          ),
          SizedBox(height: 14 * _scale),
          _animatedIn(
            begin: 0.42,
            end: 0.86,
            child: _SecondaryButton(
              text: 'Skip for Now',
              onTap: _handleSkipForNow,
              height: _secondaryButtonHeight,
              fontSize: _secondaryFontSize,
            ),
          ),
          SizedBox(height: 16 * _scale),
          _animatedIn(
            begin: 0.46,
            end: 0.90,
            child: Center(
              child: TextButton(
                onPressed: () => _goToStep(1),
                child: Text(
                  'Back',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: _secondaryFontSize,
                    fontWeight: FontWeight.w500,
                    color: kTextSecondary,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _step3View() {
    final donorValuePlaceholder = 'Not provided';

    return SingleChildScrollView(
      key: const ValueKey('step3'),
      padding: EdgeInsets.fromLTRB(
        _horizontalPad,
        6 * _scale,
        _horizontalPad,
        28 * _scale,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(height: 2 * _scale),
          _animatedIn(
            begin: 0.00,
            end: 0.45,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Review Your Information', style: _titleStyle),
                SizedBox(height: 6 * _scale),
                Text(
                  'Please confirm that your details are correct.',
                  style: _subtitleStyle,
                ),
              ],
            ),
          ),
          SizedBox(height: _sectionGap + 4 * _scale),

          _animatedIn(
            begin: 0.10,
            end: 0.52,
            child: Text('Personal Information', style: _sectionLabelStyle),
          ),
          SizedBox(height: 10 * _scale),
          _animatedIn(
            begin: 0.16,
            end: 0.58,
            child: _ReviewCard(
              fontScale: _scale,
              children: [
                _ReviewRow(
                  icon: Icons.person_outline,
                  label: 'Name',
                  value: RegistrationService.buildFullName(
                    firstName: firstNameController.text.trim(),
                    lastName: lastNameController.text.trim(),
                    middleName: middleNameController.text.trim(),
                    nameSuffix: selectedNameSuffix ?? '',
                  ),
                  fontScale: _scale,
                ),
                _ReviewRow(
                  icon: Icons.calendar_today_outlined,
                  label: 'DATE OF BIRTH',
                  value: formattedBirthDate,
                  fontScale: _scale,
                ),
                _ReviewRow(
                  icon: Icons.person_2_outlined,
                  label: 'GENDER',
                  value: selectedGender ?? '—',
                  fontScale: _scale,
                ),
                _ReviewRow(
                  icon: Icons.location_on_outlined,
                  label: 'ADDRESS',
                  value: fullAddress,
                  fontScale: _scale,
                ),
                _ReviewRow(
                  icon: Icons.phone_outlined,
                  label: 'MOBILE NUMBER',
                  value: '+63 ${mobileController.text.trim()}',
                  fontScale: _scale,
                ),
              ],
            ),
          ),

          SizedBox(height: _sectionGap + 2 * _scale),
          _animatedIn(
            begin: 0.22,
            end: 0.64,
            child: Text('Donor Information', style: _sectionLabelStyle),
          ),
          SizedBox(height: 10 * _scale),
          _animatedIn(
            begin: 0.28,
            end: 0.70,
            child: _ReviewCard(
              fontScale: _scale,
              children: [
                _ReviewRow(
                  icon: Icons.opacity_outlined,
                  label: 'BLOOD TYPE',
                  value: donorSkipped
                      ? donorValuePlaceholder
                      : (selectedBloodType ?? donorValuePlaceholder),
                  fontScale: _scale,
                ),
                _ReviewRow(
                  icon: Icons.bloodtype_outlined,
                  label: 'DONOR TYPE',
                  value: donorSkipped
                      ? donorValuePlaceholder
                      : (selectedDonorType ?? donorValuePlaceholder),
                  fontScale: _scale,
                ),
                _ReviewRow(
                  icon: Icons.calendar_today_outlined,
                  label: 'LAST DONATION',
                  value: donorSkipped
                      ? donorValuePlaceholder
                      : (lastDonationDate == null
                            ? donorValuePlaceholder
                            : formattedLastDonationDate),
                  fontScale: _scale,
                ),
              ],
            ),
          ),

          SizedBox(height: _sectionGap + 8 * _scale),
          _animatedIn(
            begin: 0.36,
            end: 0.78,
            child: _PrimaryButton(
              text: 'Confirm and Complete Setup',
              onTap: _handleConfirmComplete,
              height: _buttonHeight,
              fontSize: _buttonFontSize,
            ),
          ),
          SizedBox(height: 12 * _scale),
          _animatedIn(
            begin: 0.40,
            end: 0.82,
            child: _SecondaryButton(
              text: 'Edit Information',
              onTap: () => _goToStep(1),
              height: _secondaryButtonHeight,
              fontSize: _secondaryFontSize,
            ),
          ),
        ],
      ),
    );
  }

  Widget _successView() {
    final bool donorSubmitted = !donorSkipped && hasDonorInfo;
    final double heroSize = (128 * _scale).clamp(108.0, 144.0);
    final double heroIconSize = (52 * _scale).clamp(42.0, 58.0);
    final double checkSize = (46 * _scale).clamp(38.0, 52.0);

    return Center(
      child: SingleChildScrollView(
        key: const ValueKey('success'),
        padding: EdgeInsets.symmetric(
          horizontal: _horizontalPad,
          vertical: 24 * _scale,
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            _animatedIn(
              begin: 0.00,
              end: 0.50,
              child: TweenAnimationBuilder<double>(
                duration: const Duration(milliseconds: 450),
                tween: Tween(begin: 0.92, end: 1.0),
                curve: Curves.easeOutBack,
                builder: (context, value, child) {
                  return Transform.scale(scale: value, child: child);
                },
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Container(
                      width: heroSize,
                      height: heroSize,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        gradient: const LinearGradient(
                          colors: [Color(0xFFFF5A67), Color(0xFFE72E4B)],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: kBrandRed.withValues(alpha: 0.18),
                            blurRadius: 28,
                            spreadRadius: 3,
                            offset: const Offset(0, 14),
                          ),
                        ],
                      ),
                      child: Center(
                        child: Icon(
                          Icons.favorite,
                          color: Colors.white,
                          size: heroIconSize,
                        ),
                      ),
                    ),
                    Positioned(
                      right: -2,
                      bottom: 10,
                      child: Container(
                        width: checkSize,
                        height: checkSize,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: Colors.white,
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.10),
                              blurRadius: 10,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: Center(
                          child: CircleAvatar(
                            radius: checkSize * 0.4,
                            backgroundColor: const Color(0xFF16C15D),
                            child: Icon(
                              Icons.check_circle_outline,
                              color: Colors.white,
                              size: checkSize * 0.48,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(height: 32 * _scale),
            _animatedIn(
              begin: 0.14,
              end: 0.60,
              child: Text(
                donorSubmitted
                    ? 'Profile Setup\nCompleted!'
                    : 'Basic Profile\nCompleted!',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: _titleFontSize,
                  fontWeight: FontWeight.w700,
                  color: kTextPrimary,
                  height: 1.25,
                ),
              ),
            ),
            SizedBox(height: 12 * _scale),
            _animatedIn(
              begin: 0.22,
              end: 0.66,
              child: Text(
                donorSubmitted
                    ? 'Your donor information has been successfully submitted and is currently under review.'
                    : 'Your basic profile has been saved.\nYou can add your donor information\nanytime from your profile.',
                textAlign: TextAlign.center,
                style: _subtitleStyle,
              ),
            ),
            SizedBox(height: 24 * _scale),

            _animatedIn(
              begin: 0.30,
              end: 0.74,
              child: Container(
                width: double.infinity,
                padding: EdgeInsets.symmetric(
                  horizontal: 14 * _scale,
                  vertical: 14 * _scale,
                ),
                decoration: BoxDecoration(
                  color: donorSubmitted ? kFillBlue : const Color(0xFFFFF7ED),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                    color: donorSubmitted ? kBorderBlue : const Color(0xFFFFE4D6),
                  ),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    CircleAvatar(
                      radius: 13,
                      backgroundColor: donorSubmitted
                          ? const Color(0xFF2F80ED)
                          : const Color(0xFFD97706),
                      child: const Icon(
                        Icons.info_outline,
                        color: Colors.white,
                        size: 16,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        donorSubmitted
                            ? 'You will be notified once your donor account has been approved.'
                            : 'Your donor profile is incomplete. Complete it anytime to unlock full donor features.',
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: _fieldFontSize - 1,
                          height: 1.4,
                          color: donorSubmitted
                              ? kTextSecondary
                              : const Color(0xFF525252),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),

            SizedBox(height: 28 * _scale),
            _animatedIn(
              begin: 0.38,
              end: 0.82,
              child: _PrimaryButton(
                text: 'Go to Login',
                trailingIcon: Icons.arrow_forward,
                height: _buttonHeight,
                fontSize: _buttonFontSize,
                onTap:
                    widget.onGoToDashboard ??
                    () async {
                      // Read before sign-out; widget.email is set on both the
                      // email and Google paths, Firebase user is the fallback.
                      final email =
                          (widget.email ??
                                  FirebaseAuth.instance.currentUser?.email)
                              ?.trim();
                      final navigator = Navigator.of(context);
                      try {
                        await AuthService.signOut(); // Firebase + UserSession.clear()
                        await GoogleAuthService.signOutGoogle();
                      } catch (e) {
                        debugPrint('Sign-out after registration failed: $e');
                      } finally {
                        navigator.pushAndRemoveUntil(
                          MaterialPageRoute(
                            builder: (_) => LoginScreen(initialEmail: email),
                          ),
                          (route) => false,
                        );
                      }
                    },
              ),
            ),
            if (!donorSubmitted) ...[
              SizedBox(height: 14 * _scale),
              _animatedIn(
                begin: 0.42,
                end: 0.86,
                child: _SecondaryButton(
                  text: 'Complete Donor Profile',
                  height: _secondaryButtonHeight,
                  fontSize: _secondaryFontSize,
                  onTap: () {
                    setState(() {
                      donorSkipped = false;
                      currentStep = 2;
                    });
                    _playFieldAnimation();
                  },
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _CornerRippleCircles extends StatefulWidget {
  final double size;

  static const color = Colors.white;
  static const duration = Duration(milliseconds: 8600);
  static const maxOpacity = 0.16;
  static const ringCount = 3;

  const _CornerRippleCircles({
    this.size = 120,
  });

  @override
  State<_CornerRippleCircles> createState() => _CornerRippleCirclesState();
}

class _CornerRippleCirclesState extends State<_CornerRippleCircles>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(vsync: this, duration: _CornerRippleCircles.duration)
      ..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Widget _ring(double delay) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        final t = (_controller.value + delay) % 1.0;
        final eased = Curves.easeOut.transform(t);
        final size = 18 + (widget.size - 18) * eased;
        final fadeIn = (t / 0.12).clamp(0.0, 1.0);
        final fadeOut = (1.0 - t).clamp(0.0, 1.0);
        final opacity = (fadeIn * fadeOut) * _CornerRippleCircles.maxOpacity;
        return Container(
          width: size,
          height: size,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: _CornerRippleCircles.color.withValues(alpha: opacity),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final gap = 1.0 / _CornerRippleCircles.ringCount;
    return SizedBox(
      width: widget.size,
      height: widget.size,
      child: Stack(
        alignment: Alignment.center,
        children: List.generate(_CornerRippleCircles.ringCount, (i) => _ring(i * gap)),
      ),
    );
  }
}

class _StepIndicator extends StatelessWidget {
  final int currentStep;
  final Color brandColor;
  final bool donorSkipped;
  final double scale;
  final bool isCompact;

  const _StepIndicator({
    required this.currentStep,
    required this.brandColor,
    this.donorSkipped = false,
    this.scale = 1.0,
    this.isCompact = false,
  });

  @override
  Widget build(BuildContext context) {
    String subtitle;
    if (currentStep == 1) {
      subtitle = 'Step 1 of 3: Basic Information';
    } else if (currentStep == 2) {
      subtitle = 'Step 2 of 3: Donor Information';
    } else {
      subtitle = 'Step 3 of 3: Review Information';
    }

    final bool line1Active = currentStep >= 2 || currentStep == 4;
    final bool line2Active = !donorSkipped && (currentStep >= 3 || currentStep == 4);

    final double nodeSize = (28 * scale).clamp(24.0, 30.0);
    final double lineWidth = isCompact
        ? (30 * scale).clamp(24.0, 34.0)
        : (40 * scale).clamp(34.0, 46.0);
    final double subtitleFontSize = (11.5 * scale).clamp(10.5, 12.5);

    return Column(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            _stepNode(1, nodeSize),
            _line(line1Active, lineWidth),
            _stepNode(2, nodeSize),
            _line(line2Active, lineWidth),
            _stepNode(3, nodeSize),
          ],
        ),
        SizedBox(height: 10 * scale),
        Text(
          subtitle,
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: subtitleFontSize,
            color: const Color(0xFF8B90A0),
            fontWeight: FontWeight.w500,
          ),
        ),
      ],
    );
  }

  Widget _line(bool active, double width) {
    return AnimatedContainer(
      duration: const Duration(milliseconds: 320),
      curve: Curves.easeInOut,
      width: width,
      height: 3,
      margin: EdgeInsets.symmetric(horizontal: 10 * scale),
      decoration: BoxDecoration(
        color: active ? brandColor : const Color(0xFFD9DCE3),
        borderRadius: BorderRadius.circular(999),
      ),
    );
  }

  Widget _stepNode(int step, double nodeSize) {
    bool isDone = false;
    bool isActive = false;
    bool isSkipped = false;

    if (step == 1) {
      isDone = currentStep > 1 || currentStep == 4;
      isActive = currentStep == 1;
    } else if (step == 2) {
      if (donorSkipped && currentStep >= 3) {
        isSkipped = true;
      } else {
        isDone = (currentStep > 2 || currentStep == 4) && !donorSkipped;
        isActive = currentStep == 2;
      }
    } else if (step == 3) {
      isDone = currentStep == 4;
      isActive = currentStep == 3;
    }

    late final Color bgColor;
    late final Widget child;
    Border? border;

    final double glyphFontSize = (12 * scale).clamp(10.5, 13.5);
    final double checkIconSize = (15 * scale).clamp(13.0, 17.0);

    if (isSkipped) {
      bgColor = const Color(0xFFF0F2F5);
      border = Border.all(color: const Color(0xFFD0D5DD), width: 2);
      child = Icon(Icons.check, color: const Color(0xFF98A2B3), size: checkIconSize);
    } else if (isDone) {
      bgColor = brandColor;
      child = Icon(Icons.check, color: Colors.white, size: checkIconSize);
    } else if (isActive) {
      bgColor = brandColor;
      child = Text(
        '$step',
        style: TextStyle(
          fontFamily: 'GoogleSans',
          color: Colors.white,
          fontWeight: FontWeight.w700,
          fontSize: glyphFontSize,
        ),
      );
    } else {
      bgColor = const Color(0xFFE0E3E9);
      child = Text(
        '$step',
        style: TextStyle(
          fontFamily: 'GoogleSans',
          color: const Color(0xFF9AA3B2),
          fontWeight: FontWeight.w700,
          fontSize: glyphFontSize,
        ),
      );
    }

    return AnimatedContainer(
      duration: const Duration(milliseconds: 320),
      curve: Curves.easeInOut,
      width: nodeSize,
      height: nodeSize,
      decoration: BoxDecoration(
        color: bgColor,
        shape: BoxShape.circle,
        border: border,
      ),
      child: Center(
        child: AnimatedSwitcher(
          duration: const Duration(milliseconds: 240),
          transitionBuilder: (child, animation) =>
              FadeTransition(opacity: animation, child: child),
          child: SizedBox(
            key: ValueKey('${step}_${currentStep}_$isSkipped'),
            child: child,
          ),
        ),
      ),
    );
  }
}

class _PrimaryButton extends StatelessWidget {
  final String text;
  final VoidCallback onTap;
  final IconData? trailingIcon;
  final double? height;
  final double? fontSize;

  const _PrimaryButton({
    required this.text,
    required this.onTap,
    this.trailingIcon,
    this.height,
    this.fontSize,
  });

  @override
  Widget build(BuildContext context) {
    return AccentGradientButton(
      text: text,
      onPressed: onTap,
      trailingIcon: trailingIcon,
      height: height ?? 56,
      textStyle: TextStyle(
        fontFamily: 'GoogleSans',
        fontSize: fontSize ?? 16,
        fontWeight: FontWeight.w700,
      ),
    );
  }
}

class _SecondaryButton extends StatelessWidget {
  final String text;
  final VoidCallback onTap;
  final double? height;
  final double? fontSize;

  const _SecondaryButton({
    required this.text,
    required this.onTap,
    this.height,
    this.fontSize,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      height: height ?? 56,
      child: ElevatedButton(
        onPressed: onTap,
        style: ElevatedButton.styleFrom(
          backgroundColor: const Color(0xFFE7E7E9),
          foregroundColor: const Color(0xFF6B7280),
          elevation: 0,
          shadowColor: Colors.transparent,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          textStyle: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: fontSize ?? 16,
            fontWeight: FontWeight.w500,
          ),
        ),
        child: Text(text),
      ),
    );
  }
}

class _PickerField extends StatefulWidget {
  final String text;
  final bool isPlaceholder;
  final VoidCallback onTap;
  final InputDecoration decoration;
  final bool showError;
  final String? errorText;
  final double? fontSize;

  const _PickerField({
    required this.text,
    required this.isPlaceholder,
    required this.onTap,
    required this.decoration,
    this.showError = false,
    this.errorText,
    this.fontSize,
  });

  @override
  State<_PickerField> createState() => _PickerFieldState();
}

class _PickerFieldState extends State<_PickerField> {
  double _pressScale = 1.0;

  void _setPressed(bool pressed) {
    setState(() => _pressScale = pressed ? 0.97 : 1.0);
  }

  @override
  Widget build(BuildContext context) {
    final effectiveDecoration = widget.decoration.copyWith(
      errorText: widget.showError ? widget.errorText : null,
    );

    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTapDown: (_) => _setPressed(true),
      onTapUp: (_) => _setPressed(false),
      onTapCancel: () => _setPressed(false),
      onTap: widget.onTap,
      child: AnimatedScale(
        scale: _pressScale,
        duration: const Duration(milliseconds: 110),
        curve: Curves.easeOut,
        child: IgnorePointer(
          child: TextFormField(
            controller: TextEditingController(text: widget.text),
            decoration: effectiveDecoration,
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: widget.fontSize ?? 15,
              color: widget.isPlaceholder
                  ? const Color(0xFF8B90A0)
                  : const Color(0xFF222222),
            ),
          ),
        ),
      ),
    );
  }
}

class _DropdownField<T> extends StatelessWidget {
  final T? value;
  final String hint;
  final List<T> items;
  final ValueChanged<T?> onChanged;
  final InputDecoration decoration;
  final bool enabled;
  final bool showError;
  final String? errorText;
  final double? fontSize;
  final VoidCallback? onClear;

  const _DropdownField({
    required this.value,
    required this.hint,
    required this.items,
    required this.onChanged,
    required this.decoration,
    this.enabled = true,
    this.showError = false,
    this.errorText,
    this.fontSize,
    this.onClear,
  });

  @override
  Widget build(BuildContext context) {
    final effectiveDecoration = decoration.copyWith(
      errorText: showError ? errorText : null,
    );

    final bool showClear = onClear != null && value != null;

    final dropDownField = DropdownButtonFormField<T>(
      initialValue: value,
      isExpanded: true,
      onChanged: enabled ? onChanged : null,
      icon: Padding(
        padding: EdgeInsets.only(right: showClear ? 32 : 0),
        child: const Icon(Icons.keyboard_arrow_down_rounded),
      ),
      style: TextStyle(
        fontFamily: 'GoogleSans',
        fontSize: fontSize ?? 15,
        color: const Color(0xFF222222),
      ),
      decoration: effectiveDecoration,
      hint: Text(
        hint,
        overflow: TextOverflow.ellipsis,
        maxLines: 1,
        style: TextStyle(
          fontFamily: 'GoogleSans',
          color: const Color(0xFF8B90A0),
          fontSize: fontSize ?? 15,
        ),
      ),
      items: items
          .map(
            (item) => DropdownMenuItem<T>(
              value: item,
              child: Text(
                item.toString(),
                overflow: TextOverflow.ellipsis,
                maxLines: 1,
              ),
            ),
          )
          .toList(),
    );

    if (!showClear) {
      return dropDownField;
    }

    return Stack(
      children: [
        dropDownField,
        Positioned(
          right: 4,
          top: 0,
          bottom: 0,
          child: Center(
            child: IconButton(
              icon: const Icon(
                Icons.close_rounded,
                size: 18,
                color: Color(0xFF98A2B3),
              ),
              tooltip: 'Clear selection',
              onPressed: onClear,
            ),
          ),
        ),
      ],
    );
  }
}

class _ReviewCard extends StatelessWidget {
  final List<Widget> children;
  final double fontScale;

  const _ReviewCard({required this.children, this.fontScale = 1.0});

  @override
  Widget build(BuildContext context) {
    final List<Widget> dividedChildren = [];

    for (int i = 0; i < children.length; i++) {
      dividedChildren.add(children[i]);
      if (i < children.length - 1) {
        dividedChildren.add(
          Divider(
            height: 1,
            thickness: 1,
            indent: 14 * fontScale,
            endIndent: 14 * fontScale,
            color: const Color(0xFFF0F0F2),
          ),
        );
      }
    }

    return Container(
      padding: EdgeInsets.symmetric(
        vertical: 6 * fontScale,
        horizontal: 14 * fontScale,
      ),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 14,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      child: Column(children: dividedChildren),
    );
  }
}

class _ReviewRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final double fontScale;

  const _ReviewRow({
    required this.icon,
    required this.label,
    required this.value,
    this.fontScale = 1.0,
  });

  @override
  Widget build(BuildContext context) {
    final double labelFontSize = (12.0 * fontScale).clamp(11.0, 13.0);
    final double valueFontSize = (13.0 * fontScale).clamp(12.0, 14.0);
    final double iconSize = (18.0 * fontScale).clamp(16.0, 20.0);

    return Padding(
      padding: EdgeInsets.symmetric(vertical: 11.5 * fontScale),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SizedBox(width: 2),
          Icon(icon, color: AppColors.accent_color, size: iconSize),
          SizedBox(width: 10 * fontScale),
          Expanded(
            flex: 5,
            child: Padding(
              padding: const EdgeInsets.only(top: 1),
              child: Text(
                label,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: labelFontSize,
                  fontWeight: FontWeight.w700,
                  color: const Color(0xFF333333),
                  letterSpacing: 0.2,
                ),
              ),
            ),
          ),
          Expanded(
            flex: 6,
            child: Text(
              value,
              textAlign: TextAlign.right,
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: valueFontSize,
                fontWeight: FontWeight.w500,
                color: const Color(0xFF444444),
                height: 1.35,
              ),
            ),
          ),
        ],
      ),
    );
  }
}