import 'package:flutter/material.dart';
import '../core/theme/theme.dart';
import '../widgets/shared/widgets/widgets.dart';

class GuestModeScreen extends StatelessWidget {
  const GuestModeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: const VellaAppBar(
        title: 'Guest Mode',
        automaticallyImplyLeading: true,
      ),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(
              Icons.person_outline,
              size: 90,
              color: AppColors.accent_color,
            ),
            const SizedBox(height: 20),
            const Text(
              'Welcome to Guest Mode',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 28,
                fontWeight: FontWeight.w700,
                color: Colors.black,
              ),
            ),
            const SizedBox(height: 12),
            const Text(
              'You are currently using the app as a guest. Some features may be limited until you register or log in.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontFamily: 'GoogleSans',
                fontSize: 15,
                fontWeight: FontWeight.w400,
                color: Colors.black54,
                height: 1.5,
              ),
            ),
            const SizedBox(height: 30),

            SizedBox(
              width: double.infinity,
              child: AccentGradientButton(
                text: 'Continue',
                height: 56,
                borderRadius: 14,
                onPressed: () {
                  // dito mo ilalagay sa future kung saan pupunta
                },
                textStyle: const TextStyle(
                  fontFamily: 'GoogleSans',
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
