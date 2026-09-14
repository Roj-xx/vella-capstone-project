import 'dart:math';
import 'dart:ui';
import 'package:flutter/material.dart';

import '../../services/user_session.dart';
import 'donor_status.dart';

/// Ang literal na hitsura ng "Digital Donor Card" — pulang gradient card
/// na may pangalan, Donor ID, Donor Type, at blood type badge.
///
/// 🩸 REVISED VERSION — mas "3D / elegant" na tingin:
///   - Multi-stop gradient (may lighter maroon sa taas-kaliwa, darker sa
///     ibaba-kanan) para may illusion ng curvature, hindi flat na solid.
///   - Glossy diagonal sheen overlay — parang laminated plastic card na
///     tinamaan ng ilaw.
///   - Layered shadows (malapit + malayo) para "lifted" ang card sa
///     background, hindi lang flat drop shadow.
///   - Subtle 1px light border sa paligid — parang may bevel/edge.
///   - CornerRippleCircles sa bottom-right — animated, pero naka-clip
///     kaya half-circle lang ang lumalabas (elegant, hindi overwhelming).
///   - Embossed text shadow sa pangalan/donor ID.
///   - Responsive: lahat ng sizes naka-scale batay sa available width,
///     kaya maayos siya sa lahat ng Android screen sizes (hindi na fixed
///     na `height: 220`).
///
/// Parehong constructor at parehong field names — kaya EXACT drop-in
/// replacement ito sa dating `VerifiedDonorCard`. Wala kang babaguhin sa
/// `donor_card_launcher.dart` o kung saan man ito ginagamit.
class VerifiedDonorCard extends StatelessWidget {
  final VellaUser user;
  final String displayDonorType;

  const VerifiedDonorCard({
    super.key,
    required this.user,
    required this.displayDonorType,
  });

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final double width = constraints.maxWidth.isFinite
            ? constraints.maxWidth
            : MediaQuery.of(context).size.width;
        // Reference width 340 — parehong pattern gaya ng ibang cards sa
        // app. Clamp para hindi masyadong lumiit/lumaki ang text sa
        // sobrang liit o laki ng screen.
        final double scale = (width / 340.0).clamp(0.82, 1.15);
        double s(double v) => v * scale;

        // Height base sa aspect ratio (~0.6 ng width) sa halip na fixed
        // 220px — kaya proporsyonal siya sa lahat ng screen widths.
        final double height = (width * 0.62).clamp(190.0, 240.0);

        // Exact date kung kailan muling magiging eligible — 3 buwan after
        // ng huling donasyon. "Now" kapag wala pang record ng donasyon.
        final nextEligible = nextEligibleDateFrom(user.lastDonationDate);
        final eligibleDateText = nextEligible == null
            ? 'Now'
            : _formatEligibleDate(nextEligible);

        final compactName = _compactName(user);
        final nameMaxWidth = width - s(22) * 2 - s(96);
        final TextStyle nameStyle = TextStyle(
          color: Colors.white,
          fontSize: s(21),
          fontWeight: FontWeight.w800,
          fontFamily: 'GoogleSans',
          letterSpacing: 0.2,
          shadows: const [
            Shadow(
              color: Colors.black38,
              offset: Offset(0, 1),
              blurRadius: 3,
            ),
          ],
        );

        return Container(
          width: double.infinity,
          height: height,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(s(24)),
            gradient: const LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                Color(0xFFC4001F), // brighter red-maroon — "catches light"
                Color(0xFFB3001B),
                Color(0xFF7A0013),
                Color(0xFF4A000C), // dark deep red — depth sa dulo
              ],
              stops: [0.0, 0.28, 0.68, 1.0],
            ),
            border: Border.all(
              color: Colors.white.withValues(alpha: 0.14),
              width: 1,
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.red.withValues(alpha: 0.28),
                blurRadius: s(24),
                offset: Offset(0, s(12)),
              ),
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.32),
                blurRadius: s(12),
                offset: Offset(0, s(5)),
              ),
            ],
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(s(24)),
            child: Stack(
              clipBehavior: Clip.none,
              children: [
                // ── Corner ripple, bottom-right, half-circle lang ──
                Positioned(
                  right: -s(55),
                  bottom: -s(55),
                  child: CornerRippleCircles(size: s(150)),
                ),

                // ── Glossy diagonal sheen ──
                Positioned(
                  top: -height * 0.35,
                  left: -width * 0.15,
                  child: Transform.rotate(
                    angle: -0.5,
                    child: Container(
                      width: width * 1.3,
                      height: height * 0.9,
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [
                            Colors.white.withValues(alpha: 0.10),
                            Colors.white.withValues(alpha: 0.0),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),

                // ── White vector heart logo sa kanan ──
                Positioned(
                  top: s(24),
                  right: s(20),
                  child: Image.asset(
                    'assets/images/vella_logo.png',
                    width: s(70),
                    height: s(70),
                    fit: BoxFit.contain,
                    errorBuilder: (context, error, stackTrace) => Container(
                      width: s(70),
                      height: s(70),
                      decoration: const BoxDecoration(
                        shape: BoxShape.circle,
                        color: Colors.white24,
                      ),
                      child: Icon(
                        Icons.favorite,
                        color: Colors.white,
                        size: s(32),
                      ),
                    ),
                  ),
                ),

                // ── Laman ng card ──
                Padding(
                  padding: EdgeInsets.all(s(22)),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        "Donor Card",
                        style: TextStyle(
                          color: Colors.white70,
                          fontSize: s(12),
                          fontFamily: 'GoogleSans',
                          letterSpacing: 0.5,
                        ),
                      ),
                      SizedBox(height: s(3)),
                      // Compact name — middle name ay pinaikli sa unang letra
                      // (e.g. "Reyes" -> "R") at nililimitahan ang lapad para
                      // hindi umabot sa Vella logo sa kanan. Nakabalot sa
                      // FittedBox (scaleDown) para kapag masyadong mahaba,
                      // lumiliit ang buong pangalan hanggang makita ang lahat —
                      // hindi nag-e-ellipsis, hindi nag-w-wrap, hindi nag-clip
                      // ng huling letra.
                      Align(
                        alignment: Alignment.centerLeft,
                        child: ConstrainedBox(
                          constraints:
                              BoxConstraints(maxWidth: nameMaxWidth),
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            alignment: Alignment.centerLeft,
                            child: Text(
                              compactName,
                              maxLines: 1,
                              overflow: TextOverflow.clip,
                              style: nameStyle,
                            ),
                          ),
                        ),
                      ),
                      SizedBox(height: s(20)),
                      Row(
                        children: [
                          Expanded(
                            flex: 4,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  "Donor ID",
                                  style: TextStyle(
                                    color: Colors.white70,
                                    fontSize: s(11),
                                    fontFamily: 'GoogleSans',
                                  ),
                                ),
                                SizedBox(height: s(2)),
                                Text(
                                  user.displayDonorId,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontSize: s(14),
                                    fontWeight: FontWeight.w700,
                                    fontFamily: 'GoogleSans',
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Expanded(
                            flex: 5,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  "Donor Type:",
                                  style: TextStyle(
                                    color: Colors.white70,
                                    fontSize: s(11),
                                    fontFamily: 'GoogleSans',
                                  ),
                                ),
                                SizedBox(height: s(2)),
                                Text(
                                  displayDonorType,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontSize: s(14),
                                    fontWeight: FontWeight.w700,
                                    fontFamily: 'GoogleSans',
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const Spacer(),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          _buildCardInfo(
                              "Donations:", "${user.donationCount}", s),
                          _buildCardInfo(
                              "Last Donation:", user.lastDonated, s),
                          _buildCardInfo(
                            "Eligible Again:",
                            eligibleDateText,
                            s,
                          ),
                          // 🩸 Blood type badge
                          Container(
                            padding: EdgeInsets.symmetric(
                              horizontal: s(16),
                              vertical: s(10),
                            ),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.14),
                              borderRadius: BorderRadius.circular(s(14)),
                              border: Border.all(
                                color: Colors.white.withValues(alpha: 0.25),
                              ),
                            ),
                            child: Text(
                              displayBloodType(user.bloodType),
                              style: TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w800,
                                fontSize: s(16),
                                fontFamily: 'GoogleSans',
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildCardInfo(String label, String value, double Function(double) s) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: TextStyle(
            color: Colors.white.withValues(alpha: 0.65),
            fontSize: s(9),
            fontFamily: 'GoogleSans',
          ),
        ),
        SizedBox(height: s(4)),
        Text(
          value,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.w700,
            fontSize: s(12),
            fontFamily: 'GoogleSans',
          ),
        ),
      ],
    );
  }

  /// Ginagawang compact ang pangalan para sa donor card: kung may unang at
  /// apelyido, ang gitnang pangalan ay pinaikli sa unang letra (e.g.
  /// "Juan Reyes Dela Cruz" -> "Juan R. Dela Cruz"). Ideal para sa mahabang
  /// pangalan para hindi ito lumalabas sa Vella logo. Kapag walang unang/
  /// apelyido (hal. mock user), bumabalik sa kumpletong `user.name`.
  String _compactName(VellaUser user) {
    final firstName = user.firstName.trim();
    final lastName = user.lastName.trim();

    if (firstName.isEmpty || lastName.isEmpty) {
      return user.name;
    }

    final middleName = user.middleName.trim();
    final middleInitial = middleName.isEmpty
        ? ''
        : middleName.length > 1 && middleName[1] == '.'
              ? middleName.substring(0, 2)
              : '${middleName[0].toUpperCase()}.';

    final suffix = user.nameSuffix.trim();
    final baseName = middleInitial.isEmpty
        ? '$firstName $lastName'
        : '$firstName $middleInitial $lastName';

    return suffix.isEmpty ? baseName : '$baseName $suffix';
  }

  /// I-format ang next-eligible date bilang "Mon DD, YYYY" (kapareho ng
  /// display format na ginagamit sa ibang bahagi ng app).
  String _formatEligibleDate(DateTime date) {
    const abbreviated = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return '${abbreviated[date.month - 1]}. ${date.day}, ${date.year}';
  }
}

// ─────────────────────────────────────────────────────────────────────────
// CORNER RIPPLE — animated, subtle, half-circle lang (dahil naka-clip sa
// loob ng rounded card corner)
// ─────────────────────────────────────────────────────────────────────────
class CornerRippleCircles extends StatefulWidget {
  final double size;
  final Color color;
  final Duration duration;
  final double maxOpacity;
  final int ringCount;

  const CornerRippleCircles({
    super.key,
    this.size = 150,
    this.color = Colors.white,
    this.duration = const Duration(milliseconds: 8600),
    this.maxOpacity = 0.16,
    this.ringCount = 3,
  });

  @override
  State<CornerRippleCircles> createState() => _CornerRippleCirclesState();
}

class _CornerRippleCirclesState extends State<CornerRippleCircles>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(vsync: this, duration: widget.duration)
      ..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Widget _ring(double delay) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        final t = (_controller.value + delay) % 1.0;
        final eased = Curves.easeOut.transform(t);
        final size = 18 + (widget.size - 18) * eased;
        final fadeIn = (t / 0.12).clamp(0.0, 1.0);
        final fadeOut = (1.0 - t).clamp(0.0, 1.0);
        final opacity = (fadeIn * fadeOut) * widget.maxOpacity;
        return Container(
          width: size,
          height: size,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: widget.color.withValues(alpha: opacity),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final gap = 1.0 / widget.ringCount;
    return SizedBox(
      width: widget.size,
      height: widget.size,
      child: Stack(
        alignment: Alignment.center,
        children: List.generate(widget.ringCount, (i) => _ring(i * gap)),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────
// FLIP-OPEN WRAPPER
// ─────────────────────────────────────────────────────────────────────────
// Open  = pumapasok mula sa isang side patungo sa harap (0°).
// Close = HINDI lang basta binabaliktad yung parehong flip pabalik sa
//         same side — kailangan mag-flip PALABAS patungo sa KABILANG
//         side (opposite rotation direction), kaya may hiwalay na
//         Tween<double> para sa open vs. close angle sa halip na iisang
//         formula na naka-derive lang sa _controller.value.
//
//   showGeneralDialog(
//     context: context,
//     barrierDismissible: true,
//     barrierColor: Colors.transparent, // FlipOpenVerifiedDonorCard may sariling blur
//     pageBuilder: (context, anim1, anim2) => FlipOpenVerifiedDonorCard(
//       user: user,
//       displayDonorType: displayDonorType,
//     ),
//   );
//
class FlipOpenVerifiedDonorCard extends StatefulWidget {
  final VellaUser user;
  final String displayDonorType;

  const FlipOpenVerifiedDonorCard({
    super.key,
    required this.user,
    required this.displayDonorType,
  });

  @override
  State<FlipOpenVerifiedDonorCard> createState() =>
      _FlipOpenVerifiedDonorCardState();
}

class _FlipOpenVerifiedDonorCardState extends State<FlipOpenVerifiedDonorCard>
    with SingleTickerProviderStateMixin {
  static const double _quarterTurn = pi / 2;
  static const Duration _openDuration = Duration(milliseconds: 650);
  static const Duration _closeDuration = Duration(milliseconds: 380);

  late final AnimationController _controller;

  // Lahat ng ito ay naka-derive sa _controller, pero pinapalitan ang mga
  // Tween sa pagitan ng open at close — hindi lang basta ini-reverse.
  late Animation<double> _angle; // radians, rotateY
  late Animation<double> _cardOpacity;
  late Animation<double> _cardScale;
  late Animation<double> _backdropFade;

  bool _closing = false;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(vsync: this, duration: _openDuration);
    _configureOpenAnimations();
    _controller.forward();
  }

  /// Open: papasok mula sa +90° (nakatagilid, "likod" ng card) papuntang
  /// 0° (harapan, tapat sa user) — parang binubuksan ito mula sa kanang
  /// gilid patungo sa harap.
  void _configureOpenAnimations() {
    final curved = CurvedAnimation(
      parent: _controller,
      curve: Curves.easeOutCubic,
    );
    _angle = Tween<double>(begin: _quarterTurn, end: 0).animate(curved);
    _cardOpacity = Tween<double>(begin: 0, end: 1).animate(curved);
    _cardScale = Tween<double>(begin: 0.82, end: 1.0).animate(curved);
    _backdropFade = CurvedAnimation(
      parent: _controller,
      curve: const Interval(0.0, 0.6, curve: Curves.easeOut),
    );
  }

  /// Close: mula sa 0° (harapan) PATULOY na umiikot papuntang -90°
  /// (kabilang/opposite side) — hindi ito reverse ng open animation,
  /// kundi bagong Tween na nag-i-flip out sa ibang direksyon, kaya
  /// parang "tumatalikod" ang card papalabas sa halip na bumabalik lang
  /// sa dating pinasukan nitong gilid.
  void _configureCloseAnimations() {
    final curved = CurvedAnimation(
      parent: _controller,
      curve: Curves.easeInCubic,
    );
    _angle = Tween<double>(begin: 0, end: -_quarterTurn).animate(curved);
    _cardOpacity = Tween<double>(begin: 1, end: 0).animate(curved);
    _cardScale = Tween<double>(begin: 1.0, end: 0.82).animate(curved);
    _backdropFade = Tween<double>(begin: 1, end: 0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.35, 1.0, curve: Curves.easeIn),
      ),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _close() async {
    if (_closing) return;
    _closing = true;

    // Bagong pass sa Tweens (hindi .reverse()) tapos i-restart ang
    // controller mula 0 papuntang 1 gamit itong bagong "papalabas sa
    // kabilang side" na animation.
    _controller.duration = _closeDuration;
    _configureCloseAnimations();
    _controller.value = 0;

    await _controller.forward();
    if (mounted) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _close();
      },
      child: Scaffold(
        backgroundColor: Colors.transparent,
        body: Stack(
          children: [
            Positioned.fill(
              child: AnimatedBuilder(
                animation: _backdropFade,
                builder: (context, child) {
                  final fadeValue = _backdropFade.value.clamp(0.0, 1.0);
                  final blur = 8.0 * fadeValue;
                  return BackdropFilter(
                    filter: ImageFilter.blur(sigmaX: blur, sigmaY: blur),
                    child: Container(
                      color: Colors.black.withValues(alpha: 0.55 * fadeValue),
                    ),
                  );
                },
              ),
            ),
            Positioned.fill(
              child: GestureDetector(
                onTap: _close,
                behavior: HitTestBehavior.translucent,
              ),
            ),
            Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(
                    vertical: 24, horizontal: 24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    AnimatedBuilder(
                      animation: _controller,
                      builder: (context, child) {
                        return Transform(
                          alignment: Alignment.center,
                          transform: Matrix4.identity()
                            ..setEntry(3, 2, 0.0012)
                            ..rotateY(_angle.value)
                            ..scaleByDouble(_cardScale.value, _cardScale.value, _cardScale.value, 1.0),
                          child: Opacity(
                            opacity: _cardOpacity.value.clamp(0.0, 1.0),
                            child: child,
                          ),
                        );
                      },
                      child: GestureDetector(
                        onTap: () {},
                        child: VerifiedDonorCard(
                          user: widget.user,
                          displayDonorType: widget.displayDonorType,
                        ),
                      ),
                    ),
                    const SizedBox(height: 22),
                    FadeTransition(
                      opacity: _backdropFade,
                      child: GestureDetector(
                        onTap: _close,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 28, vertical: 14),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(100),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.2),
                                blurRadius: 12,
                                offset: const Offset(0, 4),
                              ),
                            ],
                          ),
                          child: const Text(
                            'Close Card',
                            style: TextStyle(
                              fontFamily: 'GoogleSans',
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF690118),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}