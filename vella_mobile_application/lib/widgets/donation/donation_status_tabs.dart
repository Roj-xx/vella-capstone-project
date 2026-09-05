import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';

/// Isang oblong na "segmented control" — iisang container na may 2
/// segment sa loob, kung saan ang pulang background mismo ang naga-slide
/// papunta sa napiling side (kaliwa o kanan).
///
/// Ito ay eksaktong parehong disenyo/pagkakagawa ng `RequestStatusTabs`
/// (tingnan ang widget na iyon sa Blood Requests screen) — parehong
/// laki, parehong sliding-pill na paggalaw — dinala lang dito para
/// consistent ang tabs sa Donation Drives screen. Gumagamit ito ng
/// `LayoutBuilder` + `AnimatedPositioned` (sa halip na `AnimatedAlign`)
/// dahil eksakto/direkta nitong kino-compute ang pixel width at
/// x-offset ng pill base sa aktwal na lapad ng buong control — mas
/// maaasahang mag-a-animate ito kumpara sa pag-asa na lang sa Alignment
/// interpolation sa loob ng Stack.
class DonationStatusTabs extends StatelessWidget {
  static const List<String> tabs = [
    'Active Drives',
    'Past Drives',
  ];

  final String activeTab;
  final ValueChanged<String> onTabSelected;

  // Opsyonal na bilang na lalabas bilang "(N)" sa tabi ng bawat label —
  // hal. "Active Drives(4)". Kung null ang isa, walang ipapakitang
  // bilang para doon (para ligtas ang widget kahit hindi ito ipasa ng
  // parent).
  final int? activeCount;
  final int? pastCount;

  const DonationStatusTabs({
    super.key,
    required this.activeTab,
    required this.onTabSelected,
    this.activeCount,
    this.pastCount,
  });

  String _labelFor(String tab) {
    final count = tab == 'Active Drives' ? activeCount : pastCount;
    return count != null ? '$tab($count)' : tab;
  }

  @override
  Widget build(BuildContext context) {
    // .indexOf ay nagbabalik ng -1 kapag walang eksaktong tugma — dapat
    // hindi ito basta-basta na-clamp papuntang 0 nang tahimik, dahil kung
    // mangyari iyon (hal. may typo/extra whitespace sa `activeTab` mula
    // sa parent), palagi na lang "nakatutok" sa unang tab ang pill kahit
    // anong piliin — kaya mukhang "hindi gumagalaw" kahit tama naman ang
    // pagtawag sa onTabSelected.
    final rawIndex = tabs.indexOf(activeTab);
    final selectedIndex = rawIndex < 0 ? 0 : rawIndex;

    const double padding = 4;
    const double height = 42;

    return Container(
      height: height,
      padding: const EdgeInsets.all(padding),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(30),
        border: Border.all(color: AppColors.divider),
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          // `constraints.maxWidth` dito ay ang lapad na PAGKATAPOS ng
          // padding (dahil nasa loob na tayo ng Container's child, at
          // Container mismo ang naglalagay ng padding bago pa dumating
          // dito), kaya direkta na nating magagamit ito para sa segment
          // width — walang kailangang bawasin pa ng padding * 2.
          final segmentWidth = constraints.maxWidth / tabs.length;

          return Stack(
            children: [
              // Ang sliding pill — eksaktong `segmentWidth` ang lapad,
              // at ang `left` offset lang ang nag-a-animate papunta sa
              // 0 (unang segment) o `segmentWidth` (pangalawang segment).
              AnimatedPositioned(
                duration: const Duration(milliseconds: 280),
                curve: Curves.easeOutCubic,
                left: segmentWidth * selectedIndex,
                top: 0,
                bottom: 0,
                width: segmentWidth,
                child: Container(
                  decoration: BoxDecoration(
                    color: AppColors.accent_color,
                    borderRadius: BorderRadius.circular(30),
                  ),
                ),
              ),

              // Mga label — palaging nakatayo sa parehong posisyon
              // (hindi sila ang gumagalaw), kulay lang ng text ang
              // nag-a-animate papunta sa puti kapag "nasa loob" na ng
              // pulang pill. Ibinalik na sa orihinal na laki (12) —
              // ang dahilan kasi ng pagkasiksik ay ang "Filter" text sa
              // dropdown button (tingnan `donation_filter_sheet.dart`),
              // hindi ang laki ng font dito.
              Row(
                children: tabs.map((tab) {
                  final active = activeTab == tab;
                  return SizedBox(
                    width: segmentWidth,
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: () => onTabSelected(tab),
                      child: Center(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 4),
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            child: AnimatedDefaultTextStyle(
                              duration: const Duration(milliseconds: 220),
                              curve: Curves.easeOut,
                              style: TextStyle(
                                fontFamily: AppTextStyles.fontFamily,
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                color: active
                                    ? Colors.white
                                    : AppColors.textSecondary,
                              ),
                              child: Text(
                                _labelFor(tab),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
            ],
          );
        },
      ),
    );
  }
}