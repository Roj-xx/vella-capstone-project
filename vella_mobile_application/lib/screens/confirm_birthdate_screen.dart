import 'package:flutter/material.dart';
import '../core/age_from_birthdate.dart';
import '../core/theme/theme.dart';
import '../core/utils/app_snackbar.dart';
import '../services/registration_service.dart';
import '../services/user_session.dart';

/// Asks an imported donor (placeholder birthdate) for their real birthdate.
/// Required: no back/skip. A failed save shows an error and can be retried.
class ConfirmBirthdateScreen extends StatefulWidget {
  const ConfirmBirthdateScreen({super.key});

  /// Age rule shared with the eligibility sheet (18-65). Null when valid.
  static String? validate(String mdy, DateTime today) {
    final age = ageFromBirthdate(mdy, today);
    if (age == null) return 'Please choose your birthdate.';
    if (age < 18 || age > 65) {
      return 'Donors must be between 18 and 65 years old.';
    }
    return null;
  }

  /// Pushes the screen when the logged-in donor is unverified.
  static Future<void> showIfNeeded(BuildContext context) async {
    final user = UserSession().currentUser;
    if (user == null || user.dateOfBirthVerified) return;
    await Navigator.of(
      context,
    ).push(MaterialPageRoute(builder: (_) => const ConfirmBirthdateScreen()));
  }

  @override
  State<ConfirmBirthdateScreen> createState() => _ConfirmBirthdateScreenState();
}

class _ConfirmBirthdateScreenState extends State<ConfirmBirthdateScreen> {
  String _dob = ''; // MM/DD/YYYY, the app's display format
  bool _saving = false;
  String? _error;

  Future<void> _pick() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: DateTime(now.year - 30, now.month, now.day),
      firstDate: DateTime(now.year - 65, now.month, now.day),
      lastDate: DateTime(now.year - 18, now.month, now.day),
    );
    if (picked == null) return;
    setState(() {
      _dob =
          '${picked.month.toString().padLeft(2, '0')}/'
          '${picked.day.toString().padLeft(2, '0')}/${picked.year}';
      _error = null;
    });
  }

  Future<void> _save() async {
    final problem = ConfirmBirthdateScreen.validate(_dob, DateTime.now());
    if (problem != null) {
      setState(() => _error = problem);
      return;
    }
    setState(() => _saving = true);
    try {
      final apiDate = RegistrationService.toApiDate(_dob);
      await RegistrationService.updateUserProfile({
        'dateOfBirth': apiDate,
        'dateOfBirthVerified': true,
      });
      final session = UserSession();
      session.currentUser = session.currentUser?.copyWith(
        birthdate: apiDate,
        dateOfBirthVerified: true,
      );
      if (mounted) Navigator.of(context).pop();
    } catch (e) {
      if (!mounted) return;
      setState(() => _saving = false);
      showAppSnackBar(
        context,
        message:
            'Unable to save your birthdate. Please try again. '
            '${e.toString().replaceFirst('Exception: ', '')}',
        icon: Icons.error_outline_rounded,
        iconColor: AppColors.error,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      child: Scaffold(
        backgroundColor: AppColors.background,
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Spacer(),
                const Text(
                  'Confirm your birthdate',
                  style: TextStyle(fontSize: 24, fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 12),
                const Text(
                  'Your blood bank record only has an estimated birthdate. '
                  'Please enter your real one to finish setting up your account.',
                ),
                const SizedBox(height: 24),
                OutlinedButton.icon(
                  onPressed: _saving ? null : _pick,
                  icon: const Icon(Icons.calendar_today_outlined),
                  label: Text(_dob.isEmpty ? 'Select birthdate' : _dob),
                ),
                if (_error != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: Text(
                      _error!,
                      style: const TextStyle(color: AppColors.error),
                    ),
                  ),
                const Spacer(),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: _saving ? null : _save,
                    child: Text(_saving ? 'Saving...' : 'Confirm'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
