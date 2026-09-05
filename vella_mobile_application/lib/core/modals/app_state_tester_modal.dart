import 'dart:ui';
import 'package:flutter/material.dart';

/// Pangunahing modal selector para sa pag-test ng iba't ibang
/// verification states (mula sa image_e38a7a.png)
class AppStateTesterModal {
  const AppStateTesterModal._();

  static void show(
    BuildContext context, {
    required Function(String) onStatusSelected,
  }) {
    showDialog(
      context: context,
      barrierDismissible: true,
      builder: (BuildContext context) {
        return BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 8, sigmaY: 8), // Blur effect para sa background
          child: Dialog(
            backgroundColor: Colors.transparent,
            elevation: 0,
            insetPadding: const EdgeInsets.symmetric(horizontal: 40),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                _buildTesterButton(
                  text: 'Incomplete Profile',
                  color: const Color(0xFFC0C0C0),
                  onTap: () {
                    Navigator.pop(context);
                    onStatusSelected('incomplete');
                  },
                ),
                const SizedBox(height: 12),
                _buildTesterButton(
                  text: 'Pending',
                  color: const Color(0xFFFFB03A),
                  onTap: () {
                    Navigator.pop(context);
                    onStatusSelected('pending');
                  },
                ),
                const SizedBox(height: 12),
                _buildTesterButton(
                  text: 'Action Required',
                  color: const Color(0xFFFF7E8A),
                  onTap: () {
                    Navigator.pop(context);
                    onStatusSelected('actionRequired');
                  },
                ),
                const SizedBox(height: 12),
                _buildTesterButton(
                  text: 'Verified Donor',
                  color: const Color(0xFF00E676),
                  onTap: () {
                    Navigator.pop(context);
                    onStatusSelected('verified');
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  /// Helper button widget para sa State Tester
  static Widget _buildTesterButton({
    required String text,
    required Color color,
    required VoidCallback onTap,
  }) {
    return Container(
      width: double.infinity,
      height: 52,
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.12),
            blurRadius: 8,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(16),
          child: Center(
            child: Text(
              text,
              style: const TextStyle(
                fontFamily: 'GoogleSans',
                color: Colors.white,
                fontSize: 16,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ),
      ),
    );
  }
}