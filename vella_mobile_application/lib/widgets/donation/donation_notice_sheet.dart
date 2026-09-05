import 'dart:ui';

import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';
import '../../core/utils/responsive.dart';

/// Bottom sheet na nagpapaalam sa donor tungkol sa eligibility screening
/// bago pumasok sa checklist. May "I agree" checkbox bago mag-enable
/// ang "Start Screening" button.
///
/// 🔵 Ginawa nang gamit ang `showGeneralDialog` + `BackdropFilter`
/// (kaparehong pattern ng `donation_confirmation_sheet.dart`) para may
/// malinaw na blurred backdrop sa likod ng sheet kapag lumabas ito.
///
/// 🔵 Buong responsive na rin (`context.rs` / `context.rf`) at pinaliit
/// ang mga font size/spacing na dating masyadong malaki.
Future<void> showDonationNoticeSheet({
  required BuildContext context,
  required VoidCallback onStartScreening,
  required VoidCallback onCancel,
}) {
  bool isAgreed = false;

  return showGeneralDialog<void>(
    context: context,
    barrierDismissible: true,
    barrierLabel: 'Eligibility Screening Notice',
    barrierColor: Colors.black.withValues(alpha: 0.001),
    transitionDuration: const Duration(milliseconds: 320),
    pageBuilder: (dialogContext, animation, secondaryAnimation) {
      return BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 5, sigmaY: 5),
        child: Align(
          alignment: Alignment.bottomCenter,
          child: Material(
            color: Colors.transparent,
            child: StatefulBuilder(
              builder: (context, setModalState) {
                return SafeArea(
                  top: false,
                  child: ConstrainedBox(
                    constraints: BoxConstraints(maxHeight: context.hp(90)),
                    child: SingleChildScrollView(
                      child: DecoratedBox(
                        decoration: const BoxDecoration(
                          color: Colors.white,
                          borderRadius:
                              BorderRadius.vertical(top: Radius.circular(28)),
                        ),
                        child: Padding(
                          padding: EdgeInsets.fromLTRB(
                            context.rs(20),
                            context.rs(12),
                            context.rs(20),
                            MediaQuery.of(dialogContext).padding.bottom +
                                context.rs(20),
                          ),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Center(
                                child: Container(
                                  width: context.rs(40),
                                  height: context.rs(4),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFE4E7EC),
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                ),
                              ),
                              SizedBox(height: context.rs(24)),
                              Center(
                                child: Container(
                                  padding: EdgeInsets.all(context.rs(14)),
                                  decoration: const BoxDecoration(
                                    color: Color(0xFFFFF1F1),
                                    shape: BoxShape.circle,
                                  ),
                                  child: Icon(
                                    Icons.campaign_rounded,
                                    color: const Color(0xFFB3001B),
                                    size: context.rs(34),
                                  ),
                                ),
                              ),
                              SizedBox(height: context.rs(16)),
                              Text(
                                'Eligibility Screening Notice',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontFamily: 'GoogleSans',
                                  fontSize: context.rf(17),
                                  fontWeight: FontWeight.w700,
                                  color: const Color(0xFF101828),
                                ),
                              ),
                              SizedBox(height: context.rs(12)),
                              Container(
                                padding: EdgeInsets.all(context.rs(16)),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFFFF1F1),
                                  borderRadius: BorderRadius.circular(14),
                                  border: Border.all(
                                      color: const Color(0xFFFEE4E2)),
                                ),
                                child: Text(
                                  'To help ensure a safe blood donation process, you will be asked a series of eligibility screening questions. Your responses will be kept confidential and used only to assess your eligibility. Please answer all questions honestly and accurately.',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    fontFamily: 'GoogleSans',
                                    fontSize: context.rf(11.5),
                                    height: 1.5,
                                    fontWeight: FontWeight.w400,
                                    color: const Color(0xFFB42318),
                                  ),
                                ),
                              ),
                              SizedBox(height: context.rs(18)),
                              GestureDetector(
                                onTap: () => setModalState(
                                    () => isAgreed = !isAgreed),
                                behavior: HitTestBehavior.opaque,
                                child: Row(
                                  children: [
                                    Checkbox(
                                      value: isAgreed,
                                      activeColor: AppColors.accent_color,
                                      onChanged: (val) => setModalState(
                                          () => isAgreed = val ?? false),
                                    ),
                                    Expanded(
                                      child: Text(
                                        'I understand and agree to Proceed',
                                        style: TextStyle(
                                          fontFamily: 'GoogleSans',
                                          fontSize: context.rf(13),
                                          fontWeight: FontWeight.w500,
                                          color: const Color(0xFF344054),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              SizedBox(height: context.rs(20)),

                              // Standard 44 na height, kaparehong sukat ng
                              // mga ibang primary button sa app (tingnan
                              // `eligibility_sheet.dart`,
                              // `donation_confirmation_sheet.dart`).
                              Container(
                                height: context.rs(44),
                                decoration: BoxDecoration(
                                  borderRadius:
                                      BorderRadius.circular(context.rs(14)),
                                  gradient: isAgreed
                                      ? AppColors.accentLinearGradient
                                      : null,
                                  color: isAgreed
                                      ? null
                                      : const Color(0xFFEAECF0),
                                ),
                                child: ElevatedButton(
                                  onPressed: isAgreed
                                      ? () {
                                          Navigator.pop(dialogContext);
                                          onStartScreening();
                                        }
                                      : null,
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: Colors.transparent,
                                    shadowColor: Colors.transparent,
                                    elevation: 0,
                                    padding: EdgeInsets.zero,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(
                                          context.rs(14)),
                                    ),
                                  ),
                                  child: FittedBox(
                                    fit: BoxFit.scaleDown,
                                    child: Text(
                                      'Start Screening',
                                      style: TextStyle(
                                        fontFamily: 'GoogleSans',
                                        fontSize: context.rf(14),
                                        fontWeight: FontWeight.w700,
                                        color: isAgreed
                                            ? Colors.white
                                            : const Color(0xFF98A2B3),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                              SizedBox(height: context.rs(10)),

                              SizedBox(
                                height: context.rs(44),
                                child: TextButton(
                                  onPressed: () {
                                    Navigator.pop(dialogContext);
                                    onCancel();
                                  },
                                  style: TextButton.styleFrom(
                                    backgroundColor:
                                        const Color(0xFFF2F4F7),
                                    padding: EdgeInsets.zero,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(
                                          context.rs(14)),
                                    ),
                                  ),
                                  child: FittedBox(
                                    fit: BoxFit.scaleDown,
                                    child: Text(
                                      'Cancel',
                                      style: TextStyle(
                                        fontFamily: 'GoogleSans',
                                        fontSize: context.rf(13),
                                        fontWeight: FontWeight.w700,
                                        color: const Color(0xFF344054),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ),
      );
    },
    transitionBuilder: (context, animation, secondaryAnimation, child) {
      final curved =
          CurvedAnimation(parent: animation, curve: Curves.easeOutCubic);
      return FadeTransition(
        opacity: CurvedAnimation(parent: animation, curve: Curves.easeOut),
        child: SlideTransition(
          position: Tween<Offset>(
            begin: const Offset(0, 1),
            end: Offset.zero,
          ).animate(curved),
          child: child,
        ),
      );
    },
  );
}