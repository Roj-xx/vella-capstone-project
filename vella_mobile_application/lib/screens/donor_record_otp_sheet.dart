import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'package:url_launcher/url_launcher.dart';

import '../core/theme/theme.dart';
import '../core/utils/app_snackbar.dart';
import 'donor_record_duplicate_screen.dart';

/// Asks the donor for the 6-digit code texted to the number on their record.
/// [onVerify] links the record and returns null on success, or a message to
/// show under the field (the sheet stays open so they can try again).
/// [onResend] texts a new code. Resolves to true once the record is linked.
Future<bool?> showDonorRecordOtpSheet(
  BuildContext context, {
  required String sentTo,
  required int resendAfterSeconds,
  required Future<Map<String, dynamic>> Function() onResend,
  required Future<String?> Function(String code) onVerify,
}) {
  return showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    enableDrag: false,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
    ),
    builder: (_) => _DonorRecordOtpSheet(
      sentTo: sentTo,
      resendAfterSeconds: resendAfterSeconds,
      onResend: onResend,
      onVerify: onVerify,
    ),
  );
}

class _DonorRecordOtpSheet extends StatefulWidget {
  const _DonorRecordOtpSheet({
    required this.sentTo,
    required this.resendAfterSeconds,
    required this.onResend,
    required this.onVerify,
  });

  final String sentTo;
  final int resendAfterSeconds;
  final Future<Map<String, dynamic>> Function() onResend;
  final Future<String?> Function(String code) onVerify;

  @override
  State<_DonorRecordOtpSheet> createState() => _DonorRecordOtpSheetState();
}

class _DonorRecordOtpSheetState extends State<_DonorRecordOtpSheet> {
  final _controller = TextEditingController();
  Timer? _timer;
  late String _sentTo = widget.sentTo;
  late int _secondsLeft = widget.resendAfterSeconds;
  bool _verifying = false;
  bool _resending = false;
  String? _error;
  String? _notice;

  bool get _ready => _controller.text.length == 6 && !_verifying;

  @override
  void initState() {
    super.initState();
    _controller.addListener(() => setState(() {}));
    _startCountdown(_secondsLeft);
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  void _startCountdown(int seconds) {
    _timer?.cancel();
    setState(() => _secondsLeft = seconds);
    if (seconds <= 0) return;
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) return;
      setState(() => _secondsLeft -= 1);
      if (_secondsLeft <= 0) timer.cancel();
    });
  }

  String _clean(Object error) => error.toString().replaceFirst('Exception: ', '');

  // No access to the number on the record: reach the MBD Team for help.
  Future<void> _contactMbd() async {
    try {
      final opened = await launchUrl(
        Uri.parse(DonorRecordDuplicateScreen.facebookUrl),
        mode: LaunchMode.externalApplication,
      );
      if (opened) return;
    } catch (_) {}
    if (!mounted) return;
    showAppSnackBar(
      context,
      message: 'Unable to open the MBD Team page right now. Please try again.',
      icon: Icons.error_outline_rounded,
      iconColor: AppColors.error,
    );
  }

  Future<void> _verify() async {
    if (!_ready) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _verifying = true;
      _error = null;
      _notice = null;
    });
    String? error;
    try {
      error = await widget.onVerify(_controller.text);
    } catch (e) {
      error = _clean(e);
    }
    if (!mounted) return;
    if (error == null) {
      Navigator.of(context).pop(true);
      return;
    }
    setState(() {
      _verifying = false;
      _error = error;
    });
  }

  Future<void> _resend() async {
    if (_resending || _verifying || _secondsLeft > 0) return;
    setState(() {
      _resending = true;
      _error = null;
      _notice = null;
    });
    try {
      final result = await widget.onResend();
      if (!mounted) return;
      _controller.clear();
      setState(() {
        _sentTo = '${result['sentTo'] ?? _sentTo}';
        _notice = 'A new code was sent.';
      });
      _startCountdown((result['resendAfterSeconds'] as num?)?.toInt() ?? 60);
    } catch (e) {
      if (mounted) setState(() => _error = _clean(e));
    } finally {
      if (mounted) setState(() => _resending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final canResend = _secondsLeft <= 0 && !_resending && !_verifying;
    return PopScope(
      canPop: !_verifying,
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          24,
          24,
          24,
          24 + MediaQuery.of(context).viewInsets.bottom,
        ),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Center(
                child: Icon(
                  Icons.sms_outlined,
                  color: AppColors.accent_color,
                  size: 40,
                ),
              ),
              const SizedBox(height: 12),
              const Text(
                'Verify It’s You',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: AppTextStyles.fontFamily,
                  fontSize: 20,
                  fontWeight: FontWeight.w700,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'We sent a 6-digit code to $_sentTo. Enter it to link your '
                'donor record.',
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontFamily: AppTextStyles.fontFamily,
                  fontSize: 12.5,
                  color: AppColors.textMuted,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 20),
              TextField(
                controller: _controller,
                enabled: !_verifying,
                autofocus: true,
                keyboardType: TextInputType.number,
                textAlign: TextAlign.center,
                maxLength: 6,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                autofillHints: const [AutofillHints.oneTimeCode],
                onSubmitted: (_) => _verify(),
                style: const TextStyle(
                  fontFamily: AppTextStyles.fontFamily,
                  fontSize: 26,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 10,
                  color: AppColors.textPrimary,
                ),
                decoration: InputDecoration(
                  counterText: '',
                  hintText: '------',
                  filled: true,
                  fillColor: AppColors.softInputFill,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: BorderSide.none,
                  ),
                ),
              ),
              if (_error != null || _notice != null) ...[
                const SizedBox(height: 8),
                Text(
                  _error ?? _notice!,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 12,
                    color: _error != null
                        ? AppColors.error
                        : AppColors.success,
                  ),
                ),
              ],
              const SizedBox(height: 16),
              SizedBox(
                height: 46,
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: _ready ? AppColors.accentLinearGradient : null,
                    color: _ready ? null : const Color(0xFFE5E5E8),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: ElevatedButton(
                    onPressed: _ready ? _verify : null,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.transparent,
                      disabledBackgroundColor: Colors.transparent,
                      shadowColor: Colors.transparent,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    child: _verifying
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2.2,
                              color: Colors.white,
                            ),
                          )
                        : Text(
                            'Verify and Link',
                            style: TextStyle(
                              color: _ready ? Colors.white : AppColors.textMuted,
                              fontWeight: FontWeight.w700,
                              fontSize: 14,
                            ),
                          ),
                  ),
                ),
              ),
              const SizedBox(height: 4),
              TextButton(
                onPressed: canResend ? _resend : null,
                child: Text(
                  _resending
                      ? 'Sending...'
                      : _secondsLeft > 0
                      ? 'Resend code in ${_secondsLeft}s'
                      : 'Didn’t get it? Resend code',
                  style: const TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              TextButton(
                onPressed: _verifying
                    ? null
                    : () => Navigator.of(context).pop(false),
                style: TextButton.styleFrom(foregroundColor: AppColors.textMuted),
                child: const Text('Cancel'),
              ),
              TextButton.icon(
                onPressed: _verifying ? null : _contactMbd,
                icon: const Icon(Icons.support_agent_rounded, size: 18),
                label: const Text('Contact the MBD Team'),
                style: TextButton.styleFrom(
                  foregroundColor: AppColors.accent_color,
                  textStyle: const TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              const Text(
                'No longer have this number? Contact the MBD Team for help, or '
                'choose “This Isn’t My Record” to sign up as a '
                'new donor.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: AppTextStyles.fontFamily,
                  fontSize: 10.5,
                  color: AppColors.textMuted,
                  height: 1.4,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
