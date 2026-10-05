import 'dart:ui';
import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';

class TermsAndConditionsScreen extends StatefulWidget {
  /// Called when the user accepts the EULA and Terms.
  /// If not provided, the default behavior is Navigator.pop(context, true).
  final VoidCallback? onAccept;

  /// Called when the user declines the EULA and Terms.
  /// If not provided, the default behavior is Navigator.pop(context, false).
  final VoidCallback? onDecline;

  /// View-only mode (e.g. opened from Privacy & Security): hides the
  /// Accept/Decline bar and shows only a back button. Consent is already
  /// given by having an account, so the user only needs to read.
  final bool readOnly;

  const TermsAndConditionsScreen({
    super.key,
    this.onAccept,
    this.onDecline,
    this.readOnly = false,
  });

  @override
  State<TermsAndConditionsScreen> createState() =>
      _TermsAndConditionsScreenState();
}

class _TermsAndConditionsScreenState
    extends State<TermsAndConditionsScreen>
    with SingleTickerProviderStateMixin {
  final ScrollController _scrollController = ScrollController();

  /// The Accept button becomes enabled only after the user reaches
  /// the end of the agreement.
  bool _hasReadToEnd = false;

  late final AnimationController _barController;
  late final Animation<Offset> _barSlide;
  late final Animation<double> _barFade;

  @override
  void initState() {
    super.initState();

    _scrollController.addListener(_handleScroll);

    WidgetsBinding.instance.addPostFrameCallback((_) {
      _handleScroll();
    });

    _barController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 450),
    );

    _barSlide = Tween<Offset>(
      begin: const Offset(0, 0.4),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(
        parent: _barController,
        curve: Curves.easeOutCubic,
      ),
    );

    _barFade = CurvedAnimation(
      parent: _barController,
      curve: Curves.easeOut,
    );

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        _barController.forward();
      }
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

    final reachedEnd =
        position.pixels >= (position.maxScrollExtent - 24) ||
            position.maxScrollExtent <= 0;

    if (reachedEnd && !_hasReadToEnd) {
      setState(() {
        _hasReadToEnd = true;
      });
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
      body: SafeArea(
        child: Stack(
          children: [
            _TermsContent(
              scrollController: _scrollController,
              readOnly: widget.readOnly,
            ),
            if (!widget.readOnly)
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
            if (widget.readOnly)
              Positioned(
                top: 12,
                left: 16,
                child: Material(
                  color: Colors.transparent,
                  child: InkWell(
                    onTap: () => Navigator.pop(context),
                    borderRadius: BorderRadius.circular(999),
                    child: const Icon(
                      Icons.arrow_back_ios_new_rounded,
                      color: Color(0xFF101828),
                      size: 20,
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

/// Scrollable EULA and Terms content.
class _TermsContent extends StatefulWidget {
  final ScrollController scrollController;
  final bool readOnly;

  const _TermsContent({
    required this.scrollController,
    this.readOnly = false,
  });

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

    WidgetsBinding.instance.addPostFrameCallback((_) {
      _updateReveal();
    });
  }

  @override
  void dispose() {
    widget.scrollController.removeListener(_updateReveal);
    super.dispose();
  }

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

      final position = box.localToGlobal(
        Offset.zero,
        ancestor: viewportBox,
      );

      const revealStartFraction = 0.88;
      const revealDistance = 120.0;

      final threshold = viewportHeight * revealStartFraction;

      double fraction =
          (threshold - position.dy) / revealDistance;

      fraction = fraction.clamp(0.0, 1.0);

      if (_revealFractions[i] != fraction) {
        _revealFractions[i] = fraction;
        changed = true;
      }
    }

    if (changed && mounted) {
      setState(() {});
    }
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      controller: widget.scrollController,
      padding: EdgeInsets.only(
        bottom: widget.readOnly ? 48 : 130,
        top: widget.readOnly ? 56 : 0,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _HelloBanner(readOnly: widget.readOnly),

          Padding(
            padding: const EdgeInsets.fromLTRB(
              20,
              22,
              20,
              28,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'VELLA End-User License Agreement',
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
                    const Icon(
                      Icons.access_time_rounded,
                      size: 11,
                      color: AppColors.textSubtle,
                    ),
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
                    '— End of EULA and Terms —',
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

/// Top greeting banner.
class _HelloBanner extends StatelessWidget {
  final bool readOnly;

  const _HelloBanner({this.readOnly = false});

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
      padding: const EdgeInsets.fromLTRB(
        20,
        16,
        20,
        22,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            readOnly ? 'VELLA Terms & Conditions' : 'Hello!',
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: 17,
              fontWeight: FontWeight.w700,
              color: Colors.white,
            ),
          ),
          SizedBox(height: 5),
          Text(
            readOnly
                ? 'This is the VELLA End-User License Agreement, Terms '
                    'and Conditions, and Privacy Policy that you accepted '
                    'when you created your account.'
                : 'Before you can create an account, please read and '
                    'accept the VELLA End-User License Agreement, Terms '
                    'and Conditions, and Privacy Policy.',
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

/// Animated section wrapper.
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
        offset: Offset(
          0,
          (1 - fraction) * 18,
        ),
        child: _TermsSectionView(
          section: section,
        ),
      ),
    );
  }
}

/// Individual agreement section.
class _TermsSectionView extends StatelessWidget {
  final _TermsSection section;

  const _TermsSectionView({
    required this.section,
  });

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

        if (section.bullets != null &&
            section.bullets!.isNotEmpty) ...[
          const SizedBox(height: 7),

          Padding(
            padding: const EdgeInsets.only(left: 20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: section.bullets!
                  .map(
                    (bullet) => Padding(
                      padding: const EdgeInsets.only(bottom: 5),
                      child: Row(
                        crossAxisAlignment:
                            CrossAxisAlignment.start,
                        children: [
                          const Padding(
                            padding: EdgeInsets.only(
                              top: 5.5,
                              right: 8,
                            ),
                            child: CircleAvatar(
                              radius: 2.2,
                              backgroundColor:
                                  AppColors.accent_color,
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

/// Floating glass action bar.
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
        filter: ImageFilter.blur(
          sigmaX: 22,
          sigmaY: 22,
        ),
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
              Expanded(
                child: _DeclineButton(
                  onTap: onDecline,
                ),
              ),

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

  const _DeclineButton({
    required this.onTap,
  });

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

  const _AcceptButton({
    required this.enabled,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 42,
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(18),
          gradient:
              enabled ? AppColors.accentLinearGradient : null,
          color:
              enabled
                  ? null
                  : Colors.white.withValues(alpha: 0.35),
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
                  color: enabled
                      ? Colors.white
                      : const Color(0xFF98A2B3),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Data model for each agreement section.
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

/// -------------------------------------------------------------------------
/// VELLA EULA / TERMS / PRIVACY CONTENT
/// -------------------------------------------------------------------------

final List<_TermsSection> _termsSections = [
  const _TermsSection(
    number: 1,
    title: 'Acceptance and License Grant',
    body:
        'Welcome to VELLA — Virtual Enhanced Lifeline for Lifeblood '
        'Accessibility — a mobile and web-based blood donation and '
        'management system designed to support the Provincial Health '
        'Office (PHO), Marinduque Provincial Hospital (MPH), partner '
        'healthcare institutions, and registered blood donors.\n\n'
        'By downloading, installing, accessing, creating an account '
        'for, or using VELLA, you acknowledge that you have read, '
        'understood, and agree to be bound by this End-User License '
        'Agreement (EULA), these Terms and Conditions, and the '
        'applicable Privacy Policy. If you do not agree to these '
        'terms, you must not access or use the System.\n\n'
        'Subject to your compliance with these terms, the VELLA '
        'project team grants you a limited, non-exclusive, '
        'non-transferable, non-sublicensable, and revocable license '
        'to access and use VELLA solely for its intended purposes.',
  ),

  const _TermsSection(
    number: 2,
    title: 'Nature and Purpose of VELLA',
    body:
        'VELLA is a technology platform developed to facilitate '
        'blood donation coordination, donor registration, donor '
        'record management, donation-drive participation, blood '
        'request coordination, educational information, and related '
        'administrative functions.\n\n'
        'VELLA is intended to support, and not replace, the work of '
        'qualified healthcare professionals and authorized '
        'administrators. Information displayed through the System '
        'should not be interpreted as a medical diagnosis, medical '
        'prescription, or professional medical advice.',
  ),

  const _TermsSection(
    number: 3,
    title: 'Account Registration and Security',
    body:
        'To access donor features, you must create an account and '
        'provide accurate, current, and complete information. You '
        'are responsible for maintaining the confidentiality of '
        'your account credentials and for activities performed '
        'through your account.',
    bullets: [
      'You must provide truthful and accurate information during registration.',
      'You must not impersonate another person or create an account using another person\'s identity.',
      'You must not share your password or intentionally provide access to your account to unauthorized individuals.',
      'You should immediately report suspected unauthorized access or account compromise.',
      'You may only maintain one donor account unless otherwise authorized by the System administrators.',
    ],
  ),

  const _TermsSection(
    number: 4,
    title: 'Donor Profile and Validation',
    body:
        'Registered donors may create and update their personal '
        'profile and may submit additional donor-related information '
        'for validation. Depending on the information submitted and '
        'the result of administrative review, an account may be '
        'classified as Incomplete, Pending, Verified, or Rejected.',
    bullets: [
      'Information submitted by donors may be reviewed by authorized administrators.',
      'Basic information may be matched against existing donor records to reduce duplicate records.',
      'You are responsible for reviewing the accuracy of information associated with your account.',
      'False, misleading, fraudulent, or intentionally inaccurate information may result in suspension or termination.',
      'Verification of an account does not guarantee that a person is medically eligible to donate blood.',
    ],
  ),

  const _TermsSection(
    number: 5,
    title: 'Donor Records and Donation History',
    body:
        'VELLA may maintain donor records and donation history to '
        'support the coordination and monitoring of blood donation '
        'activities. Authorized administrators may create or update '
        'records, including records for individuals who participate '
        'in donation activities without having a VELLA account.\n\n'
        'Donation records are intended to reflect verified '
        'information supplied or confirmed by authorized personnel. '
        'Users must not attempt to manipulate, falsify, or interfere '
        'with donation records.',
  ),

  const _TermsSection(
    number: 6,
    title: 'Donation Drives and Blood Requests',
    body:
        'Authorized administrators may publish, update, reschedule, '
        'or cancel blood donation drives and blood requests through '
        'VELLA. Registered donors may participate in available '
        'activities subject to applicable eligibility requirements.',
    bullets: [
      'Pre-donation assessments provided through VELLA are preliminary screening tools only.',
      'A preliminary assessment does not constitute a medical diagnosis or guarantee eligibility to donate.',
      'Final eligibility is determined by qualified medical personnel during the actual donation screening process.',
      'Registering for a donation drive does not guarantee that a donation will occur.',
      'Responding to a blood request does not guarantee that the donor will ultimately be selected or medically cleared.',
      'Donation information may be updated only after appropriate confirmation or verification by authorized personnel.',
    ],
  ),

  const _TermsSection(
    number: 7,
    title: 'Rewards and Achievements',
    body:
        'VELLA may provide non-monetary rewards, achievements, '
        'recognitions, or similar features based on verified '
        'donations or other qualifying activities.\n\n'
        'Rewards, points, badges, and achievements have no inherent '
        'cash value unless expressly stated otherwise by an '
        'authorized program administrator. VELLA may modify, '
        'suspend, correct, or revoke rewards associated with '
        'fraudulent, duplicated, or invalid activities.',
  ),

  const _TermsSection(
    number: 8,
    title: 'Educational and Informational Content',
    body:
        'VELLA may provide educational materials and informational '
        'content relating to blood donation, donor preparation, '
        'eligibility, and related topics.\n\n'
        'Such content is provided for general informational purposes '
        'and does not constitute professional medical advice. Users '
        'should consult qualified healthcare professionals for '
        'individual medical concerns or decisions.',
  ),

  const _TermsSection(
    number: 9,
    title: 'Notifications and Communications',
    body:
        'By creating an account, you may receive service-related '
        'communications necessary for the operation of VELLA, '
        'including donation-drive announcements, blood-request '
        'notifications, eligibility reminders, donation status '
        'updates, account notifications, security notices, and '
        'important system updates.\n\n'
        'Where notification preferences are available, users may '
        'manage optional notifications through the App. Certain '
        'operational, security, or service-related communications '
        'may remain necessary for the proper functioning of the '
        'account.',
  ),

  const _TermsSection(
    number: 10,
    title: 'Privacy and Protection of Personal Information',
    body:
        'VELLA collects and processes personal information and, '
        'where necessary for its intended functions, sensitive '
        'personal information such as health and blood '
        'donation-related information.\n\n'
        'The processing of personal information shall be conducted '
        'in accordance with Republic Act No. 10173, also known as '
        'the Data Privacy Act of 2012, its Implementing Rules and '
        'Regulations, and applicable privacy regulations and '
        'issuances.\n\n'
        'Information may be processed for purposes including account '
        'management, donor verification, donation-drive '
        'coordination, blood-request coordination, donation history '
        'management, eligibility screening support, notifications, '
        'reporting, system security, and other purposes necessary '
        'for the lawful operation and improvement of VELLA.\n\n'
        'VELLA follows the principle that personal information '
        'collected should be relevant and reasonably necessary for '
        'the declared and legitimate purposes of processing.\n\n'
        'For complete information regarding the categories of '
        'information collected, purposes and lawful bases of '
        'processing, recipients, retention periods, security '
        'measures, data-subject rights, and privacy-related '
        'procedures, please refer to the VELLA Privacy Policy.',
  ),

  const _TermsSection(
    number: 11,
    title: 'Ongoing Project, Research, Demonstration, and Presentation',
    body:
        'VELLA is an ongoing technology project that may undergo '
        'continued development, testing, evaluation, improvement, '
        'and refinement. As part of the development and evaluation '
        'of the System, VELLA may be demonstrated or presented in '
        'academic, technical, institutional, research, or project '
        'related settings.\n\n'
        'When presenting or demonstrating VELLA, reasonable measures '
        'shall be taken to protect personal information and prevent '
        'unnecessary disclosure of identifiable donor information. '
        'Where practical, presentations, demonstrations, reports, '
        'screenshots, videos, publications, and other project '
        'materials shall use anonymized, de-identified, aggregated, '
        'or simulated information rather than identifiable personal '
        'data.\n\n'
        'Personal information shall not be intentionally disclosed '
        'in project presentations merely for demonstration purposes '
        'where such disclosure is unnecessary to demonstrate the '
        'functionality of the technology.\n\n'
        'The purpose of presenting VELLA is to demonstrate and '
        'evaluate the functionality, capabilities, innovation, and '
        'potential applications of the technology and not to expose '
        'or publicly disclose the personal information of its users.',
  ),

  const _TermsSection(
    number: 12,
    title: 'User Responsibilities and Prohibited Conduct',
    body:
        'By using VELLA, you agree to use the System responsibly, '
        'lawfully, and only for its intended purposes.',
    bullets: [
      'Provide accurate and truthful personal, donor, and medical information.',
      'Do not attempt to access another person\'s account or information without authorization.',
      'Do not attempt to access administrative functions without authorization.',
      'Do not interfere with, disrupt, damage, or circumvent the security or operation of VELLA.',
      'Do not use VELLA for unlawful, fraudulent, abusive, or malicious activities.',
      'Do not intentionally submit false donation information or manipulate rewards and achievements.',
      'Do not collect, copy, disclose, or distribute another user\'s personal information without authorization.',
      'Do not use information obtained through VELLA for purposes unrelated to the legitimate operation of the System.',
    ],
  ),

  const _TermsSection(
    number: 13,
    title: 'Intellectual Property and Software Ownership',
    body:
        'VELLA — Virtual Enhanced Lifeline for Lifeblood '
        'Accessibility — including its software, source code, '
        'system architecture, user interface, design elements, '
        'documentation, branding, and other proprietary materials '
        'is owned by the VELLA project team and/or its lawful '
        'licensors, unless otherwise expressly identified.\n\n'
        'The Provincial Health Office (PHO), Marinduque Provincial '
        'Hospital (MPH), partner institutions, administrators, and '
        'users are granted only the rights necessary to access and '
        'use VELLA for its intended purposes. Use of VELLA does not '
        'transfer ownership of the software or intellectual '
        'property to any user or participating institution.\n\n'
        'User-submitted personal information remains subject to '
        'applicable data privacy laws and does not become the '
        'property of the VELLA project team merely because it is '
        'submitted to the System.',
  ),

  const _TermsSection(
    number: 14,
    title: 'License Restrictions',
    body:
        'Except as expressly permitted by this EULA or applicable '
        'law, you may not:',
    bullets: [
      'Copy, reproduce, distribute, publish, or commercially exploit VELLA or any portion of the System without authorization.',
      'Modify, adapt, translate, or create derivative works based on the System without authorization.',
      'Reverse engineer, decompile, disassemble, or attempt to obtain the source code of the System.',
      'Rent, lease, sell, sublicense, transfer, or provide unauthorized access to VELLA.',
      'Remove, alter, or conceal copyright, trademark, ownership, or proprietary notices contained in the System.',
      'Attempt to bypass, disable, or interfere with authentication, security controls, or other technical safeguards.',
    ],
  ),

  const _TermsSection(
    number: 15,
    title: 'System Availability and Changes',
    body:
        'VELLA is an ongoing project and may be modified, updated, '
        'temporarily unavailable, or discontinued in whole or in '
        'part at any time as development, testing, maintenance, '
        'security, operational, or institutional requirements '
        'change.\n\n'
        'Features, functionality, interfaces, and available '
        'services may therefore change without prior notice where '
        'reasonably necessary. Reasonable efforts may be made to '
        'communicate significant changes affecting users.',
  ),

  const _TermsSection(
    number: 16,
    title: 'Disclaimers and Limitation of Liability',
    body:
        'VELLA is provided on an "as is" and "as available" basis '
        'to the extent permitted by applicable law. VELLA is a '
        'coordination and information technology platform and does '
        'not replace professional medical judgment, laboratory '
        'testing, medical screening, or healthcare services.\n\n'
        'Final eligibility to donate blood and the safety of an '
        'individual donation are determined by qualified medical '
        'professionals and applicable blood-donation protocols.\n\n'
        'To the fullest extent permitted by applicable law, the '
        'VELLA project team and participating institutions shall '
        'not be liable for indirect, incidental, special, or '
        'consequential damages arising from the use or inability '
        'to use the System, except where liability cannot lawfully '
        'be excluded, including liability arising from applicable '
        'law, gross negligence, or willful misconduct.',
  ),

  const _TermsSection(
    number: 17,
    title: 'Suspension, Termination, and Effect of Termination',
    body:
        'Access to VELLA may be suspended or terminated if a user '
        'violates this EULA or Terms and Conditions, provides '
        'fraudulent information, misuses the System, attempts '
        'unauthorized access, compromises system security, or '
        'engages in conduct that threatens the integrity or safety '
        'of the blood donation process.\n\n'
        'Users may request account deactivation or deletion, '
        'subject to applicable legal, regulatory, medical-record, '
        'and legitimate record-retention requirements.\n\n'
        'Upon termination, the user\'s license to access and use '
        'VELLA shall cease. Provisions concerning intellectual '
        'property, privacy, limitation of liability, dispute '
        'resolution, and other provisions that by their nature '
        'should survive termination shall remain effective.',
  ),

  const _TermsSection(
    number: 18,
    title: 'Changes to this EULA and Terms',
    body:
        'These terms may be updated from time to time to reflect '
        'changes in the System, applicable laws, security '
        'requirements, institutional arrangements, or project '
        'development.\n\n'
        'Material changes may be communicated through the App or '
        'other appropriate communication channels. Where required, '
        'users may be asked to review and accept the updated '
        'version before continuing to use certain features.\n\n'
        'Each accepted version should be identifiable by its '
        'corresponding version number and effective date.',
  ),

  const _TermsSection(
    number: 19,
    title: 'Governing Law and Dispute Resolution',
    body:
        'This EULA and these Terms and Conditions shall be governed '
        'by and construed in accordance with the laws of the '
        'Republic of the Philippines.\n\n'
        'The parties shall first attempt to resolve disputes '
        'arising from or relating to the use of VELLA through '
        'good-faith consultation and appropriate administrative '
        'channels. If a dispute cannot be resolved amicably, it '
        'may be brought before a court of competent jurisdiction '
        'in accordance with applicable Philippine law.',
  ),

  const _TermsSection(
    number: 20,
    title: 'Contact Information',
    body:
        'For questions, concerns, requests, or clarifications '
        'regarding this EULA, Terms and Conditions, or the use of '
        'VELLA, users may contact the VELLA project team through '
        'the official contact information provided within the '
        'Application or through the designated official '
        'communication channels of the project and participating '
        'institutions.\n\n'
        'Privacy-related concerns and requests may also be directed '
        'through the privacy contact information identified in the '
        'VELLA Privacy Policy.',
  ),
];