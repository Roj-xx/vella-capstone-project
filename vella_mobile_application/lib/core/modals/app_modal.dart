import 'package:flutter/material.dart';

import 'app_message_modal.dart';
import 'app_state_tester_modal.dart';
import 'app_status_modal.dart';
import 'app_verified_card_modal.dart';

export 'app_message_modal.dart';
export 'app_state_tester_modal.dart';
export 'app_status_modal.dart';
export 'app_verified_card_modal.dart';

/// Backward-compatible facade. Pinapanatili ang lumang API
/// (AppModal.showMessage, AppModal.showIncompleteModal, atbp.)
/// para hindi mo na kailangang baguhin ang existing calls sa app mo.
/// Bago, mas mainam nang direktang gamitin ang hiwalay na classes:
/// AppMessageModal, AppStateTesterModal, AppStatusModal, AppVerifiedCardModal.
class AppModal {
  const AppModal._();

  static Future<T?> showMessage<T>({
    required BuildContext context,
    required String title,
    required String message,
    String actionText = 'OK',
  }) {
    return AppMessageModal.show<T>(
      context: context,
      title: title,
      message: message,
      actionText: actionText,
    );
  }

  static void showStateTester(
    BuildContext context, {
    required Function(String) onStatusSelected,
  }) {
    AppStateTesterModal.show(context, onStatusSelected: onStatusSelected);
  }

  static void showIncompleteModal(BuildContext context, {required VoidCallback onSetup}) {
    AppStatusModal.showIncomplete(context, onSetup: onSetup);
  }

  // 🔗 Dating `onDashboard` (button na "Back to Dashboard" na diretsong
  // bumabalik sa Dashboard). Ngayon, "View Application" na ang button
  // (tingnan `AppStatusModal.showPending`), kaya `onViewApplication` na
  // ang pangalan ng parameter dito para tumugma — dumadaan na ito sa
  // `ViewApplicationScreen` sa halip na sa Dashboard.
  static void showPendingModal(BuildContext context, {required VoidCallback onViewApplication}) {
    AppStatusModal.showPending(context, onViewApplication: onViewApplication);
  }

  static void showActionRequiredModal(BuildContext context, {required VoidCallback onEdit}) {
    AppStatusModal.showActionRequired(context, onEdit: onEdit);
  }

  static void showVerifiedCardModal(
    BuildContext context, {
    required Widget donorCard,
    required VoidCallback onClose,
  }) {
    AppVerifiedCardModal.show(context, donorCard: donorCard, onClose: onClose);
  }
}