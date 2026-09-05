import 'dart:ui';
import 'package:flutter/material.dart';
import '../theme/theme.dart';

/// Espesyal na Modal para sa Verified Premium Donor Card
class AppVerifiedCardModal {
  const AppVerifiedCardModal._();

  static void show(
    BuildContext context, {
    required Widget donorCard,
    required VoidCallback onClose,
  }) {
    showDialog(
      context: context,
      barrierDismissible: true,
      builder: (BuildContext context) {
        return BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 8, sigmaY: 8), // Pag-blur sa likuran
          child: Dialog(
            backgroundColor: Colors.transparent,
            elevation: 0,
            insetPadding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Ang floating Donor Card mismo
                donorCard,
                const SizedBox(height: 24),
                // "Close" o "Not Now" button para lumabas
                SizedBox(
                  width: 140,
                  height: 48,
                  child: ElevatedButton(
                    onPressed: () {
                      Navigator.pop(context);
                      onClose();
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.white,
                      foregroundColor: AppColors.accent_color,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(100),
                      ),
                      elevation: 4,
                      shadowColor: Colors.black26,
                    ),
                    child: const Text(
                      'Close Card',
                      style: TextStyle(
                        fontFamily: 'GoogleSans',
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}