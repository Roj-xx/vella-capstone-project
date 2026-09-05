import 'package:flutter/material.dart';
import '../theme/theme.dart';

/// Tradisyonal na simpleng alert message box.
class AppMessageModal {
  const AppMessageModal._();

  static Future<T?> show<T>({
    required BuildContext context,
    required String title,
    required String message,
    String actionText = 'OK',
  }) {
    return showDialog<T>(
      context: context,
      builder: (context) {
        return AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
          ),
          title: Text(title, style: AppTextStyles.headingSmall),
          content: Text(
            message,
            style: AppTextStyles.body.copyWith(height: 1.4),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: Text(
                actionText,
                style: AppTextStyles.label.copyWith(
                  color: AppColors.accent_color,
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}