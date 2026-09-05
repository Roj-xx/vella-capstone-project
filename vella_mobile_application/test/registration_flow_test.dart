import 'package:flutter_test/flutter_test.dart';
import 'package:vella_mobileapp/services/registration_service.dart';

void main() {
  test('buildProfilePayload includes required profile fields', () {
    final payload = RegistrationService.buildProfilePayload(
      firstName: 'Jane',
      lastName: 'Doe',
      middleName: 'M',
      dateOfBirth: '2000-05-15',
      gender: 'female',
      mobileNumber: '09171234567',
      region: 'Region IV-B',
      province: 'Marinduque',
      municipality: 'Boac',
      barangay: 'Malamig',
    );

    expect(payload['firstName'], 'Jane');
    expect(payload['lastName'], 'Doe');
    expect(payload['middleName'], 'M');
    expect(payload['fullName'], 'Jane M Doe');
    expect(payload['dateOfBirth'], '2000-05-15');
    expect(payload['gender'], 'female');
    expect(payload['mobileNumber'], '09171234567');
    expect(payload['region'], 'Region IV-B');
    expect(payload['province'], 'Marinduque');
    expect(payload['municipality'], 'Boac');
    expect(payload['barangay'], 'Malamig');
  });

  test('buildDonorPayload keeps donor fields only when provided', () {
    final payload = RegistrationService.buildDonorPayload(
      bloodType: 'A+',
      donorType: 'Regular',
      lastDonationDate: '2024-02-01',
    );

    expect(payload['bloodType'], 'A+');
    expect(payload['donorType'], 'regular');
    expect(payload['lastDonationDate'], '2024-02-01');
  });

  test('mobile numbers are normalized to backend format', () {
    final payload = RegistrationService.buildProfilePayload(
      firstName: 'Jane',
      lastName: 'Doe',
      dateOfBirth: '2000-05-15',
      gender: 'female',
      mobileNumber: '9123456789',
      region: 'Region IV-B',
      province: 'Marinduque',
      municipality: 'Boac',
      barangay: 'Malamig',
    );

    expect(payload['mobileNumber'], '09123456789');
  });
}
