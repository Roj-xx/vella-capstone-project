import 'dart:ui';

import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';


class TermsAndConditionsScreen extends StatefulWidget {
  /// Tinatawag kapag pinindot ng user ang "Accept". Kung hindi ibinigay,
  /// ang default behavior ay `Navigator.pop(context, true)`.
  final VoidCallback? onAccept;

  /// Tinatawag kapag pinindot ng user ang "Decline". Kung hindi ibinigay,
  /// ang default behavior ay `Navigator.pop(context, false)`.
  final VoidCallback? onDecline;

  const TermsAndConditionsScreen({
    super.key,
    this.onAccept,
    this.onDecline,
  });

  @override
  State<TermsAndConditionsScreen> createState() =>
      _TermsAndConditionsScreenState();
}

class _TermsAndConditionsScreenState extends State<TermsAndConditionsScreen>
    with SingleTickerProviderStateMixin {
  final ScrollController _scrollController = ScrollController();

  /// `true` kapag naabot na ng user ang dulo ng scrollable content —
  /// dito lang naging enabled ang Accept button.
  bool _hasReadToEnd = false;

  /// Controller para sa slide-up entrance animation ng floating action bar.
  late final AnimationController _barController;
  late final Animation<Offset> _barSlide;
  late final Animation<double> _barFade;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_handleScroll);

    // Sakaling maiksi lang ang laman (walang overflow / walang need mag
    // scroll), i-check agad kung "naabot" na agad ang dulo sa first frame.
    WidgetsBinding.instance.addPostFrameCallback((_) => _handleScroll());

    _barController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 450),
    );
    _barSlide = Tween<Offset>(
      begin: const Offset(0, 0.4),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _barController, curve: Curves.easeOutCubic));
    _barFade = CurvedAnimation(parent: _barController, curve: Curves.easeOut);

    // I-slide up ang floating bar pagkatapos mag-render ng unang frame.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _barController.forward();
    });
  }

  @override
  void dispose() {
    _scrollController.removeListener(_handleScroll);
    _scrollController.dispose();
    _barController.dispose();
    super.dispose();
  }

  void _handleScroll() {
    if (!_scrollController.hasClients) return;

    final position = _scrollController.position;
    // 24px threshold bago ang tunay na dulo — para hindi kailangang i-pixel
    // perfect ng user ang pag-scroll bago ma-unlock ang Accept button.
    final reachedEnd =
        position.pixels >= (position.maxScrollExtent - 24) ||
            position.maxScrollExtent <= 0;

    if (reachedEnd && !_hasReadToEnd) {
      setState(() => _hasReadToEnd = true);
    }
  }

  void _handleDecline() {
    if (widget.onDecline != null) {
      widget.onDecline!();
    } else {
      Navigator.of(context).pop(false);
    }
  }

  void _handleAccept() {
    if (!_hasReadToEnd) return;
    if (widget.onAccept != null) {
      widget.onAccept!();
    } else {
      Navigator.of(context).pop(true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      // Wala nang AppBar — ang red banner + scroll content na mismo ang
      // "header" ng screen.
      body: SafeArea(
        child: Stack(
          children: [
            _TermsContent(scrollController: _scrollController),
            Positioned(
              left: 20,
              right: 20,
              bottom: 16,
              child: SlideTransition(
                position: _barSlide,
                child: FadeTransition(
                  opacity: _barFade,
                  child: _LiquidGlassActionBar(
                    isAcceptEnabled: _hasReadToEnd,
                    onDecline: _handleDecline,
                    onAccept: _handleAccept,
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

/// Ang scrollable na katawan ng T&C — kasama na dito ang red banner
/// (hindi na ito fixed), pamagat, "Last Updated" line, at lahat ng
/// numbered sections. Bawat section ay unti-unting lumalabas (fade +
/// slight rise) habang ini-scroll pababa.
class _TermsContent extends StatefulWidget {
  final ScrollController scrollController;

  const _TermsContent({required this.scrollController});

  @override
  State<_TermsContent> createState() => _TermsContentState();
}

class _TermsContentState extends State<_TermsContent> {
  final List<GlobalKey> _sectionKeys =
      List.generate(_termsSections.length, (_) => GlobalKey());
  final Map<int, double> _revealFractions = {};

  @override
  void initState() {
    super.initState();
    widget.scrollController.addListener(_updateReveal);
    WidgetsBinding.instance.addPostFrameCallback((_) => _updateReveal());
  }

  @override
  void dispose() {
    widget.scrollController.removeListener(_updateReveal);
    super.dispose();
  }

  /// Kinukuha ang posisyon ng bawat section relative sa viewport at
  /// kino-compute kung gaano na ito "kalabas" (0 = di pa lumalabas,
  /// 1 = fully visible/naipakita na).
  void _updateReveal() {
    if (!mounted) return;
    final viewportBox = context.findRenderObject() as RenderBox?;
    if (viewportBox == null) return;
    final viewportHeight = viewportBox.size.height;

    bool changed = false;
    for (int i = 0; i < _sectionKeys.length; i++) {
      final ctx = _sectionKeys[i].currentContext;
      if (ctx == null) continue;
      final box = ctx.findRenderObject() as RenderBox?;
      if (box == null || !box.attached) continue;

      final position = box.localToGlobal(Offset.zero, ancestor: viewportBox);

      // Magsisimulang lumabas ang section kapag naabot na ito ng 88% ng
      // taas ng viewport, at fully visible na sa loob ng susunod na
      // ~120px na scroll.
      const revealStartFraction = 0.88;
      const revealDistance = 120.0;
      final threshold = viewportHeight * revealStartFraction;

      double fraction = (threshold - position.dy) / revealDistance;
      fraction = fraction.clamp(0.0, 1.0);

      if (_revealFractions[i] != fraction) {
        _revealFractions[i] = fraction;
        changed = true;
      }
    }
    if (changed && mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      controller: widget.scrollController,
      // Extra bottom padding para di ma-cover ng floating action bar
      // ang huling bahagi ng content.
      padding: const EdgeInsets.only(bottom: 130),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const _HelloBanner(),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 22, 20, 28),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Terms and Conditions',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: 20,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 5),
                Row(
                  children: [
                    Icon(Icons.access_time_rounded,
                        size: 11, color: AppColors.textSubtle),
                    const SizedBox(width: 4),
                    const Text(
                      'Last Updated: September 1, 2026',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: 10.5,
                        fontWeight: FontWeight.w500,
                        color: AppColors.textSubtle,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                for (int i = 0; i < _termsSections.length; i++) ...[
                  _RevealingSection(
                    key: _sectionKeys[i],
                    fraction: _revealFractions[i] ?? 0.0,
                    section: _termsSections[i],
                  ),
                  const SizedBox(height: 18),
                ],
                Center(
                  child: Text(
                    '— End of Terms and Conditions —',
                    style: TextStyle(
                      fontFamily: 'GoogleSans',
                      fontSize: 10,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textSubtle,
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

/// Ang pulang gradient card sa itaas na may "Hello!" greeting. Bahagi na
/// ito ng scrollable column (di na fixed/sticky), kaya nag-scroll pababa
/// kasama ng buong content.
class _HelloBanner extends StatelessWidget {
  const _HelloBanner();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: AppColors.accentLinearGradient,
        borderRadius: BorderRadius.only(
          bottomLeft: Radius.circular(32),
          bottomRight: Radius.circular(32),
        ),
        boxShadow: [
          BoxShadow(
            color: Color(0x29000000),
            blurRadius: 12,
            offset: Offset(0, 4),
          ),
        ],
      ),
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 22),
      child: const Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            'Hello!',
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 17,
              fontWeight: FontWeight.w700,
              color: Colors.white,
            ),
          ),
          SizedBox(height: 5),
          Text(
            'Before you can create an account, please read and accept '
            'our terms & conditions.',
            textAlign: TextAlign.justify,
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 12,
              fontWeight: FontWeight.w400,
              height: 1.4,
              color: Colors.white,
            ),
          ),
        ],
      ),
    );
  }
}

/// Nag-wrap sa isang `_TermsSectionView` para magbigay ng "reveal"
/// animation — fade in + slight upward rise habang tumataas ang
/// `fraction` (0 to 1) mula sa scroll position.
class _RevealingSection extends StatelessWidget {
  final double fraction;
  final _TermsSection section;

  const _RevealingSection({
    super.key,
    required this.fraction,
    required this.section,
  });

  @override
  Widget build(BuildContext context) {
    return Opacity(
      opacity: fraction,
      child: Transform.translate(
        offset: Offset(0, (1 - fraction) * 18),
        child: _TermsSectionView(section: section),
      ),
    );
  }
}

/// Isang numbered section ng T&C — bold ang title, justified ang body.
/// Kung may `bullets`, isa-render itong bulleted list sa ilalim ng body.
class _TermsSectionView extends StatelessWidget {
  final _TermsSection section;

  const _TermsSectionView({required this.section});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          '${section.number}. ${section.title}',
          style: const TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: 13,
            fontWeight: FontWeight.w700,
            color: AppColors.textPrimary,
            height: 1.4,
          ),
        ),
        if (section.body != null) ...[
          const SizedBox(height: 5),
          Text(
            section.body!,
            textAlign: TextAlign.justify,
            style: const TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 11.5,
              fontWeight: FontWeight.w400,
              height: 1.55,
              color: AppColors.textBody,
            ),
          ),
        ],
        if (section.bullets != null && section.bullets!.isNotEmpty) ...[
          const SizedBox(height: 7),
          Padding(
            // In-indent ang buong bullet list palayo sa kaliwang gilid
            // para hindi ito kapantay/kapareho ng level ng title at body
            // text sa itaas nito.
            padding: const EdgeInsets.only(left: 20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: section.bullets!
                  .map(
                    (bullet) => Padding(
                      padding: const EdgeInsets.only(bottom: 5),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Padding(
                            padding: EdgeInsets.only(top: 5.5, right: 8),
                            child: CircleAvatar(
                              radius: 2.2,
                              backgroundColor: AppColors.accent_color,
                            ),
                          ),
                          Expanded(
                            child: Text(
                              bullet,
                              textAlign: TextAlign.justify,
                              style: const TextStyle(
                                fontFamily: 'GoogleSans',
                                fontSize: 11.5,
                                fontWeight: FontWeight.w400,
                                height: 1.55,
                                color: AppColors.textBody,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  )
                  .toList(),
            ),
          ),
        ],
      ],
    );
  }
}

/// Ang floating "liquid glass" pill na naglalaman ng Decline at Accept
/// buttons. Lumulutang lang ito sa ibabaw ng content — walang full-width
/// na solid background/shadow container gaya ng dati.
class _LiquidGlassActionBar extends StatelessWidget {
  final bool isAcceptEnabled;
  final VoidCallback onDecline;
  final VoidCallback onAccept;

  const _LiquidGlassActionBar({
    required this.isAcceptEnabled,
    required this.onDecline,
    required this.onAccept,
  });

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(22),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 22, sigmaY: 22),
        child: Container(
          padding: const EdgeInsets.all(6),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(22),
            color: Colors.white.withValues(alpha: 0.55),
            border: Border.all(
              color: Colors.white.withValues(alpha: 0.6),
              width: 1,
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.08),
                blurRadius: 18,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          child: Row(
            children: [
              Expanded(child: _DeclineButton(onTap: onDecline)),
              const SizedBox(width: 8),
              Expanded(
                child: _AcceptButton(
                  enabled: isAcceptEnabled,
                  onTap: onAccept,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DeclineButton extends StatelessWidget {
  final VoidCallback onTap;

  const _DeclineButton({required this.onTap});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 42,
      child: Material(
        color: Colors.white.withValues(alpha: 0.45),
        borderRadius: BorderRadius.circular(18),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(18),
          child: const Center(
            child: Text(
              'Decline',
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: Color(0xFF7A8494),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _AcceptButton extends StatelessWidget {
  final bool enabled;
  final VoidCallback onTap;

  const _AcceptButton({required this.enabled, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 42,
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(18),
          // Kapag hindi pa na-unlock (hindi pa nababasa/na-scroll lahat),
          // flat/translucent gray ang itsura — kapag naka-unlock na,
          // lalabas ang parehong pulang gradient na ginagamit sa buong app.
          gradient: enabled ? AppColors.accentLinearGradient : null,
          color: enabled ? null : Colors.white.withValues(alpha: 0.35),
        ),
        child: Material(
          color: Colors.transparent,
          borderRadius: BorderRadius.circular(18),
          child: InkWell(
            onTap: enabled ? onTap : null,
            borderRadius: BorderRadius.circular(18),
            child: Center(
              child: Text(
                'Accept',
                style: TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: enabled ? Colors.white : const Color(0xFF98A2B3),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Simpleng data holder para sa bawat numbered section ng T&C.
class _TermsSection {
  final int number;
  final String title;
  final String? body;
  final List<String>? bullets;

  const _TermsSection({
    required this.number,
    required this.title,
    this.body,
    this.bullets,
  });
}

/// Buong laman ng VELLA Terms and Conditions, hango sa opisyal na T&C
/// document (base sa SRS ng system) — ito ang direktang ipinapakita sa
/// user sa screen na ito.
final List<_TermsSection> _termsSections = [
  const _TermsSection(
    number: 1,
    title: 'Introduction and Acceptance of Terms',
    body:
        'Welcome to VELLA — Virtual Enhanced Lifeline for Lifeblood '
        'Accessibility — a centralized web-based and mobile blood '
        'donation and management system designed to support the '
        'Provincial Health Office (PHO) and partner healthcare '
        'institutions in addressing blood supply–demand challenges '
        'within the province.\n\n'
        'By creating an account, registering as a donor, or otherwise '
        'accessing or using VELLA, you agree to be bound by these Terms '
        'and Conditions. If you do not agree with any part of these '
        'Terms, you must not use the App.',
  ),
  const _TermsSection(
    number: 2,
    title: 'Account Registration and Management',
    body:
        'To use VELLA\'s donor features, you must register an account '
        'through the mobile application by providing accurate, current, '
        'and complete information. You are responsible for maintaining '
        'the confidentiality of your login credentials and for all '
        'activities that occur under your account.',
    bullets: [
      'VELLA provides a password recovery feature — keep your registered contact information up to date.',
      'Administrators access a separate web-based portal using secure, role-based credentials with restricted functionality.',
      'VELLA may, in the future, expand access to include subscription-based access for external institutions.',
      'You may only maintain one donor account. Impersonation or false donor information is prohibited.',
    ],
  ),
  const _TermsSection(
    number: 3,
    title: 'Donor Profile Completion and Validation',
    body:
        'You may create and update a basic personal profile, and '
        'optionally submit additional donor-related information (e.g., '
        'blood type, medical history relevant to donation) for '
        'validation. Providing this information unlocks full donor '
        'features such as joining donation drives or responding to '
        'blood requests.',
    bullets: [
      'Your basic profile may be automatically matched against existing donor records — you will review and confirm any match.',
      'Depending on your information, your account may be Incomplete, Pending, Verified, or Rejected.',
      'Administrators review and approve or reject submitted profiles based on accuracy, completeness, and eligibility criteria.',
      'Submitting false, misleading, or fraudulent donor or medical information is strictly prohibited and may lead to suspension or termination.',
    ],
  ),
  const _TermsSection(
    number: 4,
    title: 'Donor Records and Data Management',
    body:
        'Administrators may view, create, and update donor records, '
        'including manually creating records for individuals without a '
        'VELLA account (e.g., walk-in donors). The System stores donor '
        'records — including personal, eligibility, and donation '
        'history information — to support accurate tracking and '
        'coordination of blood donation services. Records are updated '
        'upon administrator verification of completed donations.',
  ),
  const _TermsSection(
    number: 5,
    title: 'Donation Drives and Blood Requests',
    body:
        'Administrators may create, update, reschedule, or cancel '
        'donation drives and blood requests, which are published to '
        'donors within the App. To join a donation drive or respond to '
        'a blood request, you may be required to complete a '
        'pre-donation eligibility assessment, meet donation interval '
        'requirements, hold a verified donor status, and/or have a '
        'matching blood type.',
    bullets: [
      'The eligibility assessment is a preliminary screening tool only — it is not a medical diagnosis or a guarantee of fitness to donate.',
      'Final eligibility is determined by qualified medical personnel at the point of donation.',
      'Attendance is recorded upon confirmed presence; a donation is marked verified only upon administrator confirmation.',
      'Signing up to participate does not guarantee a donation will occur, as this is subject to on-site medical screening.',
    ],
  ),
  const _TermsSection(
    number: 6,
    title: 'Rewards and Achievements',
    body:
        'VELLA may grant non-monetary rewards, achievements, or '
        'recognitions based on verified donations or successful '
        'referrals. Rewards and points have no cash value, are '
        'non-transferable, and cannot be exchanged or redeemed for cash. '
        'VELLA reserves the right to modify, suspend, or revoke rewards '
        'obtained through fraudulent activity.',
  ),
  const _TermsSection(
    number: 7,
    title: 'Educational Content',
    body:
        'VELLA provides preloaded and periodically updated educational '
        'content related to blood donation for general informational '
        'purposes only. This content does not constitute medical advice '
        'and should not replace professional medical consultation. '
        'Content is managed by authorized administrators and may not be '
        'reproduced or distributed outside the App without consent.',
  ),
  const _TermsSection(
    number: 8,
    title: 'Notifications',
    body:
        'By registering an account, you consent to receive notifications '
        'relating to donation drives, blood requests, eligibility '
        'reminders, donation status updates, rewards, and other relevant '
        'platform updates. Notifications may be targeted based on your '
        'profile information (e.g., blood type, eligibility status). '
        'Some critical notifications may not be optional.',
  ),
  const _TermsSection(
    number: 9,
    title: 'Data Privacy',
    body:
        'VELLA collects and processes personal information, including '
        'sensitive health-related and blood donation data, in '
        'accordance with the Data Privacy Act of 2012 (Republic Act No. '
        '10173) and its Implementing Rules and Regulations. Your '
        'information is used solely for purposes directly related to '
        'donor verification, coordination of donation activities, and '
        'reporting for the Provincial Health Office and partner '
        'institutions.\n\n'
        'Full details on how your data is collected, used, stored, and '
        'protected — as well as your rights as a data subject — are set '
        'out in our separate Privacy Policy, which forms part of these '
        'Terms by reference.',
  ),
  const _TermsSection(
    number: 10,
    title: 'User Conduct',
    body: 'You agree not to:',
    bullets: [
      'Provide false, fraudulent, or misleading personal, medical, or donor information.',
      'Attempt to gain unauthorized access to another user\'s account or to administrative functions.',
      'Interfere with, disrupt, or attempt to circumvent the security or proper functioning of the System.',
      'Use the App for any unlawful purpose or in violation of applicable law.',
      'Misuse the rewards or referral system through fraudulent sign-ups or false donation claims.',
    ],
  ),
  const _TermsSection(
    number: 11,
    title: 'Intellectual Property',
    body:
        'All content, trademarks, logos, and materials available through '
        'VELLA — excluding user-submitted personal data — are the '
        'property of the Provincial Health Office, partner healthcare '
        'institutions, or their licensors. You may not reproduce, '
        'distribute, or create derivative works from this content '
        'without prior written consent.',
  ),
  const _TermsSection(
    number: 12,
    title: 'Disclaimers and Limitation of Liability',
    body:
        'VELLA is provided on an "as is" and "as available" basis. '
        'VELLA is a coordination and information tool — it does not '
        'replace professional medical judgment. Final eligibility to '
        'donate blood, and the safety of any donation, is determined by '
        'qualified medical personnel at the point of donation. To the '
        'fullest extent permitted by law, VELLA and its partner '
        'institutions shall not be liable for indirect, incidental, or '
        'consequential damages arising from your use of the App, except '
        'where such liability arises from gross negligence or willful '
        'misconduct.',
  ),
  const _TermsSection(
    number: 13,
    title: 'Account Suspension and Termination',
    body:
        'We reserve the right to suspend or terminate your account if '
        'you violate these Terms, provide fraudulent information, or '
        'engage in conduct that compromises the integrity of the System '
        'or the safety of the blood donation process. You may request '
        'the deactivation or deletion of your account at any time, '
        'subject to applicable record-retention requirements under law.',
  ),
  const _TermsSection(
    number: 14,
    title: 'Changes to These Terms',
    body:
        'We may update these Terms from time to time to reflect changes '
        'in the System\'s features, legal requirements, or operational '
        'needs. Material changes will be communicated through the App '
        'or via your registered contact information. Continued use of '
        'VELLA after such changes constitutes your acceptance of the '
        'updated Terms.',
  ),
  const _TermsSection(
    number: 15,
    title: 'Governing Law and Dispute Resolution',
    body:
        'These Terms shall be governed by and construed in accordance '
        'with the laws of the Republic of the Philippines. Any disputes '
        'shall first be addressed through good-faith consultation with '
        'the Provincial Health Office, and if unresolved, shall be '
        'subject to the jurisdiction of the appropriate courts within '
        'the province.',
  ),
  const _TermsSection(
    number: 16,
    title: 'Contact Information',
    body:
        'For questions, concerns, or requests relating to these Terms, '
        'please contact the Provincial Health Office through the '
        'contact details provided within the App or on official PHO '
        'communication channels.',
  ),
];