import 'package:flutter/material.dart';

/// Corner radius ng larawan sa loob ng CLOSED card (maliit, listahan).
const BorderRadius kDonationCardImageRadius = BorderRadius.only(
  topLeft: Radius.circular(24),
  topRight: Radius.circular(24),
);

/// Corner radius ng larawan sa loob ng OPEN confirmation bottom sheet
/// (malaki, nasa taas ng sheet).
const BorderRadius kDonationSheetImageRadius = BorderRadius.only(
  topLeft: Radius.circular(32),
  topRight: Radius.circular(32),
);

/// Reusable Hero-wrapped na larawan ng donation drive — ginagamit ito
/// PAREHO sa maliit na card (list) at sa malaking image sa taas ng
/// confirmation bottom sheet, para tiyak na magkatugma/"sakto" ang
/// pagitan ng dalawa.
///
/// May custom na `flightShuttleBuilder` dito para "smart"/tuluy-tuloy ang
/// pag-morph ng corner radius habang "naglilipad" ang larawan sa pagitan
/// ng maliit (24) at malaking (32) bilog na sulok — sa halip na biglaang
/// "snap" mula sa isa papunta sa isa. Gumagamit din ng
/// `MaterialRectArcTween` (sa halip na default na straight-line tween)
/// para sa mas natural/"Material" na motion habang lumalaki ito — ito
/// mismo ang gumagawa ng "slide up + zoom in" na tingin nang sabay-sabay
/// at maayos, hindi magulo.
class DonationHeroImage extends StatelessWidget {
  final String heroTag;
  final String imageUrl;
  final double height;
  final BorderRadius borderRadius;

  const DonationHeroImage({
    super.key,
    required this.heroTag,
    required this.imageUrl,
    required this.height,
    required this.borderRadius,
  });

  Widget _buildImage() {
    final isNetworkImage =
        imageUrl.startsWith('http://') || imageUrl.startsWith('https://');

    if (imageUrl.trim().isEmpty) {
      return _buildImageFallback();
    }

    return isNetworkImage
        ? Image.network(
            imageUrl,
            height: height,
            width: double.infinity,
            fit: BoxFit.cover,
            errorBuilder: (context, error, stackTrace) => _buildImageFallback(),
          )
        : Image.asset(
            imageUrl,
            height: height,
            width: double.infinity,
            fit: BoxFit.cover,
            errorBuilder: (context, error, stackTrace) => _buildImageFallback(),
          );
  }

  Widget _buildImageFallback() {
    return Container(
      height: height,
      color: Colors.grey[200],
      child: const Icon(
        Icons.broken_image_outlined,
        color: Colors.grey,
        size: 48,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Hero(
      tag: heroTag,
      // Konting arc sa motion (hindi completely straight na linya) habang
      // "lumilipad" ang larawan — mas "smart"/natural ang tingin nito
      // kaysa default na linear rect tween.
      createRectTween: (begin, end) =>
          MaterialRectArcTween(begin: begin, end: end),
      flightShuttleBuilder: (
        flightContext,
        animation,
        flightDirection,
        fromHeroContext,
        toHeroContext,
      ) {
        final bool isPush = flightDirection == HeroFlightDirection.push;
        // Push (card -> sheet): maliit (24) papuntang malaki (32).
        // Pop (sheet -> card): malaki (32) pabalik sa maliit (24).
        final BorderRadius beginRadius =
            isPush ? kDonationCardImageRadius : kDonationSheetImageRadius;
        final BorderRadius endRadius =
            isPush ? kDonationSheetImageRadius : kDonationCardImageRadius;

        return AnimatedBuilder(
          animation: animation,
          builder: (context, child) {
            return ClipRRect(
              borderRadius: BorderRadius.lerp(
                beginRadius,
                endRadius,
                animation.value,
              )!,
              child: child,
            );
          },
          // Parehong BoxFit.cover at walang karagdagang width constraint
          // dito habang naglilipad — ang Hero/RectTween na mismo ang
          // bahalang mag-resize sa BUONG widget nang proporsyonal, kaya
          // hindi ito "napipiga"/na-distort sa pagitan ng maliit at
          // malaking sukat.
          child: _buildImage(),
        );
      },
      child: ClipRRect(
        borderRadius: borderRadius,
        child: _buildImage(),
      ),
    );
  }
}