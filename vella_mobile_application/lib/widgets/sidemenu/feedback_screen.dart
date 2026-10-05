import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/theme.dart';
import '../../core/utils/app_snackbar.dart';
import '../../services/feedback_service.dart';

/// Feedback page — in-app star rating + comment na nakikita ng admin sa web
/// portal. Kapag may feedback na ang user, ipinapakita ang "already sent"
/// state na may option na magpadala ulit. Ang VELLA Facebook Page card ay
/// nananatili sa pinakababa para direktang buksan ang Facebook page.
class FeedbackScreen extends StatefulWidget {
  const FeedbackScreen({super.key});

  static const String _facebookUrl =
      'https://www.facebook.com/vella.savinglives';

  @override
  State<FeedbackScreen> createState() => _FeedbackScreenState();
}

class _FeedbackScreenState extends State<FeedbackScreen> {
  final TextEditingController _commentController = TextEditingController();

  bool _loading = true;
  bool _error = false;

  AppFeedback? _existing;
  int _rating = 0;
  bool _submitting = false;
  bool _showForm = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _commentController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = false;
    });

    try {
      final feedback = await FeedbackService.getMyFeedback();
      if (!mounted) return;
      setState(() {
        _existing = feedback;
        _rating = feedback?.rating ?? 0;
        _commentController.text =
            (feedback?.comment ?? '').isEmpty ? '' : feedback!.comment;
        _loading = false;
        _showForm = feedback == null;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = true;
        _loading = false;
      });
    }
  }

  Future<void> _openFacebook() async {
    try {
      await launchUrl(
        Uri.parse(FeedbackScreen._facebookUrl),
        mode: LaunchMode.externalApplication,
      );
    } catch (_) {
      if (!mounted) return;
      showAppSnackBar(
        context,
        message: 'Unable to open Facebook right now. Please try again.',
      );
    }
  }

  Future<void> _submit() async {
    if (_rating == 0) {
      showAppSnackBar(
        context,
        message: 'Please select a star rating before submitting.',
        icon: Icons.info_outline_rounded,
        iconColor: const Color(0xFF98A2B3),
      );
      return;
    }

    if (_commentController.text.trim().length > 500) {
      showAppSnackBar(
        context,
        message: 'Comment is limited to 500 characters.',
        icon: Icons.info_outline_rounded,
        iconColor: const Color(0xFF98A2B3),
      );
      return;
    }

    setState(() => _submitting = true);

    try {
      final feedback = await FeedbackService.submit(
        rating: _rating,
        comment: _commentController.text.trim(),
      );

      if (!mounted) return;
      setState(() {
        _existing = feedback;
        _submitting = false;
        _showForm = false;
      });

      showAppSnackBar(
        context,
        message: 'Thank you! Your feedback has been sent.',
        icon: Icons.check_circle_rounded,
        iconColor: const Color(0xFF16C15D),
      );
    } catch (error) {
      if (!mounted) return;
      setState(() => _submitting = false);
      showAppSnackBar(
        context,
        message: error.toString().replaceFirst('Exception: ', ''),
        icon: Icons.error_outline_rounded,
        iconColor: const Color(0xFFD92D20),
      );
    }
  }

  Future<void> _submitAgain() async {
    showAppSnackBar(
      context,
      message: 'Established thanks to your feedback! Please rate again.',
      icon: Icons.star_rounded,
      iconColor: const Color(0xFFF2B21B),
    );
    setState(() {
      _showForm = true;
      _rating = _existing?.rating ?? 0;
      _commentController.text = _existing?.comment ?? '';
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(
            Icons.arrow_back_ios_new_rounded,
            color: Color(0xFF101828),
            size: 20,
          ),
          onPressed: () => Navigator.pop(context),
        ),
        title: const Text(
          'Send Feedback',
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: 16,
            fontWeight: FontWeight.w700,
            color: Color(0xFF101828),
          ),
        ),
        centerTitle: true,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // ----- HEADER: Help Us Improve -----
              Container(
                width: 84,
                height: 84,
                alignment: Alignment.center,
                decoration: const BoxDecoration(
                  color: Color(0xFFFFF1F1),
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.chat_bubble_outline_rounded,
                  color: Color(0xFFB42318),
                  size: 38,
                ),
              ),
              const SizedBox(height: 20),
              const Text(
                'Help Us Improve',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 18,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF101828),
                ),
              ),
              const SizedBox(height: 10),
              const Text(
                'Your feedback helps us build a better VELLA for everyone. '
                'Rate your experience and tell us what we can do better.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 13,
                  height: 1.5,
                  color: Color(0xFF667085),
                ),
              ),
              const SizedBox(height: 28),

              // ----- BODY: loading / error / form -----
              if (_loading)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 48),
                  child: Center(
                    child: CircularProgressIndicator(
                      color: AppColors.accent_color,
                      strokeWidth: 3,
                    ),
                  ),
                )
              else if (_error)
                _ErrorCard(onRetry: _load)
              else if (_existing != null && !_showForm)
                _AlreadySentCard(
                  feedback: _existing!,
                  onSubmitAgain: _submitAgain,
                )
              else
                _FeedbackForm(
                  controller: _commentController,
                  rating: _rating,
                  submitting: _submitting,
                  onRatingChanged: (value) => setState(() => _rating = value),
                  onSubmit: _submit,
                ),

              const SizedBox(height: 24),

              // ----- CONTACT US (existing Facebook) -----
              const Text(
                'Prefer to talk to us directly?',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 13,
                  color: Color(0xFF98A2B3),
                ),
              ),
              const SizedBox(height: 10),
              Material(
                color: Colors.white,
                borderRadius: BorderRadius.circular(20),
                child: InkWell(
                  onTap: _openFacebook,
                  borderRadius: BorderRadius.circular(20),
                  child: Ink(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(20),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.02),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 48,
                          height: 48,
                          decoration: BoxDecoration(
                            gradient: AppColors.accentLinearGradient,
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: const Icon(
                            Icons.message_rounded,
                            color: Colors.white,
                            size: 24,
                          ),
                        ),
                        const SizedBox(width: 14),
                        const Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'VELLA Facebook Page',
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: 14,
                                  fontWeight: FontWeight.w700,
                                  color: Color(0xFF101828),
                                ),
                              ),
                              SizedBox(height: 3),
                              Text(
                                'facebook.com/vella.savinglives',
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: 12,
                                  color: Color(0xFF98A2B3),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const Icon(
                          Icons.chevron_right_rounded,
                          color: Color(0xFF98A2B3),
                          size: 22,
                        ),
                      ],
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
}

/// Form para sa star rating + comment + submit button.
class _FeedbackForm extends StatelessWidget {
  final TextEditingController controller;
  final int rating;
  final bool submitting;
  final ValueChanged<int> onRatingChanged;
  final VoidCallback onSubmit;

  const _FeedbackForm({
    required this.controller,
    required this.rating,
    required this.submitting,
    required this.onRatingChanged,
    required this.onSubmit,
  });

  @override
  Widget build(BuildContext context) {
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: const Duration(milliseconds: 400),
      curve: Curves.easeOutCubic,
      builder: (context, value, child) {
        return Opacity(
          opacity: value,
          child: Transform.translate(
            offset: Offset(0, 16 * (1 - value)),
            child: child,
          ),
        );
      },
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.02),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Column(
              children: [
                const Text(
                  'How was your VELLA experience?',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF101828),
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  _ratingLabel(rating),
                  style: const TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 12,
                    color: Color(0xFF98A2B3),
                  ),
                ),
                const SizedBox(height: 14),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: List.generate(5, (index) {
                    final starIndex = index + 1;
                    final filled = starIndex <= rating;
                    return _StarButton(
                      index: starIndex,
                      filled: filled,
                      onTap: () => onRatingChanged(starIndex),
                    );
                  }),
                ),
                const SizedBox(height: 4),
                const Text(
                  'Tap a star to rate',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 11,
                    color: Color(0xFFC4C9D2),
                  ),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: controller,
                  minLines: 3,
                  maxLines: 5,
                  maxLength: 500,
                  style: const TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 14,
                    height: 1.4,
                    color: Color(0xFF222222),
                  ),
                  decoration: InputDecoration(
                    hintText: 'Share additional comments here...',
                    hintStyle: const TextStyle(
                      fontFamily: 'GoogleSans',
                      color: Color(0xFF98A2B3),
                      fontSize: 13,
                    ),
                    counterStyle: const TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: 11,
                      color: Color(0xFFC4C9D2),
                    ),
                    filled: true,
                    fillColor: const Color(0xFFF7F7F7),
                    contentPadding: const EdgeInsets.all(14),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: const BorderSide(color: Color(0xFFE4E7EC)),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: const BorderSide(color: Color(0xFFE4E7EC)),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: const BorderSide(
                        color: AppColors.accent_color,
                        width: 1.2,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          SizedBox(
            height: 52,
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: AppColors.accentLinearGradient,
                borderRadius: BorderRadius.circular(16),
              ),
              child: ElevatedButton(
                onPressed: submitting ? null : onSubmit,
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.transparent,
                  disabledBackgroundColor: Colors.transparent,
                  shadowColor: Colors.transparent,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                ),
                child: submitting
                    ? const SizedBox(
                        width: 22,
                        height: 22,
                        child: CircularProgressIndicator(
                          color: Colors.white,
                          strokeWidth: 2.5,
                        ),
                      )
                    : const Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            Icons.send_rounded,
                            color: Colors.white,
                            size: 18,
                          ),
                          SizedBox(width: 8),
                          Text(
                            'Submit Feedback',
                            style: TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w700,
                              fontSize: 15,
                              fontFamily: 'GoogleSans',
                            ),
                          ),
                        ],
                      ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  String _ratingLabel(int value) {
    switch (value) {
      case 1:
        return 'Poor';
      case 2:
        return 'Fair';
      case 3:
        return 'Good';
      case 4:
        return 'Very Good';
      case 5:
        return 'Excellent';
      default:
        return 'Tap a star to rate';
    }
  }
}

/// Indibidwal na star na may maliit na grow/gurang animation.
class _StarButton extends StatefulWidget {
  final int index;
  final bool filled;
  final VoidCallback onTap;

  const _StarButton({
    required this.index,
    required this.filled,
    required this.onTap,
  });

  @override
  State<_StarButton> createState() => _StarButtonState();
}

class _StarButtonState extends State<_StarButton> {
  @override
  Widget build(BuildContext context) {
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0.6, end: 1),
      duration: Duration(milliseconds: 120 + widget.index * 40),
      curve: Curves.easeOutBack,
      builder: (context, scale, child) {
        return Transform.scale(scale: scale, child: child);
      },
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 3),
        child: GestureDetector(
          onTap: widget.onTap,
          behavior: HitTestBehavior.opaque,
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 180),
            switchInCurve: Curves.easeOutBack,
            switchOutCurve: Curves.easeIn,
            transitionBuilder: (child, animation) =>
                ScaleTransition(scale: animation, child: child),
            child: Icon(
              widget.filled
                  ? Icons.star_rounded
                  : Icons.star_border_rounded,
              key: ValueKey<bool>(widget.filled),
              size: 38,
              color: widget.filled
                  ? const Color(0xFFF2B21B)
                  : const Color(0xFFDDE1E8),
            ),
          ),
        ),
      ),
    );
  }
}

/// Card na ipinapakita kapag may feedback na ang user.
class _AlreadySentCard extends StatelessWidget {
  final AppFeedback feedback;
  final VoidCallback onSubmitAgain;

  const _AlreadySentCard({
    required this.feedback,
    required this.onSubmitAgain,
  });

  @override
  Widget build(BuildContext context) {
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: const Duration(milliseconds: 400),
      curve: Curves.easeOutCubic,
      builder: (context, value, child) {
        return Opacity(
          opacity: value,
          child: Transform.translate(
            offset: Offset(0, 16 * (1 - value)),
            child: child,
          ),
        );
      },
      child: Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.02),
              blurRadius: 10,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Column(
          children: [
            Container(
              width: 56,
              height: 56,
              alignment: Alignment.center,
              decoration: const BoxDecoration(
                color: Color(0xFFECFDF3),
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.check_rounded,
                color: Color(0xFF027A48),
                size: 30,
              ),
            ),
            const SizedBox(height: 14),
            const Text(
              'You\'ve already sent your feedback',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 15,
                fontWeight: FontWeight.w700,
                color: Color(0xFF101828),
              ),
            ),
            const SizedBox(height: 8),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(5, (index) {
                final filled = index + 1 <= feedback.rating;
                return Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 1.5),
                  child: Icon(
                    filled
                        ? Icons.star_rounded
                        : Icons.star_border_rounded,
                    size: 22,
                    color: filled
                        ? const Color(0xFFF2B21B)
                        : const Color(0xFFDDE1E8),
                  ),
                );
              }),
            ),
            if (feedback.comment.isNotEmpty) ...[
              const SizedBox(height: 10),
                      Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFF7F7F7),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  feedback.comment,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 13,
                    height: 1.45,
                    color: Color(0xFF475467),
                  ),
                ),
              ),
            ],
            const SizedBox(height: 18),
            SizedBox(
              height: 48,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: AppColors.accentLinearGradient,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: ElevatedButton(
                  onPressed: onSubmitAgain,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.transparent,
                    disabledBackgroundColor: Colors.transparent,
                    shadowColor: Colors.transparent,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  child: const Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.edit_rounded,
                        color: Colors.white,
                        size: 18,
                      ),
                      SizedBox(width: 8),
                      Text(
                        'Send Again',
                        style: TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.w700,
                          fontSize: 14,
                          fontFamily: 'GoogleSans',
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ErrorCard extends StatelessWidget {
  final VoidCallback onRetry;

  const _ErrorCard({required this.onRetry});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.02),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: [
          const Icon(
            Icons.cloud_off_rounded,
            color: Color(0xFF98A2B3),
            size: 40,
          ),
          const SizedBox(height: 12),
          const Text(
            'Unable to load feedback',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 15,
              fontWeight: FontWeight.w700,
              color: Color(0xFF101828),
            ),
          ),
          const SizedBox(height: 6),
          const Text(
            'Please check your connection and try again.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 13,
              color: Color(0xFF667085),
            ),
          ),
          const SizedBox(height: 18),
          SizedBox(
            height: 46,
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: AppColors.accentLinearGradient,
                borderRadius: BorderRadius.circular(14),
              ),
              child: ElevatedButton(
                onPressed: onRetry,
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.transparent,
                  disabledBackgroundColor: Colors.transparent,
                  shadowColor: Colors.transparent,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                child: const Text(
                  'Retry',
                  style: TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                    fontFamily: 'GoogleSans',
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}