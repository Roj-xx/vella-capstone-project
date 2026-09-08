import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../core/theme/theme.dart';
import '../services/user_session.dart';
import '../services/api_client.dart';
import '../services/ph_address_service.dart';
import '../services/registration_service.dart';
import '../widgets/profile/donor_status.dart';

class EditProfileScreen extends StatefulWidget {
  final bool isCorrection;
  final String? correctionRemarks;

  const EditProfileScreen({
    super.key,
    this.isCorrection = false,
    this.correctionRemarks,
  });

  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<EditProfileScreen>
    with SingleTickerProviderStateMixin {
  late VellaUser _user;

  // Controllers
  final _firstNameController = TextEditingController();
  final _lastNameController = TextEditingController();
  final _middleNameController = TextEditingController();
  final _dobController = TextEditingController();
  final _mobileController = TextEditingController();
  final _lastDonationController = TextEditingController();

  // Dropdowns and Selectors
  String _selectedGender = 'Female';
  String _selectedBloodType = 'B+';
  String _selectedDonorType = 'Regular';
  String _profileImageUrl = '';
  bool _isUploadingImage = false;

  // Cascading Address Values & DB
  Map<String, dynamic>? _addressDb;
  bool _isAddressDbLoaded = false;

  String? _selectedRegion;
  String? _selectedProvince;
  String? _selectedCity;
  String? _selectedBarangay;

  List<String> _regions = [];
  List<String> _provinces = [];
  List<String> _cities = [];
  List<String> _barangays = [];

  final List<String> _genders = ['Female', 'Male', 'Other'];
  final List<String> _bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];
  final List<String> _donorTypes = ['Regular', 'Occasional', 'First Time'];

  // Animations
  late AnimationController _animController;
  late Animation<Offset> _headerSlideDown;
  late Animation<double> _headerFade;
  late List<Animation<double>> _fadeAnimations;
  late List<Animation<Offset>> _slideAnimations;

  String? _nameError;
  String? _dobError;
  String? _mobileError;

  int _correctionStep = 0;

  @override
  void initState() {
    super.initState();
    _loadStoredUserData();
    _initAddressDataAsync();
    _setupIntroAnimations();
  }

  void _loadStoredUserData() {
    final session = UserSession();
    _user = session.currentUser!;

    _firstNameController.text = _user.firstName;
    _middleNameController.text = _user.middleName;
    _lastNameController.text = _user.lastName;
    _dobController.text = _toDisplayDate(_user.birthdate);
    _mobileController.text = _user.mobileNumber;
    _lastDonationController.text = _toDisplayDate(_user.lastDonationDate);
    // Ang backend gender ay `prefer_not_to_say`; ipinapakita bilang
    // 'Other' sa dropdown, at ibabalik bilang `prefer_not_to_say` sa save.
    _selectedGender = _user.gender.trim().toLowerCase() == 'prefer_not_to_say'
        ? 'Other'
        : _user.gender;
    // Huwag i-pre-populate ang donor details (blood type / donor type)
    // kapag wala pang talagang napiling value (empty o 'not_available').
    // Mananatili silang walang laman hanggang kusang pipiliin ng user na
    // kumpletuhin ang donor details — para hindi mapipilitang mag-submit
    // ng donor application sa tuwing mag-e-edit lang ng personal info.
    final storedBloodType = _user.bloodType.trim();
    final hasStoredBlood =
        storedBloodType.isNotEmpty && storedBloodType != 'not_available';
    _selectedBloodType =
        hasStoredBlood ? displayBloodType(storedBloodType) : '';

    final storedDonorType = _user.donorType.trim();
    _selectedDonorType = storedDonorType.isNotEmpty ? storedDonorType : '';
    _profileImageUrl = _user.imageUrl;
  }

  /// Kino-convert ang `YYYY-MM-DD` (ISO, galing sa API) papunta sa
  /// `MM/DD/YYYY` na format ng date pickers ng app. Binabalik lang ang
  /// value kung hindi ito ISO.
  static String _toDisplayDate(String value) {
    final m = RegExp(r'^(\d{4})-(\d{2})-(\d{2})$').firstMatch(value.trim());
    if (m != null) return '${m.group(2)}/${m.group(3)}/${m.group(1)}';
    return value;
  }

  /// Hanapin ang pinaka-tugmang item mula sa listahan para sa naka-save na
  /// value ng user (exact match muna, saka contains — para sa slight
  /// difference sa spelling). Wala kung walang tugma.
  static String? _bestMatch(List<String> items, String value) {
    final target = value.trim().toLowerCase();
    if (target.isEmpty) return null;

    for (final item in items) {
      if (item.trim().toLowerCase() == target) return item;
    }

    for (final item in items) {
      if (item.toLowerCase().contains(target)) return item;
    }

    return null;
  }

  /// Pini-pre-select ang address dropdowns mula sa nakaimbak na structured
  /// address ng user (region/province/municipality/barangay), kung may
  /// tugma sa address DB. Kapag walang tugma, iniiwang null para
  /// pipiliin mismo ng user — hindi basta pinapalit ang address nila.
  void _applyStoredAddress() {
    setState(() {
      _selectedRegion = _bestMatch(_regions, _user.region);

      if (_addressDb != null && _selectedRegion != null) {
        _provinces = PhAddressService.getProvinces(_addressDb!, _selectedRegion);
      }
      _selectedProvince = _bestMatch(_provinces, _user.province);

      if (_addressDb != null &&
          _selectedRegion != null &&
          _selectedProvince != null) {
        _cities = PhAddressService.getMunicipalities(
          _addressDb!,
          _selectedRegion,
          _selectedProvince,
        );
      }
      _selectedCity = _bestMatch(_cities, _user.municipality);

      if (_addressDb != null &&
          _selectedRegion != null &&
          _selectedProvince != null &&
          _selectedCity != null) {
        _barangays = PhAddressService.getBarangays(
          _addressDb!,
          _selectedRegion,
          _selectedProvince,
          _selectedCity,
        );
      }
      _selectedBarangay = _bestMatch(_barangays, _user.barangay);
    });
  }

  Future<void> _initAddressDataAsync() async {
    try {
      final rawDb = await PhAddressService.loadAddresses();

      setState(() {
        _addressDb = rawDb;
        _regions = PhAddressService.getRegions(_addressDb!);
        _provinces = [];
        _cities = [];
        _barangays = [];
        _isAddressDbLoaded = true;
      });

      _applyStoredAddress();
    } catch (e) {
      // Kapag hindi ma-load ang address DB (hal. offline/dev), may fallback
      // na static list para maipakita pa rin ang form — pero hindi ito
      // basta agad itatalaga sa address ng user.
      setState(() {
        _regions = ['Region IV-B (MIMAROPA)', 'National Capital Region (NCR)', 'Region IV-A (CALABARZON)'];
        _provinces = ['Marinduque', 'Romblon', 'Occidental Mindoro'];
        _cities = ['Mogpog', 'Boac (Capital)', 'Gasan'];
        _barangays = ['Laon', 'Nangka', 'Janagdong'];
        _isAddressDbLoaded = true;
      });

      _applyStoredAddress();
    }
  }

  void _loadProvinces() {
    if (_addressDb == null || _selectedRegion == null) return;
    try {
      final list = PhAddressService.getProvinces(_addressDb!, _selectedRegion);
      setState(() {
        _provinces = list;
        _selectedProvince = _provinces.any((p) => p.toLowerCase().contains('marinduque'))
            ? _provinces.firstWhere((p) => p.toLowerCase().contains('marinduque'))
            : (_provinces.isNotEmpty ? _provinces.first : null);
      });
      _loadCities();
    } catch (_) {}
  }

  void _loadCities() {
    if (_addressDb == null || _selectedRegion == null || _selectedProvince == null) return;
    try {
      final list = PhAddressService.getMunicipalities(_addressDb!, _selectedRegion, _selectedProvince);
      setState(() {
        _cities = list;
        _selectedCity = _cities.any((c) => c.toLowerCase().contains('mogpog'))
            ? _cities.firstWhere((c) => c.toLowerCase().contains('mogpog'))
            : (_cities.isNotEmpty ? _cities.first : null);
      });
      _loadBarangays();
    } catch (_) {}
  }

  void _loadBarangays() {
    if (_addressDb == null || _selectedRegion == null || _selectedProvince == null || _selectedCity == null) return;
    try {
      final list = PhAddressService.getBarangays(_addressDb!, _selectedRegion, _selectedProvince, _selectedCity);
      setState(() {
        _barangays = list;
        _selectedBarangay = _barangays.any((b) => b.toLowerCase().contains('laon'))
            ? _barangays.firstWhere((b) => b.toLowerCase().contains('laon'))
            : (_barangays.isNotEmpty ? _barangays.first : null);
      });
    } catch (_) {}
  }

  void _setupIntroAnimations() {
    _animController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1000),
    );

    _headerSlideDown = Tween<Offset>(
      begin: const Offset(0.0, -0.25),
      end: Offset.zero,
    ).animate(CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.0, 0.55, curve: Curves.easeOutCubic),
    ));

    _headerFade = Tween<double>(begin: 0.0, end: 1.0).animate(CurvedAnimation(
      parent: _animController,
      curve: const Interval(0.0, 0.45, curve: Curves.easeIn),
    ));

    _fadeAnimations = List.generate(4, (index) {
      double start = 0.30 + (index * 0.12);
      double end = (start + 0.40).clamp(0.0, 1.0);
      return CurvedAnimation(
        parent: _animController,
        curve: Interval(start, end, curve: Curves.easeOut),
      );
    });

    _slideAnimations = List.generate(4, (index) {
      double start = 0.30 + (index * 0.12);
      double end = (start + 0.40).clamp(0.0, 1.0);
      return Tween<Offset>(
        begin: const Offset(0.0, 0.15),
        end: Offset.zero,
      ).animate(CurvedAnimation(
        parent: _animController,
        curve: Interval(start, end, curve: Curves.easeOutCubic),
      ));
    });

    _animController.forward();
  }

  @override
  void dispose() {
    _firstNameController.dispose();
    _lastNameController.dispose();
    _middleNameController.dispose();
    _dobController.dispose();
    _mobileController.dispose();
    _lastDonationController.dispose();
    _animController.dispose();
    super.dispose();
  }

  Future<void> _selectDateOfBirth() async {
    DateTime initialDate = DateTime(2005, 5, 23);
    if (_dobController.text.isNotEmpty) {
      try {
        final parts = _dobController.text.split('/');
        if (parts.length == 3) {
          initialDate = DateTime(
            int.parse(parts[2]),
            int.parse(parts[0]),
            int.parse(parts[1]),
          );
        }
      } catch (_) {}
    }

    final DateTime? picked = await showDatePicker(
      context: context,
      initialDate: initialDate,
      firstDate: DateTime(1940),
      lastDate: DateTime.now(),
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: AppColors.accent_color,
              onPrimary: Colors.white,
              onSurface: Color(0xFF101828),
            ),
          ),
          child: child!,
        );
      },
    );

    if (picked != null) {
      setState(() {
        final String month = picked.month.toString().padLeft(2, '0');
        final String day = picked.day.toString().padLeft(2, '0');
        final String year = picked.year.toString();
        _dobController.text = '$month/$day/$year';
        _dobError = null;
      });
    }
  }

  Future<void> _selectLastDonationDate() async {
    DateTime initialDate = DateTime.now();
    if (_lastDonationController.text.isNotEmpty) {
      try {
        final parts = _lastDonationController.text.split('/');
        if (parts.length == 3) {
          initialDate = DateTime(
            int.parse(parts[2]),
            int.parse(parts[0]),
            int.parse(parts[1]),
          );
        }
      } catch (_) {}
    }

    final DateTime? picked = await showDatePicker(
      context: context,
      initialDate: initialDate,
      firstDate: DateTime(2000),
      lastDate: DateTime.now(),
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: AppColors.accent_color,
              onPrimary: Colors.white,
              onSurface: Color(0xFF101828),
            ),
          ),
          child: child!,
        );
      },
    );

    if (picked != null) {
      setState(() {
        final String month = picked.month.toString().padLeft(2, '0');
        final String day = picked.day.toString().padLeft(2, '0');
        final String year = picked.year.toString();
        _lastDonationController.text = '$month/$day/$year';
      });
    }
  }

  /// Pumili ng larawan (gallery o camera) at i-upload ito sa Cloudinary via
  /// ang existing backend endpoint. Siniset ang `_profileImageUrl` sa
  /// naibalik na Cloudinary URL para maipakita agad sa header.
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
      // Hindi lahat ng environment (hal. web browser) sumusuporta sa
      // camera — mag-fallback sa gallery kung nag-fail ang source.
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

    const int maxBytes = 5 * 1024 * 1024;
    if (bytes.length > maxBytes) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(const SnackBar(
          backgroundColor: Colors.white,
          behavior: SnackBarBehavior.floating,
          elevation: 4,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.all(Radius.circular(14)),
          ),
          content: Row(
            children: [
              Icon(Icons.error_outline_rounded, color: Color(0xFFD92D20), size: 18),
              SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Profile picture must be 5MB or smaller.',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 13,
                    fontWeight: FontWeight.w500,
                    color: Color(0xFF101828),
                  ),
                ),
              ),
            ],
          ),
        ));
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
      final dynamic profile =
          (data is Map && data['profile'] is Map) ? data['profile'] : null;
      final String? url =
          (profile is Map) ? profile['profileImage'] as String? : null;

      if (url == null || url.isEmpty) {
        throw Exception('Upload succeeded but no image URL was returned.');
      }

      if (!mounted) return;
      setState(() {
        _profileImageUrl = url;
        _isUploadingImage = false;
      });

      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(const SnackBar(
          backgroundColor: Colors.white,
          behavior: SnackBarBehavior.floating,
          elevation: 4,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.all(Radius.circular(14)),
          ),
          content: Row(
            children: [
              Icon(Icons.check_circle_rounded, color: Colors.green, size: 18),
              SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Profile picture updated!',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 13,
                    fontWeight: FontWeight.w500,
                    color: Color(0xFF101828),
                  ),
                ),
              ),
            ],
          ),
        ));
    } catch (error) {
      if (!mounted) return;
      setState(() => _isUploadingImage = false);

      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(
          backgroundColor: Colors.white,
          behavior: SnackBarBehavior.floating,
          elevation: 4,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.all(Radius.circular(14)),
          ),
          content: Row(
            children: [
              const Icon(Icons.error_outline_rounded, color: Color(0xFFD92D20), size: 18),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Failed to update profile picture: '
                  '${error.toString().replaceFirst('Exception: ', '')}',
                  style: const TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 13,
                    fontWeight: FontWeight.w500,
                    color: Color(0xFF101828),
                  ),
                ),
              ),
            ],
          ),
        ));
    }
  }

  void _onChangeProfilePictureSheet() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      barrierColor: Colors.black.withValues(alpha: 0.4),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (context) {
        return BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 5, sigmaY: 5),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 44,
                    height: 5,
                    decoration: BoxDecoration(
                      color: const Color(0xFFE4E7EC),
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                ),
                const SizedBox(height: 24),
                const Text(
                  'Change Profile Picture',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF101828),
                  ),
                ),
                const SizedBox(height: 6),
                const Text(
                  "Choose how you'd like to update your profile photo.",
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 13,
                    color: Color(0xFF667085),
                  ),
                ),
                const SizedBox(height: 28),
                _buildSheetOption(
                  icon: Icons.photo_library_outlined,
                  text: 'Choose from library',
                  onTap: () {
                    Navigator.pop(context);
                    _pickAndUploadProfileImage(ImageSource.gallery);
                  },
                ),
                const SizedBox(height: 10),
                _buildSheetOption(
                  icon: Icons.add_a_photo_outlined,
                  text: 'Take photo',
                  onTap: () {
                    Navigator.pop(context);
                    _pickAndUploadProfileImage(ImageSource.camera);
                  },
                ),
                const SizedBox(height: 10),
                _buildSheetOption(
                  icon: Icons.delete_outline_rounded,
                  text: 'Remove current picture',
                  textColor: const Color(0xFFD92D20),
                  onTap: () {
                    Navigator.pop(context);
                    setState(() {
                      _profileImageUrl = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200';
                    });
                  },
                ),
                const SizedBox(height: 20),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildSheetOption({
    required IconData icon,
    required String text,
    required VoidCallback onTap,
    Color textColor = const Color(0xFF344054),
  }) {
    return Container(
      height: 48,
      decoration: BoxDecoration(
        color: const Color(0xFFF9FAFB),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFEAECF0)),
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(12),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(12),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                Icon(icon, color: textColor == const Color(0xFFD92D20) ? textColor : const Color(0xFF475467), size: 18),
                const SizedBox(width: 12),
                Text(
                  text,
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: textColor,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  String get _combinedAddress =>
      '${_selectedBarangay ?? 'Laon'}, ${_selectedCity ?? 'Mogpog'}, ${_selectedProvince ?? 'Marinduque'}';

  bool _validateForm() {
    String? nameError;
    String? dobError;
    String? mobileError;
    String? addressError;

    if (_firstNameController.text.trim().isEmpty ||
        _lastNameController.text.trim().isEmpty) {
      nameError = 'First and last name are required.';
    }
    if (_dobController.text.trim().isEmpty) dobError = 'Date of birth is required.';

    final mobile = _mobileController.text.trim();
    if (mobile.isEmpty) {
      mobileError = 'Mobile number is required.';
    } else if (!RegExp(r'^09\d{9}$')
        .hasMatch(RegistrationService.normalizeMobileNumber(mobile))) {
      mobileError = 'Enter a valid mobile number (e.g. 09171234567).';
    }

    if (!_isAddressDbLoaded ||
        _selectedRegion == null ||
        _selectedProvince == null ||
        _selectedCity == null ||
        _selectedBarangay == null) {
      addressError = 'Please complete your address.';
    }

    setState(() {
      _nameError = nameError;
      _dobError = dobError;
      _mobileError = mobileError;
    });

    return nameError == null &&
        dobError == null &&
        mobileError == null &&
        addressError == null;
  }

  /// Pwede bang i-edit ng user ang kanyang donor details (blood type,
  /// donor type, last donation)?
  ///
  /// Hindi na basta pwede ito para sa verified o suspended na donor —
  /// tinatanggihan ng backend ang update ng donor doc ("Donor profile
  /// can no longer be edited."). Sa mga ito, ang personal info lang ang
  /// nai-save.
  bool get _canEditDonor {
    switch (UserSession().donorStatus) {
      case DonorStatus.pendingVerification:
      case DonorStatus.incompleteProfile:
      case DonorStatus.rejected:
        return true;
      default:
        return false;
    }
  }

  Future<bool> _persistProfile() async {
    final profilePayload = RegistrationService.buildProfilePayload(
      firstName: _firstNameController.text,
      lastName: _lastNameController.text,
      middleName: _middleNameController.text,
      dateOfBirth: RegistrationService.toApiDate(_dobController.text),
      gender: _selectedGender,
      mobileNumber: _mobileController.text,
      region: _selectedRegion ?? '',
      province: _selectedProvince ?? '',
      municipality: _selectedCity ?? '',
      barangay: _selectedBarangay ?? '',
    );

    await RegistrationService.createOrUpdateUserProfile(profilePayload);

    if (!_canEditDonor) return false;

    final donorPayload = RegistrationService.buildDonorPayload(
      bloodType: normalizeBloodTypeToApi(_selectedBloodType),
      donorType: _selectedDonorType,
      lastDonationDate: RegistrationService.toApiDate(
        _lastDonationController.text,
      ),
    );

    if (donorPayload.isEmpty) return false;

    await RegistrationService.submitOrUpdateDonorProfile(donorPayload);
    return true;
  }

  void _showSaveError(Object error) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          backgroundColor: Colors.white,
          behavior: SnackBarBehavior.floating,
          elevation: 4,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
            side: BorderSide(color: Colors.black.withValues(alpha: 0.06)),
          ),
          content: Row(
            children: [
              Icon(
                Icons.error_outline_rounded,
                color: AppColors.error,
                size: 18,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Unable to save changes: '
                  '${error.toString().replaceFirst('Exception: ', '')}',
                  style: const TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 13,
                    fontWeight: FontWeight.w500,
                    color: Color(0xFF101828),
                  ),
                ),
              ),
            ],
          ),
        ),
      );
  }

  Future<void> _onSaveChanges() async {
    if (!_validateForm()) return;

    var donorSubmitted = false;

    try {
      donorSubmitted = await _persistProfile();
    } catch (error) {
      if (!mounted) return;
      _showSaveError(error);
      return;
    }

    if (!mounted) return;

    final canEditDonor = _canEditDonor;
    UserSession().saveUser(
      firstName: _firstNameController.text,
      lastName: _lastNameController.text,
      middleName: _middleNameController.text,
      name: RegistrationService.buildFullName(
        firstName: _firstNameController.text.trim(),
        lastName: _lastNameController.text.trim(),
        middleName: _middleNameController.text.trim(),
      ),
      bloodType: canEditDonor
          ? normalizeBloodTypeToApi(_selectedBloodType)
          : _user.bloodType,
      birthdate: _toDisplayDate(_dobController.text),
      gender: _selectedGender,
      mobileNumber: _mobileController.text,
      address: _combinedAddress,
      donorType: canEditDonor ? _selectedDonorType : _user.donorType,
      lastDonationDate: canEditDonor
          ? _toDisplayDate(_lastDonationController.text)
          : _user.lastDonationDate,
      imageUrl: _profileImageUrl,
      region: _selectedRegion ?? _user.region,
      province: _selectedProvince ?? _user.province,
      municipality: _selectedCity ?? _user.municipality,
      barangay: _selectedBarangay ?? _user.barangay,
    );

    if (donorSubmitted) {
      UserSession().donorStatus = DonorStatus.pendingVerification;
    }

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: Colors.white,
        behavior: SnackBarBehavior.floating,
        elevation: 4,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: BorderSide(color: Colors.black.withValues(alpha: 0.06)),
        ),
        content: const Row(
          children: [
            Icon(Icons.check_circle_rounded, color: AppColors.success, size: 18),
            SizedBox(width: 10),
            Text(
              'Profile changes saved successfully!',
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 13,
                fontWeight: FontWeight.bold,
                color: Color(0xFF101828),
              ),
            ),
          ],
        ),
      ),
    );

    Navigator.pop(context);
  }

  void _onProceedToReview() {
    if (!_validateForm()) return;
    FocusScope.of(context).unfocus();
    setState(() => _correctionStep = 1);

    // Re-trigger slide down at slide up animations para sa Review Step
    _animController.reset();
    _animController.forward();
  }

  void _onBackToForm() {
    setState(() => _correctionStep = 0);

    // Re-trigger slide down at slide up animations kapag babalik sa Edit Form
    _animController.reset();
    _animController.forward();
  }

  void _onConfirmAndResubmit() {
    showGeneralDialog<void>(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'Resubmit Application',
      barrierColor: const Color(0x59000000),
      transitionDuration: const Duration(milliseconds: 220),
      pageBuilder: (dialogContext, animation, secondaryAnimation) {
        return BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 6, sigmaY: 6),
          child: Center(
            child: Dialog(
              insetPadding: const EdgeInsets.symmetric(horizontal: 28),
              backgroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 20, 20, 18),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Resubmit Application?',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF101828),
                      ),
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Your updated information will be submitted for review again.',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: 12.5,
                        height: 1.45,
                        color: Color(0xFF667085),
                      ),
                    ),
                    const SizedBox(height: 18),
                    Row(
                      children: [
                        Expanded(
                          child: SizedBox(
                            height: 42,
                            child: TextButton(
                              onPressed: () => Navigator.pop(dialogContext),
                              style: TextButton.styleFrom(
                                backgroundColor: const Color(0xFFF2F4F7),
                                foregroundColor: const Color(0xFF475467),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(12),
                                ),
                              ),
                              child: const Text(
                                'Cancel',
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: 13,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: SizedBox(
                            height: 42,
                            child: Container(
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(12),
                                gradient: AppColors.accentLinearGradient,
                              ),
                              child: ElevatedButton(
                                onPressed: () {
                                  Navigator.pop(dialogContext);
                                  _saveAndShowSuccess();
                                },
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: Colors.transparent,
                                  shadowColor: Colors.transparent,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  elevation: 0,
                                ),
                                child: const Text(
                                  'Resubmit',
                                  style: TextStyle(
                                    fontFamily: 'GoogleSans',
                                    fontSize: 13,
                                    color: Colors.white,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
      transitionBuilder: (context, animation, secondaryAnimation, child) {
        return FadeTransition(
          opacity: CurvedAnimation(parent: animation, curve: Curves.easeOut),
          child: ScaleTransition(
            scale: Tween<double>(begin: 0.95, end: 1.0).animate(
              CurvedAnimation(parent: animation, curve: Curves.easeOutCubic),
            ),
            child: child,
          ),
        );
      },
    );
  }

  Future<void> _saveAndShowSuccess() async {
    var donorSubmitted = false;

    try {
      donorSubmitted = await _persistProfile();
    } catch (error) {
      if (!mounted) return;
      _showSaveError(error);
      return;
    }

    if (!mounted) return;

    final canEditDonor = _canEditDonor;
    UserSession().saveUser(
      firstName: _firstNameController.text,
      lastName: _lastNameController.text,
      middleName: _middleNameController.text,
      name: RegistrationService.buildFullName(
        firstName: _firstNameController.text.trim(),
        lastName: _lastNameController.text.trim(),
        middleName: _middleNameController.text.trim(),
      ),
      bloodType: canEditDonor
          ? normalizeBloodTypeToApi(_selectedBloodType)
          : _user.bloodType,
      birthdate: _toDisplayDate(_dobController.text),
      gender: _selectedGender,
      mobileNumber: _mobileController.text,
      address: _combinedAddress,
      donorType: canEditDonor ? _selectedDonorType : _user.donorType,
      lastDonationDate: canEditDonor
          ? _toDisplayDate(_lastDonationController.text)
          : _user.lastDonationDate,
      imageUrl: _profileImageUrl,
      region: _selectedRegion ?? _user.region,
      province: _selectedProvince ?? _user.province,
      municipality: _selectedCity ?? _user.municipality,
      barangay: _selectedBarangay ?? _user.barangay,
    );

    if (donorSubmitted) {
      UserSession().donorStatus = DonorStatus.pendingVerification;
    }

    _showResubmittedSheet();
  }

  void _showResubmittedSheet() {
    showGeneralDialog<void>(
      context: context,
      barrierDismissible: false,
      barrierLabel: 'Application Resubmitted',
      barrierColor: const Color(0x59000000),
      transitionDuration: const Duration(milliseconds: 220),
      pageBuilder: (dialogContext, animation, secondaryAnimation) {
        return BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 6, sigmaY: 6),
          child: Align(
            alignment: Alignment.bottomCenter,
            child: Material(
              color: Colors.white,
              borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
              child: SafeArea(
                top: false,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Center(
                        child: Container(
                          width: 40,
                          height: 4,
                          decoration: BoxDecoration(
                            color: AppColors.divider,
                            borderRadius: BorderRadius.circular(4),
                          ),
                        ),
                      ),
                      const SizedBox(height: 18),
                      Container(
                        width: 64,
                        height: 64,
                        decoration: const BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: AppColors.accentLinearGradient,
                        ),
                        child: const Icon(
                          Icons.check_rounded,
                          color: Colors.white,
                          size: 32,
                        ),
                      ),
                      const SizedBox(height: 16),
                      const Text(
                        'Application Resubmitted',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: 17,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF101828),
                        ),
                      ),
                      const SizedBox(height: 6),
                      const Text(
                        "Your updated information has been submitted successfully and is now pending verification.",
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontFamily: 'GoogleSans',
                          fontSize: 12,
                          height: 1.45,
                          color: Color(0xFF667085),
                        ),
                      ),
                      const SizedBox(height: 18),
                      SizedBox(
                        width: double.infinity,
                        height: 44,
                        child: Container(
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(12),
                            gradient: AppColors.accentLinearGradient,
                          ),
                          child: ElevatedButton(
                            onPressed: () {
                              Navigator.pop(dialogContext);
                              Navigator.pop(context);
                            },
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.transparent,
                              shadowColor: Colors.transparent,
                              foregroundColor: Colors.white,
                              elevation: 0,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                            child: const Text(
                              'Done',
                              style: TextStyle(
                                fontFamily: 'GoogleSans',
                                fontSize: 13.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        );
      },
      transitionBuilder: (context, animation, secondaryAnimation, child) {
        final slide = Tween<Offset>(
          begin: const Offset(0, 1),
          end: Offset.zero,
        ).animate(CurvedAnimation(parent: animation, curve: Curves.easeOutCubic));
        return FadeTransition(
          opacity: CurvedAnimation(parent: animation, curve: Curves.easeOut),
          child: SlideTransition(position: slide, child: child),
        );
      },
    );
  }

  // --- HELPER UI BUILDERS ---

  Widget _buildCorrectionBanner() {
    final String message = (widget.correctionRemarks != null &&
            widget.correctionRemarks!.trim().isNotEmpty)
        ? widget.correctionRemarks!.trim()
        : 'Please review and correct the highlighted information below, then resubmit your application for review.';

    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFFFEF3D6),
        border: Border.all(color: const Color(0xFFFCE49B)),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.warning_amber_rounded, color: Color(0xFFD9A404), size: 18),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Correction Required',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF92610A),
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  message,
                  style: const TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 11.5,
                    height: 1.4,
                    color: Color(0xFFB98221),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _reviewRow({
    required IconData icon,
    required String label,
    required String value,
    bool showDivider = true,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 8),
      decoration: BoxDecoration(
        border: showDivider
            ? const Border(
                bottom: BorderSide(
                  color: Color(0xFFF2F4F7),
                  width: 1,
                ),
              )
            : null,
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: AppColors.accent_color, size: 15),
          const SizedBox(width: 10),
          Expanded(
            flex: 5,
            child: Padding(
              padding: const EdgeInsets.only(top: 1),
              child: Text(
                label,
                style: const TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF475467),
                  letterSpacing: 0.2,
                ),
              ),
            ),
          ),
          Expanded(
            flex: 6,
            child: Text(
              value.isEmpty ? '—' : value,
              textAlign: TextAlign.right,
              style: const TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 12,
                fontWeight: FontWeight.w500,
                color: Color(0xFF101828),
                height: 1.35,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildInputField({
    required String label,
    required TextEditingController controller,
    required IconData icon,
    required double fontSize,
    TextInputType keyboardType = TextInputType.text,
    String? hint,
    String? errorText,
    ValueChanged<String>? onChanged,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: fontSize,
            fontWeight: FontWeight.w600,
            color: const Color(0xFF344054),
          ),
        ),
        const SizedBox(height: 6),
        TextField(
          controller: controller,
          keyboardType: keyboardType,
          onChanged: onChanged,
          style: TextStyle(fontFamily: 'GoogleSans', fontSize: fontSize, color: const Color(0xFF1D2939)),
          decoration: InputDecoration(
            isDense: true,
            hintText: hint,
            errorText: errorText,
            prefixIcon: Icon(icon, color: const Color(0xFF667085), size: 18),
            filled: true,
            fillColor: const Color(0xFFF9FAFB),
            contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: Color(0xFFD0D5DD)),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: Color(0xFFEAECF0)),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: AppColors.accent_color, width: 1.5),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildCalendarField({
    required String label,
    required TextEditingController controller,
    required VoidCallback onTap,
    required double fontSize,
    IconData icon = Icons.calendar_today_outlined,
    String? hint,
    String? errorText,
    bool enabled = true,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: fontSize,
            fontWeight: FontWeight.w600,
            color: const Color(0xFF344054),
          ),
        ),
        const SizedBox(height: 6),
        GestureDetector(
          onTap: enabled ? onTap : null,
          child: AbsorbPointer(
            child: TextField(
              controller: controller,
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: fontSize,
                color: enabled
                    ? const Color(0xFF1D2939)
                    : const Color(0xFF98A2B3),
              ),
              decoration: InputDecoration(
                isDense: true,
                hintText: hint,
                errorText: errorText,
                prefixIcon: Icon(
                  enabled ? icon : Icons.lock_outline_rounded,
                  color: const Color(0xFF667085),
                  size: 18,
                ),
                filled: true,
                fillColor: enabled
                    ? const Color(0xFFF9FAFB)
                    : const Color(0xFFF2F4F7),
                contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                  borderSide: const BorderSide(color: Color(0xFFD0D5DD)),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                  borderSide: const BorderSide(color: Color(0xFFEAECF0)),
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                  borderSide: const BorderSide(color: AppColors.accent_color, width: 1.5),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildDropdownField({
    required String label,
    required String value,
    required List<String> items,
    required IconData icon,
    required double fontSize,
    ValueChanged<String?>? onChanged,
  }) {
    final selectedValue = items.cast<String?>().firstWhere(
      (item) => item?.toLowerCase() == value.trim().toLowerCase(),
      orElse: () => null,
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: fontSize,
            fontWeight: FontWeight.w600,
            color: const Color(0xFF344054),
          ),
        ),
        const SizedBox(height: 6),
        DropdownButtonFormField<String>(
          isExpanded: true,
          initialValue: selectedValue,
          icon: const Icon(Icons.keyboard_arrow_down_rounded, color: Color(0xFF667085)),
          style: TextStyle(fontFamily: 'GoogleSans', fontSize: fontSize, color: const Color(0xFF1D2939)),
          decoration: InputDecoration(
            isDense: true,
            prefixIcon: Icon(icon, color: const Color(0xFF667085), size: 18),
            filled: true,
            fillColor: const Color(0xFFF9FAFB),
            contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: Color(0xFFD0D5DD)),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: Color(0xFFEAECF0)),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: AppColors.accent_color, width: 1.5),
            ),
          ),
          items: items.map((String item) {
            return DropdownMenuItem<String>(
              value: item,
              child: Text(item, overflow: TextOverflow.ellipsis),
            );
          }).toList(),
          onChanged: onChanged,
        ),
      ],
    );
  }

  Widget _buildAddressDropdown({
    required String? value,
    required List<String> items,
    required String hint,
    required IconData icon,
    required double fontSize,
    required ValueChanged<String?> onChanged,
    Key? valueKey,
  }) {
    // Kinokontrol na address dropdown gamit ang `DropdownButton` (hindi
    // `DropdownButtonFormField`) para ma-update agad ang `value` kapag
    // nagbago ang parent selection — walang reliance sa key recreation na
    // nagdudulot ng "duplicate keys" at "dependents isEmpty" crashes. Ang
    // `valueKey` na ibinibigay mula sa call site ay ginagamit nang static
    // (hinde nagbabago sa bawat rebuild) upang hindi mag-recreate ang element.
    final Widget button = DropdownButtonHideUnderline(
      child: DropdownButton<String>(
        isExpanded: true,
        value: items.contains(value) ? value : null,
        hint: Text(
          hint,
          style: TextStyle(
            fontFamily: 'GoogleSans',
            color: const Color(0xFF98A2B3),
            fontSize: fontSize,
          ),
        ),
        icon: const Icon(
          Icons.keyboard_arrow_down_rounded,
          color: Color(0xFF667085),
        ),
        style: TextStyle(
          fontFamily: 'GoogleSans',
          fontSize: fontSize,
          color: const Color(0xFF1D2939),
        ),
        items: items.map((String item) {
          return DropdownMenuItem<String>(
            value: item,
            child: Text(item, overflow: TextOverflow.ellipsis),
          );
        }).toList(),
        onChanged: (selected) => onChanged(selected),
      ),
    );

    return InputDecorator(
      key: valueKey,
      isEmpty: !items.contains(value) || value == null,
      decoration: InputDecoration(
        isDense: true,
        prefixIcon: Icon(icon, color: const Color(0xFF667085), size: 18),
        filled: true,
        fillColor: const Color(0xFFF9FAFB),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: Color(0xFFD0D5DD)),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: Color(0xFFEAECF0)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: AppColors.accent_color, width: 1.5),
        ),
      ),
      child: button,
    );
  }

  Widget _buildHeader(double titleFontSize, double subFontSize) {
    return SlideTransition(
      position: _headerSlideDown,
      child: FadeTransition(
        opacity: _headerFade,
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.fromLTRB(20, 68, 20, 24),
          decoration: const BoxDecoration(
            gradient: AppColors.accentLinearGradient,
            borderRadius: BorderRadius.only(
              bottomLeft: Radius.circular(32),
              bottomRight: Radius.circular(32),
            ),
          ),
          child: Column(
            children: [
              GestureDetector(
                onTap: _onChangeProfilePictureSheet,
                child: Stack(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(3),
                      decoration: const BoxDecoration(
                        color: Colors.white,
                        shape: BoxShape.circle,
                      ),
                      child: ClipOval(
                        child: Image.network(
                          _profileImageUrl,
                          width: 78,
                          height: 78,
                          fit: BoxFit.cover,
                          errorBuilder: (context, error, stackTrace) => Container(
                            width: 78,
                            height: 78,
                            color: Colors.white24,
                            child: const Icon(Icons.person, color: Colors.white, size: 40),
                          ),
                        ),
                      ),
                    ),
                    Positioned(
                      bottom: 2,
                      right: 2,
                      child: Container(
                        padding: const EdgeInsets.all(4),
                        decoration: const BoxDecoration(
                          color: Color(0xFFE31B23),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(
                          Icons.edit,
                          color: Colors.white,
                          size: 11,
                        ),
                      ),
                    ),
                    if (_isUploadingImage)
                      Positioned.fill(
                        child: Container(
                          decoration: const BoxDecoration(
                            color: Colors.black26,
                            shape: BoxShape.circle,
                          ),
                          child: const Center(
                            child: SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(
                                strokeWidth: 2.5,
                                color: Colors.white,
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              Text(
                'Edit Your Profile',
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  color: Colors.white,
                  fontSize: titleFontSize - 1,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                'Keep Your Donor Information Up to Date',
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  color: Colors.white70,
                  fontSize: subFontSize,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final mq = MediaQuery.of(context);
    final width = mq.size.width;

    final scale = (width / 390).clamp(0.85, 1.10);
    final buttonHeight = (46 * scale).clamp(42.0, 46.0);
    final titleFontSize = (width * 0.052).clamp(18.0, 20.0);
    final subFontSize = (width * 0.032).clamp(11.5, 12.5);
    final fieldTextSize = (width * 0.034).clamp(12.5, 13.5);

    final bool onReviewStep = widget.isCorrection && _correctionStep == 1;

    return PopScope(
      canPop: !onReviewStep,
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        if (onReviewStep) {
          _onBackToForm();
        }
      },
      child: Scaffold(
        backgroundColor: const Color(0xFFF9FAFB),
        body: Stack(
          children: [
            Positioned.fill(
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 320),
                switchInCurve: Curves.easeOut,
                switchOutCurve: Curves.easeIn,
                transitionBuilder: (child, animation) {
                  final fade = FadeTransition(opacity: animation, child: child);
                  final slide = Tween<Offset>(
                    begin: const Offset(0, 0.04),
                    end: Offset.zero,
                  ).animate(animation);
                  return SlideTransition(position: slide, child: fade);
                },
                child: _buildStepContent(
                  buttonHeight: buttonHeight,
                  titleFontSize: titleFontSize,
                  subFontSize: subFontSize,
                  fieldTextSize: fieldTextSize,
                ),
              ),
            ),

            // FLOATING FROSTED GLASS HEADER (BACK BUTTON)
            Positioned(
              top: 0,
              left: 0,
              right: 0,
              child: ClipRect(
                child: BackdropFilter(
                  filter: ImageFilter.blur(sigmaX: 4.0, sigmaY: 4.0),
                  child: Container(
                    color: Colors.white.withValues(alpha: 0.12),
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                    child: SafeArea(
                      bottom: false,
                      child: Align(
                        alignment: Alignment.centerLeft,
                        child: GestureDetector(
                          onTap: onReviewStep ? _onBackToForm : () => Navigator.pop(context),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                            decoration: BoxDecoration(
                              color: Colors.black.withValues(alpha: 0.12),
                              borderRadius: BorderRadius.circular(100),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.arrow_back_ios_rounded,
                                  color: Colors.white,
                                  size: 14,
                                ),
                                const SizedBox(width: 4),
                                const Text(
                                  'Back',
                                  style: TextStyle(
                                    fontFamily: 'GoogleSans',
                                    color: Colors.white,
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStepContent({
    required double buttonHeight,
    required double titleFontSize,
    required double subFontSize,
    required double fieldTextSize,
  }) {
    if (widget.isCorrection && _correctionStep == 1) {
      return _buildReviewStep(
        key: const ValueKey('review'),
        buttonHeight: buttonHeight,
        titleFontSize: titleFontSize,
        subFontSize: subFontSize,
      );
    }
    return _buildFormStep(
      key: const ValueKey('form'),
      buttonHeight: buttonHeight,
      titleFontSize: titleFontSize,
      subFontSize: subFontSize,
      fieldTextSize: fieldTextSize,
    );
  }

  Widget _buildFormStep({
    required Key key,
    required double buttonHeight,
    required double titleFontSize,
    required double subFontSize,
    required double fieldTextSize,
  }) {
    // Kapag verified na ang donor, view-only na ang blood type, donor type, at
    // last donation date — hindi na ma-e-edit ng user ang mga ito.
    final bool donorLocked = !_canEditDonor;

    return SingleChildScrollView(
      key: key,
      physics: const BouncingScrollPhysics(),
      child: Column(
        children: [
          _buildHeader(titleFontSize, subFontSize),

          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (widget.isCorrection) _buildCorrectionBanner(),

                // SECTION 1: PERSONAL INFORMATION
                FadeTransition(
                  opacity: _fadeAnimations[0],
                  child: SlideTransition(
                    position: _slideAnimations[0],
                    child: Text(
                      'Personal Information',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        color: const Color(0xFF344054),
                        fontSize: fieldTextSize + 0.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 8),

                FadeTransition(
                  opacity: _fadeAnimations[1],
                  child: SlideTransition(
                    position: _slideAnimations[1],
                    child: Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(18),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.04),
                            blurRadius: 16,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Column(
                        children: [
                          _buildInputField(
                            label: 'First Name',
                            controller: _firstNameController,
                            icon: Icons.person_outline_rounded,
                            fontSize: fieldTextSize,
                            onChanged: (_) {
                              if (_nameError != null) {
                                setState(() => _nameError = null);
                              }
                            },
                          ),
                          const SizedBox(height: 12),

                          _buildInputField(
                            label: 'Middle Name (Leave blank only if not applicable)',
                            controller: _middleNameController,
                            icon: Icons.person_outline_rounded,
                            fontSize: fieldTextSize,
                          ),
                          const SizedBox(height: 12),

                          _buildInputField(
                            label: 'Last Name',
                            controller: _lastNameController,
                            icon: Icons.person_outline_rounded,
                            fontSize: fieldTextSize,
                            errorText: _nameError,
                            onChanged: (_) {
                              if (_nameError != null) {
                                setState(() => _nameError = null);
                              }
                            },
                          ),
                          const SizedBox(height: 12),

                          _buildCalendarField(
                            label: 'Date of Birth',
                            controller: _dobController,
                            fontSize: fieldTextSize,
                            onTap: _selectDateOfBirth,
                            errorText: _dobError,
                          ),
                          const SizedBox(height: 12),

                          _buildDropdownField(
                            label: 'Gender',
                            value: _selectedGender,
                            items: _genders,
                            icon: Icons.person_outline_rounded,
                            fontSize: fieldTextSize,
                            onChanged: (val) => setState(() => _selectedGender = val!),
                          ),
                          const SizedBox(height: 12),

                          _buildInputField(
                            label: 'Mobile Number',
                            controller: _mobileController,
                            icon: Icons.phone_outlined,
                            fontSize: fieldTextSize,
                            keyboardType: TextInputType.phone,
                            errorText: _mobileError,
                            onChanged: (_) {
                              if (_mobileError != null) setState(() => _mobileError = null);
                            },
                          ),
                          const SizedBox(height: 12),

                          Align(
                            alignment: Alignment.centerLeft,
                            child: Text(
                              'Address',
                              style: TextStyle(
                                fontFamily: 'GoogleSans',
                                fontSize: fieldTextSize,
                                fontWeight: FontWeight.w600,
                                color: const Color(0xFF344054),
                              ),
                            ),
                          ),
                          const SizedBox(height: 6),

                          if (!_isAddressDbLoaded)
                            const Padding(
                              padding: EdgeInsets.symmetric(vertical: 14),
                              child: Center(
                                child: SizedBox(
                                  width: 20,
                                  height: 20,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2.2,
                                    color: AppColors.accent_color,
                                  ),
                                ),
                              ),
                            )
                          else ...[
                            _buildAddressDropdown(
                              value: _selectedRegion,
                              items: _regions,
                              hint: 'Select region',
                              icon: Icons.public_rounded,
                              fontSize: fieldTextSize,
                              valueKey: const ValueKey('region-dropdown'),
                              onChanged: (val) {
                                setState(() {
                                  _selectedRegion = val;
                                  _selectedProvince = null;
                                  _selectedCity = null;
                                  _selectedBarangay = null;
                                  _provinces = [];
                                  _cities = [];
                                  _barangays = [];
                                });
                                _loadProvinces();
                              },
                            ),
                            const SizedBox(height: 8),

                            _buildAddressDropdown(
                              value: _selectedProvince,
                              items: _provinces,
                              hint: 'Select province',
                              icon: Icons.map_outlined,
                              fontSize: fieldTextSize,
                              valueKey: const ValueKey('province-dropdown'),
                              onChanged: (val) {
                                setState(() {
                                  _selectedProvince = val;
                                  _selectedCity = null;
                                  _selectedBarangay = null;
                                  _cities = [];
                                  _barangays = [];
                                });
                                _loadCities();
                              },
                            ),
                            const SizedBox(height: 8),

                            _buildAddressDropdown(
                              value: _selectedCity,
                              items: _cities,
                              hint: 'Select municipality / city',
                              icon: Icons.location_city_rounded,
                              fontSize: fieldTextSize,
                              valueKey: const ValueKey('city-dropdown'),
                              onChanged: (val) {
                                setState(() {
                                  _selectedCity = val;
                                  _selectedBarangay = null;
                                  _barangays = [];
                                });
                                _loadBarangays();
                              },
                            ),
                            const SizedBox(height: 8),

                            _buildAddressDropdown(
                              value: _selectedBarangay,
                              items: _barangays,
                              hint: 'Select barangay',
                              icon: Icons.location_on_outlined,
                              fontSize: fieldTextSize,
                              valueKey: const ValueKey('barangay-dropdown'),
                              onChanged: (val) {
                                setState(() {
                                  _selectedBarangay = val;
                                });
                              },
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ),

                const SizedBox(height: 20),

                // SECTION 2: DONOR INFORMATION
                FadeTransition(
                  opacity: _fadeAnimations[2],
                  child: SlideTransition(
                    position: _slideAnimations[2],
                    child: Text(
                      'Donor Information',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        color: const Color(0xFF344054),
                        fontSize: fieldTextSize + 0.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 8),

                FadeTransition(
                  opacity: _fadeAnimations[2],
                  child: SlideTransition(
                    position: _slideAnimations[2],
                    child: Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(18),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.04),
                            blurRadius: 16,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Column(
                        children: [
                          if (donorLocked) ...[
                            Container(
                              width: double.infinity,
                              margin: const EdgeInsets.only(bottom: 14),
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: const Color(0xFFF2F4F7),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Row(
                                children: [
                                  const Icon(
                                    Icons.lock_outline_rounded,
                                    color: Color(0xFF667085),
                                    size: 14,
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      'Verified donor information is locked.',
                                      style: TextStyle(
                                        fontFamily: 'GoogleSans',
                                        fontSize: fieldTextSize - 1,
                                        fontWeight: FontWeight.w600,
                                        color: const Color(0xFF667085),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                          _buildDropdownField(
                            label: 'Blood Type',
                            value: _selectedBloodType,
                            items: _bloodTypes,
                            icon: Icons.opacity_rounded,
                            fontSize: fieldTextSize,
                            onChanged: donorLocked
                                ? null
                                : (val) =>
                                    setState(() => _selectedBloodType = val!),
                          ),
                          const SizedBox(height: 12),
                          _buildDropdownField(
                            label: 'Donor Type',
                            value: _selectedDonorType,
                            items: _donorTypes,
                            icon: Icons.opacity_rounded,
                            fontSize: fieldTextSize,
                            onChanged: donorLocked
                                ? null
                                : (val) =>
                                    setState(() => _selectedDonorType = val!),
                          ),
                          const SizedBox(height: 12),
                          _buildCalendarField(
                            label: 'Last Donation Date (Optional)',
                            controller: _lastDonationController,
                            icon: Icons.calendar_today_outlined,
                            fontSize: fieldTextSize,
                            hint: 'mm/dd/yyyy',
                            onTap: _selectLastDonationDate,
                            enabled: !donorLocked,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),

                const SizedBox(height: 24),

                // RESPONSIVE BOTTOM BUTTONS
                FadeTransition(
                  opacity: _fadeAnimations[3],
                  child: SlideTransition(
                    position: _slideAnimations[3],
                    child: Row(
                      children: [
                        Expanded(
                          child: SizedBox(
                            height: buttonHeight,
                            child: TextButton(
                              onPressed: () => Navigator.pop(context),
                              style: TextButton.styleFrom(
                                backgroundColor: const Color(0xFFF2F4F7),
                                foregroundColor: const Color(0xFF475467),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(12),
                                ),
                              ),
                              child: Text(
                                'Cancel',
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: fieldTextSize,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Container(
                            height: buttonHeight,
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(12),
                              gradient: AppColors.accentLinearGradient,
                              boxShadow: [
                                BoxShadow(
                                  color: AppColors.accent_color.withValues(alpha: 0.18),
                                  blurRadius: 10,
                                  offset: const Offset(0, 4),
                                ),
                              ],
                            ),
                            child: ElevatedButton(
                              onPressed: widget.isCorrection ? _onProceedToReview : _onSaveChanges,
                              style: ElevatedButton.styleFrom(
                                backgroundColor: Colors.transparent,
                                shadowColor: Colors.transparent,
                                foregroundColor: Colors.white,
                                elevation: 0,
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(12),
                                ),
                              ),
                              child: Text(
                                widget.isCorrection ? 'Proceed' : 'Save Changes',
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: fieldTextSize,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 16),
              ],
            ),
          ),
        ],
      ),
    );
  }

  /// 📜 STEP 2: REVIEW YOUR INFORMATION (Animated Entrance)
  Widget _buildReviewStep({
    required Key key,
    required double buttonHeight,
    required double titleFontSize,
    required double subFontSize,
  }) {
    return SingleChildScrollView(
      key: key,
      physics: const BouncingScrollPhysics(),
      child: Column(
        children: [
          // 🔴 Red Header Banner — Slides DOWN
          _buildHeader(titleFontSize, subFontSize),

          Padding(
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // ⬆️ Review Title & Subtitle — Slide UP (Index 0)
                FadeTransition(
                  opacity: _fadeAnimations[0],
                  child: SlideTransition(
                    position: _slideAnimations[0],
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: const [
                        Text(
                          'Review Your Information',
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF101828),
                          ),
                        ),
                        SizedBox(height: 3),
                        Text(
                          'Please confirm that your details are correct.',
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: 11.5,
                            color: Color(0xFF667085),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 14),

                // ⬆️ Personal Information Card — Slide UP (Index 1)
                FadeTransition(
                  opacity: _fadeAnimations[1],
                  child: SlideTransition(
                    position: _slideAnimations[1],
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Personal Information',
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF344054),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(16),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.04),
                                blurRadius: 16,
                                offset: const Offset(0, 4),
                              ),
                            ],
                          ),
                          child: Column(
                            children: [
                              _reviewRow(
                                icon: Icons.person_outline_rounded,
                                label: 'Name',
                                value: RegistrationService.buildFullName(
                                  firstName: _firstNameController.text.trim(),
                                  lastName: _lastNameController.text.trim(),
                                  middleName: _middleNameController.text.trim(),
                                ),
                              ),
                              _reviewRow(
                                icon: Icons.calendar_today_outlined,
                                label: 'DATE OF BIRTH',
                                value: _dobController.text.trim(),
                              ),
                              _reviewRow(
                                icon: Icons.person_2_outlined,
                                label: 'GENDER',
                                value: _selectedGender,
                              ),
                              _reviewRow(
                                icon: Icons.location_on_outlined,
                                label: 'ADDRESS',
                                value: _combinedAddress,
                              ),
                              _reviewRow(
                                icon: Icons.phone_outlined,
                                label: 'MOBILE NUMBER',
                                value: _mobileController.text.trim(),
                                showDivider: false,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                const SizedBox(height: 16),

                // ⬆️ Donor Information Card — Slide UP (Index 2)
                FadeTransition(
                  opacity: _fadeAnimations[2],
                  child: SlideTransition(
                    position: _slideAnimations[2],
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Donor Information',
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF344054),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(16),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.04),
                                blurRadius: 16,
                                offset: const Offset(0, 4),
                              ),
                            ],
                          ),
                          child: Column(
                            children: [
                              _reviewRow(
                                icon: Icons.opacity_outlined,
                                label: 'BLOOD TYPE',
                                value: _selectedBloodType,
                              ),
                              _reviewRow(
                                icon: Icons.bloodtype_outlined,
                                label: 'DONOR TYPE',
                                value: _selectedDonorType,
                              ),
                              _reviewRow(
                                icon: Icons.calendar_today_outlined,
                                label: 'LAST DONATION',
                                value: _lastDonationController.text.trim(),
                                showDivider: false,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                const SizedBox(height: 20),

                // ⬆️ Action Buttons — Slide UP (Index 3)
                FadeTransition(
                  opacity: _fadeAnimations[3],
                  child: SlideTransition(
                    position: _slideAnimations[3],
                    child: Column(
                      children: [
                        SizedBox(
                          width: double.infinity,
                          height: buttonHeight,
                          child: Container(
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(12),
                              gradient: AppColors.accentLinearGradient,
                              boxShadow: [
                                BoxShadow(
                                  color: AppColors.accent_color.withValues(alpha: 0.18),
                                  blurRadius: 10,
                                  offset: const Offset(0, 4),
                                ),
                              ],
                            ),
                            child: ElevatedButton(
                              onPressed: _onConfirmAndResubmit,
                              style: ElevatedButton.styleFrom(
                                backgroundColor: Colors.transparent,
                                shadowColor: Colors.transparent,
                                foregroundColor: Colors.white,
                                elevation: 0,
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(12),
                                ),
                              ),
                              child: const Text(
                                'Confirm and Resubmit',
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: 13.5,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 8),
                        SizedBox(
                          width: double.infinity,
                          height: buttonHeight,
                          child: TextButton(
                            onPressed: _onBackToForm,
                            style: TextButton.styleFrom(
                              backgroundColor: const Color(0xFFF2F4F7),
                              foregroundColor: const Color(0xFF475467),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                            child: const Text(
                              'Edit Information',
                              style: TextStyle(
                                fontFamily: 'GoogleSans',
                                fontSize: 13.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ),
                      ],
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