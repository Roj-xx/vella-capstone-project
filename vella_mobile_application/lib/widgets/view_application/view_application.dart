// lib/widgets/view_application/view_application.dart
//
// Ang "Donor Application" screen — binubuksan mula sa "View Application"
// button/action (tinatawag mula sa `_onViewApplication()` sa
// `profile_screen.dart`, ginagamit para sa `DonorStatus.pendingVerification`).
//
// Nilalaman:
//   - AppBar na may back arrow + "Donor Application" title
//   - Status card (amber/yellow) na may "UNDER REVIEW" badge, title,
//     description, at isang info note
//   - "APPLICATION PROGRESS" na vertical stepper (Submitted → Under Review
//     → Verification Complete)
//   - "Submitted Information" card (read-only) na naglalaman ng Personal
//     Information at Donor Information, kinuha mula sa totoong `VellaUser`
//     data (`UserSession`) sa halip na hard-coded na text.
//
// 🎬 ANIMATION:
// (1) SCREEN ENTRANCE (page transition): tingnan ang `ViewApplicationScreen.route()`
//     sa ibaba — dito nakapaloob yung slide-up (mula sa ibaba papuntang normal
//     position) + fade, ginagamit sa Navigator.push imbes na plain
//     MaterialPageRoute. Palitan na lang ang tawag sa `profile_screen.dart`
//     (tingnan ang note sa dulo ng file na ito).
// (2) INTERNAL STAGGER: buong screen ay may staggered entrance animation,
//     sinusunod ang parehong pattern na ginamit sa `_AnimatedHistoryEntry`
//     sa `donation_history_screen.dart` (fade + slight slide-up, at
//     "gumuguhit" na connector line sa pagitan ng mga progress step).
//     Pagkatapos mag-render ng screen, awtomatikong tumatakbo ang
//     `AnimationController` (walang kailangang gawin ang tumatawag).
//
// Pagkakasunod-sunod ng internal stagger entrance:
//   1. Status card (amber banner) — fade + slight slide down mula sa itaas.
//   2. "APPLICATION PROGRESS" label.
//   3. Step 1 (Application Submitted) — pop-in ang berdeng check circle.
//   4. Connector line papunta sa Step 2 — literal na "gumuguhit" pababa
//      (berde, dahil completed na ang Step 1 papunta sa kasalukuyang Step 2).
//   5. Step 2 (Under Review) — pop-in ang aktibong dot, may tuloy-tuloy na
//      subtle na "pulse" ring sa paligid nito habang nasa review pa ang
//      application.
//   6. Connector line papunta sa Step 3 — hindi ito "gumuguhit"/berde
//      (pending pa ang hakbang na ito), basta lang unti-unting lumalabas
//      (fade-in) bilang static/gray na linya.
//   7. Step 3 (Verification Complete) — fade + slight slide-in lang,
//      walang check/pulse dahil pending pa.
//   8. "Submitted Information" card — fade + slide-up sa pinakahuli.
//
// 📱 RESPONSIVENESS:
// Lahat ng laki (padding, icon sizes, dot sizes, spacing) at fontSize ay
// dumadaan na sa `context.rs()` / `context.rf()` (mula sa
// `core/utils/responsive.dart`) — sinundan ang parehong convention na
// ginamit sa ibang screens (registration, request, etc.), para consistent
// ang scaling sa iba't ibang device sizes, lalo na sa mas maliliit na
// Android phones kung saan madalas mag-overflow ang fixed px values.
//
// ✅ Ang `submittedDate` ay dynamic na — hinango mula sa totoong donor
// `submittedAt` (via `VellaUser.applicationSubmittedDate`) kapag hindi
// ipinasa ng caller. Ang lumang hardcoded na "July 12, 2026" default ay
// inalis na; kung wala pang submission, nagpapakita ito ng "—".

import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../../core/utils/responsive.dart';
import '../../services/user_session.dart';
import '../profile/donor_status.dart';

class ViewApplicationScreen extends StatefulWidget {
  final VellaUser? user;
  final String submittedDate;

  const ViewApplicationScreen({
    super.key,
    this.user,
    this.submittedDate = '',
  });

  /// Custom page route na may professional slide-up + fade transition —
  /// gamitin ito sa halip na plain `MaterialPageRoute` kapag binubuksan
  /// ang screen na ito (hal. mula sa `_onViewApplication()` sa
  /// `profile_screen.dart`):
  ///
  ///   Navigator.push(context, ViewApplicationScreen.route(user: vellaUser));
  ///
  /// Subtle lang ang slide (mula sa 8% ng screen height paakyat), kasabay
  /// ng fade — sadyang hindi masyadong "bouncy" para panatilihing
  /// professional ang dating, consistent sa red/clean na tema ng app.
  static Route<void> route({
    VellaUser? user,
    String submittedDate = '',
  }) {
    return PageRouteBuilder<void>(
      transitionDuration: const Duration(milliseconds: 450),
      reverseTransitionDuration: const Duration(milliseconds: 320),
      pageBuilder: (context, animation, secondaryAnimation) =>
          ViewApplicationScreen(user: user, submittedDate: submittedDate),
      transitionsBuilder: (context, animation, secondaryAnimation, child) {
        final curved = CurvedAnimation(
          parent: animation,
          curve: Curves.easeOutCubic,
          reverseCurve: Curves.easeInCubic,
        );
        final slide = Tween<Offset>(
          begin: const Offset(0, 0.08),
          end: Offset.zero,
        ).animate(curved);
        final fade = Tween<double>(begin: 0, end: 1).animate(curved);

        return FadeTransition(
          opacity: fade,
          child: SlideTransition(position: slide, child: child),
        );
      },
    );
  }

  @override
  State<ViewApplicationScreen> createState() => _ViewApplicationScreenState();
}

class _ViewApplicationScreenState extends State<ViewApplicationScreen>
    with TickerProviderStateMixin {
  // Pangunahing entrance controller — pinagbabatayan ng lahat ng staggered
  // (fade/slide/draw) na animation sa screen na ito.
  late final AnimationController _controller;

  // Hiwalay na looping controller — para sa tuloy-tuloy na "pulse" ring sa
  // paligid ng "Under Review" (active) na step, habang naka-review pa.
  late final AnimationController _pulseController;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..forward();

    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1600),
    )..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    _pulseController.dispose();
    super.dispose();
  }

  VellaUser _resolveUser() {
    final session = UserSession();
    return widget.user ?? session.currentUser!;
  }

  /// Ang `VellaUser.address` ay iisang string lang na "Barangay,
  /// Municipality, Province" (hal. "Laon, Mogpog, Marinduque"). Hinahati
  /// dito para mailagay sa hiwalay na Region/Province/Municipality/
  /// Barangay fields tulad ng disenyo.
  List<String> _splitAddress(String address) {
    final parts = address.split(',').map((p) => p.trim()).toList();
    while (parts.length < 3) {
      parts.add('—');
    }
    return parts;
  }

  /// Munting lookup para sa region base sa province — hindi pa bahagi ng
  /// `VellaUser` model kaya dito lang muna ginagawa. Idagdag na lang dito
  /// kapag may karagdagang mga probinsya sa mock/backend data.
  String _regionFor(String province) {
    const regionMap = {
      'Marinduque': 'MIMAROPA',
      'Occidental Mindoro': 'MIMAROPA',
      'Oriental Mindoro': 'MIMAROPA',
      'Palawan': 'MIMAROPA',
      'Romblon': 'MIMAROPA',
    };
    return regionMap[province] ?? '—';
  }

  @override
  Widget build(BuildContext context) {
    final vellaUser = _resolveUser();
    final addressParts = _splitAddress(vellaUser.address);
    final barangay = addressParts[0];
    final municipality = addressParts[1];
    final province = addressParts[2];
    final region = _regionFor(province);

    // Totoong petsa ng pag-submit (mula sa donor `submittedAt`) kapag
    // available; kung wala pang submission, em-dash ang ipakita.
    final submittedDate = widget.submittedDate.isNotEmpty
        ? widget.submittedDate
        : (vellaUser.applicationSubmittedDate.isNotEmpty
              ? vellaUser.applicationSubmittedDate
              : '—');

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.background,
        foregroundColor: AppColors.textPrimary,
        elevation: 0,
        centerTitle: true,
        leading: IconButton(
          icon: Icon(Icons.arrow_back_rounded, size: context.rs(22)),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: Text(
          'Donor Application',
          style: AppTextStyles.headingSmall.copyWith(fontSize: context.rf(15)),
        ),
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(
          context.rs(16),
          context.rs(10),
          context.rs(16),
          context.rs(28),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _FadeSlideIn(
              controller: _controller,
              interval: const Interval(0.0, 0.35, curve: Curves.easeOutCubic),
              offsetY: -14,
              child: _StatusCard(submittedDate: submittedDate),
            ),
            SizedBox(height: context.rs(20)),
            _FadeSlideIn(
              controller: _controller,
              interval: const Interval(0.12, 0.4, curve: Curves.easeOut),
              offsetY: 8,
              child: const _SectionLabel(label: 'APPLICATION PROGRESS'),
            ),
            SizedBox(height: context.rs(12)),
            _ApplicationProgress(
              controller: _controller,
              pulseController: _pulseController,
              submittedDate: submittedDate,
            ),
            SizedBox(height: context.rs(20)),
            _FadeSlideIn(
              controller: _controller,
              interval: const Interval(0.72, 1.0, curve: Curves.easeOutCubic),
              offsetY: 18,
              child: _SubmittedInformationCard(
                submittedDate: submittedDate,
                user: vellaUser,
                region: region,
                province: province,
                municipality: municipality,
                barangay: barangay,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Reusable na fade + slide-in wrapper, batay sa isang shared
/// `AnimationController` at ang `Interval` na "window" nito sa loob ng
/// 0..1 range ng controller (parehong pattern gaya ng
/// `_AnimatedHistoryEntry` sa `donation_history_screen.dart`).
class _FadeSlideIn extends StatelessWidget {
  final AnimationController controller;
  final Interval interval;
  final double offsetY;
  final Widget child;

  const _FadeSlideIn({
    required this.controller,
    required this.interval,
    required this.child,
    this.offsetY = 14,
  });

  @override
  Widget build(BuildContext context) {
    final animation = CurvedAnimation(parent: controller, curve: interval);
    return AnimatedBuilder(
      animation: animation,
      builder: (context, _) {
        final v = animation.value.clamp(0.0, 1.0);
        return Opacity(
          opacity: v,
          child: Transform.translate(
            offset: Offset(0, (1 - v) * offsetY),
            child: child,
          ),
        );
      },
    );
  }
}

/// Yellow/amber banner sa itaas — "Application Under Review".
class _StatusCard extends StatelessWidget {
  final String submittedDate;

  const _StatusCard({required this.submittedDate});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(context.rs(14)),
      decoration: BoxDecoration(
        color: const Color(0xFFFFF3D6),
        borderRadius: BorderRadius.circular(context.rs(18)),
        border: Border.all(color: const Color(0xFFFED8A8)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: context.rs(38),
                height: context.rs(38),
                decoration: BoxDecoration(
                  color: const Color(0xFFB54708),
                  borderRadius: BorderRadius.circular(context.rs(10)),
                ),
                child: Icon(
                  Icons.assignment_outlined,
                  color: Colors.white,
                  size: context.rs(19),
                ),
              ),
              const Spacer(),
              Container(
                padding: EdgeInsets.symmetric(
                  horizontal: context.rs(10),
                  vertical: context.rs(5),
                ),
                decoration: BoxDecoration(
                  color: const Color(0xFFFED8A8),
                  borderRadius: BorderRadius.circular(100),
                ),
                child: Text(
                  '• UNDER REVIEW',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: context.rf(9.5),
                    fontWeight: FontWeight.w700,
                    color: const Color(0xFF8A4B00),
                    letterSpacing: 0.3,
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: context.rs(12)),
          Text(
            'Application Under Review',
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: context.rf(15),
              fontWeight: FontWeight.w700,
              color: const Color(0xFF101828),
            ),
          ),
          SizedBox(height: context.rs(5)),
          Text(
            "Your donor application is currently under review. We'll notify "
            'you once the verification process is complete.',
            style: TextStyle(
              fontFamily: 'GoogleSans',
              fontSize: context.rf(11),
              height: 1.5,
              color: const Color(0xFF7A4A00),
            ),
          ),
          SizedBox(height: context.rs(12)),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(Icons.info_outline_rounded,
                  size: context.rs(13), color: const Color(0xFF8A4B00)),
              SizedBox(width: context.rs(6)),
              Expanded(
                child: Text(
                  'No further action is required at this time.',
                  style: TextStyle(
                    fontFamily: 'GoogleSans',
                    fontSize: context.rf(10.5),
                    fontWeight: FontWeight.w600,
                    color: const Color(0xFF8A4B00),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _SectionLabel extends StatelessWidget {
  final String label;

  const _SectionLabel({required this.label});

  @override
  Widget build(BuildContext context) {
    return Text(
      label,
      style: TextStyle(
        fontFamily: 'GoogleSans',
        fontSize: context.rf(10),
        fontWeight: FontWeight.w700,
        color: const Color(0xFF98A2B3),
        letterSpacing: 0.6,
      ),
    );
  }
}

/// Vertical stepper: Application Submitted → Under Review →
/// Verification Complete — may sariling staggered animation ang bawat
/// bahagi nito (tingnan ang mga comment sa itaas ng file).
class _ApplicationProgress extends StatelessWidget {
  final AnimationController controller;
  final AnimationController pulseController;
  final String submittedDate;

  const _ApplicationProgress({
    required this.controller,
    required this.pulseController,
    required this.submittedDate,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.symmetric(
        vertical: context.rs(16),
        horizontal: context.rs(15),
      ),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(context.rs(18)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: [
          // --- Step 1: Application Submitted (done) ---
          _ProgressStep(
            controller: controller,
            stepInterval: const Interval(0.0, 0.28, curve: Curves.easeOutBack),
            title: 'Application Submitted',
            subtitle: submittedDate,
            subtitleColor: const Color(0xFF667085),
            state: _StepState.done,
            isLast: false,
          ),
          // --- Connector 1→2: gumuguhit pababa, berde (completed path) ---
          _ConnectorLine(
            controller: controller,
            interval: const Interval(0.24, 0.48, curve: Curves.easeOutCubic),
            color: const Color(0xFF12B76A),
            animateDraw: true,
          ),
          // --- Step 2: Under Review (active, may pulse) ---
          _ProgressStep(
            controller: controller,
            stepInterval: const Interval(0.42, 0.68, curve: Curves.easeOutBack),
            pulseController: pulseController,
            title: 'Under Review',
            subtitle: 'Awaiting administrator review',
            subtitleColor: const Color(0xFFB54708),
            state: _StepState.active,
            isLast: false,
          ),
          // --- Connector 2→3: hindi berde/hindi "gumuguhit", basta
          // lumalabas lang (pending pa ang susunod na hakbang) ---
          _ConnectorLine(
            controller: controller,
            interval: const Interval(0.62, 0.8, curve: Curves.easeOut),
            color: const Color(0xFFEAECF0),
            animateDraw: false,
          ),
          // --- Step 3: Verification Complete (pending) ---
          _ProgressStep(
            controller: controller,
            stepInterval: const Interval(0.76, 1.0, curve: Curves.easeOut),
            title: 'Verification Complete',
            subtitle: 'Pending',
            subtitleColor: const Color(0xFF98A2B3),
            state: _StepState.pending,
            isLast: true,
          ),
        ],
      ),
    );
  }
}

/// Manipis na connector line sa pagitan ng dalawang step. Kung
/// `animateDraw` ay `true`, "gumuguhit" ito pababa (scale mula sa itaas)
/// gamit ang parehong technique sa `_AnimatedHistoryEntry`. Kung `false`,
/// basta na lang ito unti-unting lalabas (opacity fade) bilang static na
/// abo/gray na linya — para sa hakbang na pending pa.
class _ConnectorLine extends StatelessWidget {
  final AnimationController controller;
  final Interval interval;
  final Color color;
  final bool animateDraw;

  const _ConnectorLine({
    required this.controller,
    required this.interval,
    required this.color,
    required this.animateDraw,
  });

  @override
  Widget build(BuildContext context) {
    final animation = CurvedAnimation(parent: controller, curve: interval);
    final lineHeight = context.rs(22);
    return AnimatedBuilder(
      animation: animation,
      builder: (context, _) {
        final v = animation.value.clamp(0.0, 1.0);
        return Padding(
          padding: EdgeInsets.only(left: context.rs(11)),
          child: SizedBox(
            height: lineHeight,
            child: Row(
              children: [
                animateDraw
                    ? Transform(
                        alignment: Alignment.topCenter,
                        transform: Matrix4.diagonal3Values(1, v, 1),
                        child: Container(
                            width: 2, height: lineHeight, color: color),
                      )
                    : Opacity(
                        opacity: v,
                        child: Container(
                            width: 2, height: lineHeight, color: color),
                      ),
              ],
            ),
          ),
        );
      },
    );
  }
}

enum _StepState { done, active, pending }

class _ProgressStep extends StatelessWidget {
  final AnimationController controller;
  final Interval stepInterval;
  final AnimationController? pulseController;
  final String title;
  final String subtitle;
  final Color subtitleColor;
  final _StepState state;
  final bool isLast;

  const _ProgressStep({
    required this.controller,
    required this.stepInterval,
    required this.title,
    required this.subtitle,
    required this.subtitleColor,
    required this.state,
    required this.isLast,
    this.pulseController,
  });

  @override
  Widget build(BuildContext context) {
    final Color dotColor = switch (state) {
      _StepState.done => const Color(0xFF12B76A),
      _StepState.active => const Color(0xFF12B76A),
      _StepState.pending => const Color(0xFFEAECF0),
    };
    final Color titleColor = state == _StepState.pending
        ? const Color(0xFF98A2B3)
        : const Color(0xFF101828);

    final animation = CurvedAnimation(parent: controller, curve: stepInterval);
    final dotSize = context.rs(22);
    final innerDotSize = context.rs(7);

    // Isang listenable lang ang pinagsasama-samang pinapakinggan ng
    // AnimatedBuilder na ito — kahit yung entrance animation (`animation`)
    // at yung tuloy-tuloy na pulse (`pulseController`, kung meron). Ginawa
    // itong ganito (sa halip na mag-nest ng dalawang magkahiwalay na
    // AnimatedBuilder) para maiwasan ang anumang panganib ng magkasalungat
    // na widget rebuild sa pagitan ng dalawang independiyenteng
    // AnimationController — isang builder function lang, isang widget
    // tree lang ang binubuo bawat frame.
    final Listenable listenable = pulseController != null
        ? Listenable.merge([animation, pulseController])
        : animation;

    return AnimatedBuilder(
      animation: listenable,
      builder: (context, _) {
        final v = animation.value.clamp(0.0, 1.0);
        final bool showPulse =
            state == _StepState.active && pulseController != null;
        final double p = showPulse ? pulseController!.value : 0.0;

        // Ang bilog (dot/check icon) ay "pop-in" — scale mula 0.4 papuntang
        // 1.0 habang fade-in, para may bahagyang "bounce" na pakiramdam
        // (kasabay ng `Curves.easeOutBack` sa interval).
        final dotScale = 0.4 + (0.6 * v);

        final Widget innerDot = Container(
          width: dotSize,
          height: dotSize,
          decoration: BoxDecoration(color: dotColor, shape: BoxShape.circle),
          child: state == _StepState.done
              ? Opacity(
                  opacity: v,
                  child: Icon(Icons.check_rounded,
                      size: context.rs(13), color: Colors.white),
                )
              : state == _StepState.active
                  ? Center(
                      child: Opacity(
                        opacity: v,
                        child: Container(
                          width: innerDotSize,
                          height: innerDotSize,
                          decoration: const BoxDecoration(
                            color: Colors.white,
                            shape: BoxShape.circle,
                          ),
                        ),
                      ),
                    )
                  : null,
        );

        // Kapag active, may karagdagang umuulit na "pulse" ring sa likod
        // ng bilog — pareho itong nabubuo sa loob ng IISANG builder na ito,
        // kaya walang panganib na ma-duplicate o ma-self-reference.
        final Widget dot = showPulse
            ? Stack(
                alignment: Alignment.center,
                clipBehavior: Clip.none,
                children: [
                  Opacity(
                    opacity: (1 - p) * 0.45,
                    child: Transform.scale(
                      scale: 1 + (p * 0.9),
                      child: Container(
                        width: dotSize,
                        height: dotSize,
                        decoration: const BoxDecoration(
                          color: Color(0xFF12B76A),
                          shape: BoxShape.circle,
                        ),
                      ),
                    ),
                  ),
                  innerDot,
                ],
              )
            : innerDot;

        return Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Transform.scale(scale: dotScale, child: dot),
            SizedBox(width: context.rs(12)),
            Expanded(
              child: Opacity(
                opacity: v,
                child: Transform.translate(
                  offset: Offset(0, (1 - v) * 8),
                  child: Padding(
                    padding: EdgeInsets.only(top: context.rs(2)),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: context.rf(12.5),
                            fontWeight: FontWeight.w700,
                            color: titleColor,
                          ),
                        ),
                        SizedBox(height: context.rs(2)),
                        Text(
                          subtitle,
                          style: TextStyle(
                            fontFamily: 'GoogleSans',
                            fontSize: context.rf(10.5),
                            fontWeight: state == _StepState.active
                                ? FontWeight.w700
                                : FontWeight.w400,
                            color: subtitleColor,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}

/// "Submitted Information" (read-only) — Personal Information at Donor
/// Information, kinuha mula sa totoong `VellaUser`.
class _SubmittedInformationCard extends StatelessWidget {
  final String submittedDate;
  final VellaUser user;
  final String region;
  final String province;
  final String municipality;
  final String barangay;

  const _SubmittedInformationCard({
    required this.submittedDate,
    required this.user,
    required this.region,
    required this.province,
    required this.municipality,
    required this.barangay,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(context.rs(16)),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(context.rs(18)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: context.rs(34),
                height: context.rs(34),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFE9E9),
                  borderRadius: BorderRadius.circular(context.rs(9)),
                ),
                child: Icon(
                  Icons.description_outlined,
                  color: AppColors.accent_color,
                  size: context.rs(17),
                ),
              ),
              SizedBox(width: context.rs(10)),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Submitted Information',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: context.rf(13.5),
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFF101828),
                      ),
                    ),
                    SizedBox(height: context.rs(2)),
                    Text(
                      submittedDate == '—'
                          ? 'Read-only application'
                          : 'Read-only · Submitted $submittedDate',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: context.rf(10),
                        color: const Color(0xFF98A2B3),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          SizedBox(height: context.rs(18)),
          const _SectionLabel(label: 'PERSONAL INFORMATION'),
          SizedBox(height: context.rs(12)),
          Row(
            children: [
              Expanded(
                child: _InfoField(label: 'FULL NAME', value: user.name),
              ),
              SizedBox(width: context.rs(14)),
              Expanded(
                child: _InfoField(label: 'GENDER', value: user.gender),
              ),
            ],
          ),
          SizedBox(height: context.rs(14)),
          Row(
            children: [
              Expanded(
                child:
                    _InfoField(label: 'DATE OF BIRTH', value: user.birthdate),
              ),
              SizedBox(width: context.rs(14)),
              Expanded(
                child: _InfoField(
                    label: 'MOBILE NUMBER',
                    value: '+63${_stripLeadingZero(user.mobileNumber)}'),
              ),
            ],
          ),
          SizedBox(height: context.rs(14)),
          Row(
            children: [
              Expanded(
                child: _InfoField(label: 'REGION', value: region),
              ),
              SizedBox(width: context.rs(14)),
              Expanded(
                child: _InfoField(label: 'PROVINCE', value: province),
              ),
            ],
          ),
          SizedBox(height: context.rs(14)),
          Row(
            children: [
              Expanded(
                child:
                    _InfoField(label: 'MUNICIPALITY', value: municipality),
              ),
              SizedBox(width: context.rs(14)),
              Expanded(
                child: _InfoField(label: 'BARANGAY', value: barangay),
              ),
            ],
          ),
          SizedBox(height: context.rs(18)),
          const Divider(height: 1, color: Color(0xFFEAECF0)),
          SizedBox(height: context.rs(18)),
          const _SectionLabel(label: 'DONOR INFORMATION'),
          SizedBox(height: context.rs(12)),
          Row(
            children: [
              Expanded(
                child: _InfoField(
                  label: 'BLOOD TYPE',
                  value: displayBloodType(user.bloodType),
                  valueColor: AppColors.accent_color,
                ),
              ),
              SizedBox(width: context.rs(14)),
              Expanded(
                child: _InfoField(label: 'DONOR TYPE', value: user.donorType),
              ),
            ],
          ),
          SizedBox(height: context.rs(14)),
          _InfoField(
            label: 'LAST DONATION',
            value: user.lastDonationDate.isEmpty
                ? user.lastDonated
                : user.lastDonationDate,
          ),
        ],
      ),
    );
  }

  static String _stripLeadingZero(String mobile) {
    return mobile.startsWith('0') ? mobile.substring(1) : mobile;
  }
}

class _InfoField extends StatelessWidget {
  final String label;
  final String value;
  final Color? valueColor;

  const _InfoField({
    required this.label,
    required this.value,
    this.valueColor,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: context.rf(9),
            fontWeight: FontWeight.w700,
            color: const Color(0xFF98A2B3),
            letterSpacing: 0.3,
          ),
        ),
        SizedBox(height: context.rs(4)),
        Text(
          value.isEmpty ? '—' : value,
          style: TextStyle(
            fontFamily: 'GoogleSans',
            fontSize: context.rf(12.5),
            fontWeight: FontWeight.w700,
            color: valueColor ?? const Color(0xFF101828),
          ),
        ),
      ],
    );
  }
}