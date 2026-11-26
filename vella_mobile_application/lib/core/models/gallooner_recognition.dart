enum DonationJourneyStatus { verified, pending, locked }

class DonationJourneyEntry {
  const DonationJourneyEntry({
    required this.ordinal,
    required this.status,
    this.date,
    this.venue,
    this.location,
  });

  final int ordinal;
  final DonationJourneyStatus status;
  final DateTime? date;
  final String? venue;
  final String? location;

  String get ordinalLabel {
    final suffix = switch (ordinal) {
      1 => 'st',
      2 => 'nd',
      3 => 'rd',
      _ => 'th',
    };
    return '$ordinal$suffix';
  }
}

class GalloonerRecognition {
  factory GalloonerRecognition({
    required Iterable<DonationJourneyEntry> donations,
    DateTime? issuedAt,
    Uri? certificatePdfUri,
    String? certificateId,
  }) {
    final byOrdinal = {
      for (final donation in donations) donation.ordinal: donation,
    };
    return GalloonerRecognition._(
      List.unmodifiable([
        for (var ordinal = 1; ordinal <= requiredDonations; ordinal++)
          byOrdinal[ordinal] ??
              DonationJourneyEntry(
                ordinal: ordinal,
                status: DonationJourneyStatus.locked,
              ),
      ]),
      issuedAt,
      certificatePdfUri,
      certificateId,
    );
  }

  const GalloonerRecognition._(
    this.donations,
    this._issuedAt,
    this.certificatePdfUri,
    this.certificateId,
  );

  static const requiredDonations = 8;

  final List<DonationJourneyEntry> donations;
  final DateTime? _issuedAt;
  final Uri? certificatePdfUri;
  final String? certificateId;

  // Verified entries represent donations the MBD Team marked Completed and Verified.
  int get verifiedCount => donations
      .where((entry) => entry.status == DonationJourneyStatus.verified)
      .length;

  int get pendingCount => donations
      .where((entry) => entry.status == DonationJourneyStatus.pending)
      .length;

  int get remaining => requiredDonations - verifiedCount;
  bool get isUnlocked => remaining == 0;
  DateTime? get issuedAt => isUnlocked ? _issuedAt : null;
}
