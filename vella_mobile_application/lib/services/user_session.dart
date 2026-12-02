import '../widgets/profile/donor_status.dart';
import 'rewards_service.dart';

/// Class model para sa impormasyon ng User.
class VellaUser {
  final String name;
  final String firstName;
  final String lastName;
  final String middleName;
  final String nameSuffix;
  final String imageUrl;
  final String bloodType;
  final int donationCount;
  final String lastDonated;
  final bool isVerified;

  final String birthdate;

  /// False for imported donors whose birthdate is only a placeholder derived
  /// from an age on paper records. Absent from the API means verified.
  final bool dateOfBirthVerified;

  /// Birthdate for age checks: null while unverified so the 18-65 gate is skipped.
  String? get eligibilityBirthdate => dateOfBirthVerified ? birthdate : null;

  /// API flag -> bool; only an explicit false is unverified.
  static bool parseDateOfBirthVerified(Object? raw) => raw != false;

  final String gender;
  final String mobileNumber;
  final String address;
  final String donorType;
  final String lastDonationDate;

  /// Araw kung kailan isinumite ang application (mula sa donor's
  /// `submittedAt` sa backend). Empty hanggang wala pang donor submission.
  final String applicationSubmittedDate;

  /// ID ng verified donor (hal. `VL-2026-0001`), galing sa admin-verified
  /// `donorId` sa backend. Empty pa kung hindi pa verified.
  final String donorId;

  final String region;
  final String province;
  final String municipality;
  final String barangay;

  /// Backend role ng account (hal. `mobile_user`, `system_user`,
  /// `system_admin`). Ginagamit para tanggihan ang pag-login ng mga
  /// web-only accounts (`system_user`/`system_admin`).
  final String role;

  const VellaUser({
    required this.name,
    this.firstName = '',
    this.lastName = '',
    this.middleName = '',
    this.nameSuffix = '',
    required this.imageUrl,
    required this.bloodType,
    this.donationCount = 0,
    this.lastDonated = 'Never',
    this.isVerified = false,
    this.birthdate = '05/23/2005',
    this.dateOfBirthVerified = true,
    this.gender = 'Female',
    this.mobileNumber = '09704787594',
    this.address = 'Laon, Mogpog, Marinduque',
    this.donorType = 'Regular',
    this.lastDonationDate = '',
    this.applicationSubmittedDate = '',
    this.donorId = '',
    this.region = 'Region IV-B (MIMAROPA)',
    this.province = 'Marinduque',
    this.municipality = 'Mogpog',
    this.barangay = 'Laon',
    this.role = 'mobile_user',
  });

  /// Display value ng `donorId` — pinapakita lang ang placeholder kung wala
  /// pang na-assign na ID ang admin (hindi pa verified).
  String get displayDonorId =>
      donorId.trim().isEmpty ? 'VL-PEND-MEMBER' : donorId;

  /// Nagbibigay ng kopya ng user na may binagong values
  VellaUser copyWith({
    String? name,
    String? firstName,
    String? lastName,
    String? middleName,
    String? nameSuffix,
    String? imageUrl,
    String? bloodType,
    int? donationCount,
    String? lastDonated,
    bool? isVerified,
    String? birthdate,
    bool? dateOfBirthVerified,
    String? gender,
    String? mobileNumber,
    String? address,
    String? donorType,
    String? lastDonationDate,
    String? applicationSubmittedDate,
    String? donorId,
    String? region,
    String? province,
    String? municipality,
    String? barangay,
  }) {
    return VellaUser(
      name: name ?? this.name,
      firstName: firstName ?? this.firstName,
      lastName: lastName ?? this.lastName,
      middleName: middleName ?? this.middleName,
      nameSuffix: nameSuffix ?? this.nameSuffix,
      imageUrl: imageUrl ?? this.imageUrl,
      bloodType: bloodType ?? this.bloodType,
      donationCount: donationCount ?? this.donationCount,
      lastDonated: lastDonated ?? this.lastDonated,
      isVerified: isVerified ?? this.isVerified,
      birthdate: birthdate ?? this.birthdate,
      dateOfBirthVerified: dateOfBirthVerified ?? this.dateOfBirthVerified,
      gender: gender ?? this.gender,
      mobileNumber: mobileNumber ?? this.mobileNumber,
      address: address ?? this.address,
      donorType: donorType ?? this.donorType,
      lastDonationDate: lastDonationDate ?? this.lastDonationDate,
      applicationSubmittedDate:
          applicationSubmittedDate ?? this.applicationSubmittedDate,
      donorId: donorId ?? this.donorId,
      region: region ?? this.region,
      province: province ?? this.province,
      municipality: municipality ?? this.municipality,
      barangay: barangay ?? this.barangay,
      role: role,
    );
  }
}

/// Ang UserSession ay gumaganap bilang temporary local memory ng app.
class UserSession {
  static final UserSession _instance = UserSession._internal();
  factory UserSession() => _instance;
  UserSession._internal();

  /// Dito nakatabi ang kasalukuyang naka-log in o bagong register na user.
  VellaUser? currentUser;

  /// 🔗 SINGLE SOURCE OF TRUTH ng kasalukuyang `DonorStatus` ng user.
  ///
  /// Ito ang VALUE na makikita sa buong app (Profile Screen, Dashboard
  /// Home, request/donation gates). Pinupunan ito ng `restoreSession`
  /// galing sa backend sa tuwing mag-sign in o mag-reload. Before that it
  /// assumes the least-privileged status, so no verified-only UI flashes.
  DonorStatus donorStatus = DonorStatus.incompleteProfile;

  /// Ang mga drive na na-join na ng user SA KASALUKUYANG SESSION (id lang).
  ///
  /// Ginagamit para maibalik ang "Joined" state ng isang drive card pagkatapos
  /// mag-reload/listahan (ang backend mismo ay walang donor-facing endpoint
  /// na nagbabalik ng per-user membership — ang join/cancel lang ang
  /// exposed para sa donor). Nalilimas kapag nag-logout (`clear()`).
  final Set<String> joinedDriveIds = <String>{};

  /// Ang mga blood request na na-respondan na ng user SA KASALUKUYANG
  /// SESSION (id lang). Ginagamit para maibalik ang "responded" state ng
  /// isang request card pagkatapos mag-reload (walang donor-facing
  /// membership endpoint ang backend para dito). Nalilimas kapag nag-logout.
  final Set<String> joinedRequestIds = <String>{};

  /// Tinatanggal ang buong session (ginagamit kapag nag-logout na talaga).
  void clear() {
    currentUser = null;
    donorStatus = DonorStatus.incompleteProfile;
    joinedDriveIds.clear();
    joinedRequestIds.clear();
    RewardsService.clear();
  }

  /// Helper function para mabilis na ma-update ang kasalukuyang user data
  void saveUser({
    required String name,
    String? firstName,
    String? lastName,
    String? middleName,
    String? nameSuffix,
    required String bloodType,
    required String birthdate,
    bool? dateOfBirthVerified,
    required String gender,
    required String mobileNumber,
    required String address,
    required String donorType,
    required String lastDonationDate,
    String? imageUrl,
    String? region,
    String? province,
    String? municipality,
    String? barangay,
  }) {
    final existing = currentUser!;
    currentUser = existing.copyWith(
      name: name,
      firstName: firstName,
      lastName: lastName,
      middleName: middleName,
      nameSuffix: nameSuffix,
      bloodType: bloodType,
      birthdate: birthdate,
      dateOfBirthVerified: dateOfBirthVerified,
      gender: gender,
      mobileNumber: mobileNumber,
      address: address,
      donorType: donorType,
      lastDonationDate: lastDonationDate,
      imageUrl: imageUrl,
      region: region,
      province: province,
      municipality: municipality,
      barangay: barangay,
    );
  }
}