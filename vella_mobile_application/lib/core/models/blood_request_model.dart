class BloodRequestModel {
  final String? id;
  final String patientName;
  final String bloodType;
  final int unitsNeeded;
  final int registeredCount;
  final int attendanceCount;
  final int successfulDonationCount;
  final String startTime;
  final String endTime;
  final String urgencyLevel; // 'Normal', 'Medium', 'Urgent'
  final String hospitalName;
  final String hospitalAddress;
  final DateTime dateNeeded;
  final String contactPerson;
  final String contactNumber;
  final String? reason;
  final String status; // 'Pending', 'Approved', 'Fulfilled', 'Cancelled'
  final DateTime createdAt;

  final String? statusMessage;

  BloodRequestModel({
    this.id,
    required this.patientName,
    required this.bloodType,
    required this.unitsNeeded,
    this.registeredCount = 0,
    this.attendanceCount = 0,
    this.successfulDonationCount = 0,
    this.startTime = '',
    this.endTime = '',
    required this.urgencyLevel,
    required this.hospitalName,
    required this.hospitalAddress,
    required this.dateNeeded,
    required this.contactPerson,
    required this.contactNumber,
    this.reason,
    this.status = 'Pending',
    DateTime? createdAt,
    this.statusMessage,
  }) : createdAt = createdAt ?? DateTime.now();

  factory BloodRequestModel.fromJson(Map<String, dynamic> json, String documentId) {
    DateTime parseDateTime(dynamic dateValue) {
      if (dateValue == null) return DateTime.now();
      if (dateValue is String) {
        try {
          return DateTime.parse(dateValue);
        } catch (e) {
          return DateTime.now();
        }
      }
      if (dateValue is DateTime) return dateValue;
      // Handle Firebase Timestamp format {_seconds: ..., _nanoseconds: ...}
      if (dateValue is Map && dateValue['_seconds'] != null) {
        try {
          final seconds = dateValue['_seconds'] as int;
          return DateTime.fromMillisecondsSinceEpoch(seconds * 1000);
        } catch (e) {
          return DateTime.now();
        }
      }
      return DateTime.now();
    }

    String getString(dynamic value, [String defaultValue = '']) {
      if (value is String) return value;
      if (value is num) return value.toString();
      return defaultValue;
    }

    int getInt(dynamic value, [int defaultValue = 0]) {
      if (value is int) return value;
      if (value is double) return value.toInt();
      if (value is String) return int.tryParse(value) ?? defaultValue;
      return defaultValue;
    }

    String mapBackendStatus(String backendStatus) {
      final status = backendStatus.toLowerCase();
      switch (status) {
        case 'upcoming':
        case 'ongoing':
          return 'active';
        case 'completed':
          return 'fulfilled';
        case 'cancelled':
          return 'cancelled';
        case 'postponed':
        case 'rescheduled':
          return 'rescheduled';
        default:
          return 'active';
      }
    }

    String normalizeUrgency(String rawUrgency) {
      final value = rawUrgency.trim().toLowerCase();
      if (value.isEmpty) return 'Normal';
      if (value == 'high' ||
          value == 'urgent' ||
          value == 'high priority' ||
          value.contains('high') ||
          value.contains('urgent')) {
        return 'High Priority';
      }
      return 'Normal';
    }

    final id = documentId.isNotEmpty ? documentId : json['requestId']?.toString() ?? '';
    final title = getString(json['title']);
    final bloodTypeNeeded = getString(json['bloodTypeNeeded']);
    final venue = getString(json['venue']);
    final municipality = getString(json['municipality']);
    final requestDate = parseDateTime(json['requestDate']);
    final targetDonors = getInt(json['targetDonors'], 0);
    final registeredCount = getInt(json['registeredCount'], 0);
    final attendanceCount = getInt(json['attendanceCount'], 0);
    final successfulDonationCount = getInt(json['successfulDonationCount'], 0);
    final startTime = getString(json['startTime']);
    final endTime = getString(json['endTime']);
    final backendStatus = getString(json['status'], 'upcoming');
    final normalizedUrgency = normalizeUrgency(getString(json['urgencyLevel'], 'Normal'));

    return BloodRequestModel(
      id: id,
      patientName: title,
      bloodType: bloodTypeNeeded,
      unitsNeeded: targetDonors,
      registeredCount: registeredCount,
      attendanceCount: attendanceCount,
      successfulDonationCount: successfulDonationCount,
      startTime: startTime,
      endTime: endTime,
      urgencyLevel: normalizedUrgency,
      hospitalName: venue,
      hospitalAddress: municipality,
      dateNeeded: requestDate,
      contactPerson: getString(json['createdBy']),
      contactNumber: '',
      reason: getString(json['description']),
      status: mapBackendStatus(backendStatus),
      createdAt: parseDateTime(json['createdAt']),
      statusMessage: null,
    );
  }

  BloodRequestModel copyWith({
    String? id,
    String? patientName,
    String? bloodType,
    int? unitsNeeded,
    int? registeredCount,
    int? attendanceCount,
    int? successfulDonationCount,
    String? startTime,
    String? endTime,
    String? urgencyLevel,
    String? hospitalName,
    String? hospitalAddress,
    DateTime? dateNeeded,
    String? contactPerson,
    String? contactNumber,
    String? reason,
    String? status,
    String? statusMessage,
  }) {
    return BloodRequestModel(
      id: id ?? this.id,
      patientName: patientName ?? this.patientName,
      bloodType: bloodType ?? this.bloodType,
      unitsNeeded: unitsNeeded ?? this.unitsNeeded,
      registeredCount: registeredCount ?? this.registeredCount,
      attendanceCount: attendanceCount ?? this.attendanceCount,
      successfulDonationCount:
          successfulDonationCount ?? this.successfulDonationCount,
      startTime: startTime ?? this.startTime,
      endTime: endTime ?? this.endTime,
      urgencyLevel: urgencyLevel ?? this.urgencyLevel,
      hospitalName: hospitalName ?? this.hospitalName,
      hospitalAddress: hospitalAddress ?? this.hospitalAddress,
      dateNeeded: dateNeeded ?? this.dateNeeded,
      contactPerson: contactPerson ?? this.contactPerson,
      contactNumber: contactNumber ?? this.contactNumber,
      reason: reason ?? this.reason,
      status: status ?? this.status,
      createdAt: createdAt,
      statusMessage: statusMessage ?? this.statusMessage,
    );
  }

  Map<String, dynamic> toJson() {    return {
      'patientName': patientName,
      'bloodType': bloodType,
      'unitsNeeded': unitsNeeded,
      'urgencyLevel': urgencyLevel,
      'hospitalName': hospitalName,
      'hospitalAddress': hospitalAddress,
      'dateNeeded': dateNeeded.toIso8601String(),
      'contactPerson': contactPerson,
      'contactNumber': contactNumber,
      'reason': reason,
      'status': status,
      'createdAt': createdAt.toIso8601String(),
      'statusMessage': statusMessage,
    };
  }
}