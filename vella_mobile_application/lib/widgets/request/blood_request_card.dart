import 'package:flutter/material.dart';
import '../../core/theme/theme.dart';
import '../../core/models/blood_request_model.dart';
import '../../core/utils/responsive.dart';
import '../profile/donor_status.dart';

class BloodRequestCard extends StatelessWidget {
  final BloodRequestModel request;
  final int currentResponses;
  final int maxResponses;
  final VoidCallback? onRespond;
  final VoidCallback? onCancel;
  final VoidCallback? onIneligible;

  final String donorBloodType;

  const BloodRequestCard({
    super.key,
    required this.request,
    this.currentResponses = 34,
    this.maxResponses = 40,
    this.onRespond,
    this.onCancel,
    this.onIneligible,
    this.donorBloodType = 'O+',
  });

  bool _isCompatible(String patientBloodType) {
    return canDonateBloodType(
      donorBloodType: donorBloodType,
      recipientBloodType: patientBloodType,
    );
  }

  @override
  Widget build(BuildContext context) {
    final safeMaxResponses = maxResponses > 0 ? maxResponses : 1;
    final safeCurrentResponses = currentResponses.clamp(0, safeMaxResponses);
    final double percentage = safeCurrentResponses / safeMaxResponses;
    final String percentageText = "${(percentage * 100).toInt()}%";
    final String timeRange = [request.startTime, request.endTime]
        .where((value) => value.trim().isNotEmpty)
        .join(' - ');

    final bool isCompatibleDonor = _isCompatible(request.bloodType);

    final bool isHighPriority =
        request.urgencyLevel.toLowerCase() == 'urgent' ||
        request.urgencyLevel.toLowerCase() == 'high priority' ||
        request.urgencyLevel.toLowerCase() == 'high';
    final status = request.status.toLowerCase();
    final bool isPastRequest =
        !(status == 'active' ||
            status == 'responded' ||
            status == 'slots full' ||
            status == 'rescheduled');

    final Color tagBgColor = isHighPriority
        ? const Color(0xFFFFEBEE)
        : const Color(0xFFE8F5E9);
    final Color tagTextColor = isHighPriority
        ? AppColors.brandRed
        : const Color(0xFF2E7D32);
    final IconData tagIcon = isHighPriority
        ? Icons.error_outline
        : Icons.check_circle_outline;

    return Opacity(
      opacity: isCompatibleDonor ? 1.0 : 0.55,
      child: Container(
        margin: EdgeInsets.only(bottom: context.rs(16)),
        padding: EdgeInsets.all(context.rs(16)),
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(context.rs(16)),
          border: Border.all(color: AppColors.divider, width: 1),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.02),
              blurRadius: 8,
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
                Stack(
                  alignment: Alignment.topRight,
                  children: [
                    Container(
                      width: context.rs(60),
                      height: context.rs(60),
                      decoration: BoxDecoration(
                        gradient: AppColors.accentLinearGradient,
                        borderRadius: BorderRadius.circular(context.rs(12)),
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        request.bloodType,
                        style: TextStyle(
                          fontFamily: AppTextStyles.fontFamily,
                          color: Colors.white,
                          fontSize: context.rf(22),
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                    if (isCompatibleDonor)
                      Container(
                        transform: Matrix4.translationValues(4, -4, 0),
                        padding: EdgeInsets.all(context.rs(2)),
                        decoration: const BoxDecoration(
                          color: Colors.white,
                          shape: BoxShape.circle,
                        ),
                        child: Icon(
                          Icons.check_circle,
                          color: Color(0xFF4CAF50),
                          size: context.rs(16),
                        ),
                      ),
                  ],
                ),
                SizedBox(width: context.rs(16)),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              request.patientName.trim().isNotEmpty
                                  ? request.patientName
                                  : '${request.bloodType} Needed',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: AppTextStyles.headingSmall.copyWith(
                                fontSize: context.rf(16),
                                color: AppColors.textPrimary,
                              ),
                            ),
                          ),
                          SizedBox(width: context.rs(8)),
                          if (!isPastRequest)
                            Container(
                              padding: EdgeInsets.symmetric(
                                horizontal: context.rs(8),
                                vertical: context.rs(4),
                              ),
                              decoration: BoxDecoration(
                                color: tagBgColor,
                                borderRadius: BorderRadius.circular(
                                  context.rs(20),
                                ),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(
                                    tagIcon,
                                    size: context.rs(12),
                                    color: tagTextColor,
                                  ),
                                  SizedBox(width: context.rs(4)),
                                  Text(
                                    isHighPriority
                                        ? 'High Priority'
                                        : 'Normal',
                                    style: TextStyle(
                                      fontFamily: AppTextStyles.fontFamily,
                                      color: tagTextColor,
                                      fontSize: context.rf(10),
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                        ],
                      ),
                      SizedBox(height: context.rs(6)),
                      Row(
                        children: [
                          Icon(
                            Icons.location_on_outlined,
                            size: context.rs(12),
                            color: AppColors.textMuted,
                          ),
                          SizedBox(width: context.rs(4)),
                          Expanded(
                            child: Text.rich(
                              TextSpan(
                                style: AppTextStyles.body.copyWith(
                                  fontSize: context.rf(11),
                                  color: AppColors.textSecondary,
                                ),
                                children: [
                                  TextSpan(
                                    text: request.hospitalAddress,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w700,
                                      color: AppColors.textPrimary,
                                    ),
                                  ),
                                  TextSpan(text: ' - ${request.hospitalName}'),
                                ],
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                      SizedBox(height: context.rs(4)),
                      Row(
                        children: [
                          Icon(
                            Icons.calendar_today_outlined,
                            size: context.rs(12),
                            color: AppColors.textMuted,
                          ),
                          SizedBox(width: context.rs(4)),
                          Text(
                            "${request.dateNeeded.month}/${request.dateNeeded.day}/${request.dateNeeded.year}",
                            style: AppTextStyles.body.copyWith(
                              fontSize: context.rf(11),
                              color: AppColors.textSecondary,
                            ),
                          ),
                        ],
                      ),
                      SizedBox(height: context.rs(4)),
                      Row(
                        children: [
                          Icon(
                            Icons.access_time,
                            size: context.rs(12),
                            color: AppColors.textMuted,
                          ),
                          SizedBox(width: context.rs(4)),
                          Text(
                            timeRange.isEmpty ? 'Time not specified' : timeRange,
                            style: AppTextStyles.body.copyWith(
                              fontSize: context.rf(11),
                              color: AppColors.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
            SizedBox(height: context.rs(12)),

            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Icon(
                      Icons.people_outline,
                      size: context.rs(14),
                      color: AppColors.textSecondary,
                    ),
                    SizedBox(width: context.rs(4)),
                    Text(
                      "$safeCurrentResponses / $safeMaxResponses",
                      style: AppTextStyles.bodyMedium.copyWith(
                        fontSize: context.rf(11),
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
                Text(
                  percentageText,
                  style: AppTextStyles.bodyMedium.copyWith(
                    fontSize: context.rf(11),
                    fontWeight: FontWeight.bold,
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
            SizedBox(height: context.rs(6)),
            ClipRRect(
              borderRadius: BorderRadius.circular(context.rs(10)),
              child: LinearProgressIndicator(
                value: percentage,
                backgroundColor: AppColors.divider.withValues(alpha: 0.5),
                valueColor: const AlwaysStoppedAnimation<Color>(
                  AppColors.brandRed,
                ),
                minHeight: context.rs(6),
              ),
            ),
            SizedBox(height: context.rs(14)),

            if (!isCompatibleDonor && !isPastRequest)
              _buildIncompatibleButton(context)
            else
              _buildActionButton(context),
          ],
        ),
      ),
    );
  }

  Widget _buildIncompatibleButton(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      height: context.rs(44),
      child: ElevatedButton(
        onPressed: onIneligible,
        style: ElevatedButton.styleFrom(
          backgroundColor: const Color(0xFFE6A0A8),
          padding: EdgeInsets.zero,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(context.rs(14)),
          ),
          elevation: 0,
        ),
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(
            'Respond to Blood Request',
            style: TextStyle(
              fontFamily: AppTextStyles.fontFamily,
              color: Colors.white,
              fontWeight: FontWeight.bold,
              fontSize: context.rf(13),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildActionButton(BuildContext context) {
    final String statusInfo = request.statusMessage ?? '';
    final double btnHeight = context.rs(44);
    final double radius = context.rs(14);

    switch (request.status.toLowerCase()) {
      case 'pending':
      case 'active':
      case 'rescheduled':
      case 'postponed':
        return SizedBox(
          width: double.infinity,
          height: btnHeight,
          child: ElevatedButton(
            onPressed: onRespond,
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.brandRed,
              padding: EdgeInsets.zero,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(radius),
              ),
              elevation: 0,
            ),
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                'Respond to Blood Request',
                style: TextStyle(
                  fontFamily: AppTextStyles.fontFamily,
                  color: Colors.white,
                  fontWeight: FontWeight.bold,
                  fontSize: context.rf(13),
                ),
              ),
            ),
          ),
        );

      case 'responded':
        return Column(
          children: [
            Container(
              width: double.infinity,
              height: btnHeight,
              decoration: BoxDecoration(
                color: const Color(0xFFE8F5E9),
                borderRadius: BorderRadius.circular(radius),
                border: Border.all(color: const Color(0xFF81C784)),
              ),
              alignment: Alignment.center,
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(Icons.check,
                        color: const Color(0xFF2E7D32), size: context.rs(15)),
                    SizedBox(width: context.rs(6)),
                    Text(
                      statusInfo.isNotEmpty
                          ? statusInfo
                          : 'Responded • Successfully Registered',
                      style: TextStyle(
                        fontFamily: AppTextStyles.fontFamily,
                        color: const Color(0xFF2E7D32),
                        fontWeight: FontWeight.bold,
                        fontSize: context.rf(13),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(height: context.rs(8)),
            SizedBox(
              width: double.infinity,
              height: btnHeight,
              child: TextButton(
                onPressed: onCancel,
                style: TextButton.styleFrom(
                  backgroundColor: const Color(0xFFF0F0F0),
                  foregroundColor: AppColors.textMuted,
                  padding: EdgeInsets.zero,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(radius),
                  ),
                ),
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(
                    'Cancel',
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: context.rf(13),
                    ),
                  ),
                ),
              ),
            ),
          ],
        );

      case 'fulfilled':
        return Column(
          children: [
            Container(
              width: double.infinity,
              height: btnHeight,
              decoration: BoxDecoration(
                color: const Color(0xFFE8F5E9),
                borderRadius: BorderRadius.circular(radius),
                border: Border.all(color: const Color(0xFF81C784)),
              ),
              alignment: Alignment.center,
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(
                      Icons.check_circle_outline,
                      color: const Color(0xFF2E7D32),
                      size: context.rs(15),
                    ),
                    SizedBox(width: context.rs(6)),
                    Text(
                      'Request Fulfilled',
                      style: TextStyle(
                        fontFamily: AppTextStyles.fontFamily,
                        color: const Color(0xFF2E7D32),
                        fontWeight: FontWeight.bold,
                        fontSize: context.rf(13),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(height: context.rs(8)),
            Container(
              width: double.infinity,
              padding: EdgeInsets.all(context.rs(12)),
              decoration: BoxDecoration(
                color: const Color(0xFFE8F5E9).withValues(alpha: 0.5),
                borderRadius: BorderRadius.circular(context.rs(12)),
                border: Border.all(color: const Color(0xFFE8F5E9)),
              ),
              child: Row(
                children: [
                  Icon(
                    Icons.check_circle,
                    color: const Color(0xFF4CAF50),
                    size: context.rs(18),
                  ),
                  SizedBox(width: context.rs(8)),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Donation Verified',
                          style: TextStyle(
                            fontFamily: AppTextStyles.fontFamily,
                            color: const Color(0xFF2E7D32),
                            fontWeight: FontWeight.bold,
                            fontSize: context.rf(13),
                          ),
                        ),
                        Text(
                          statusInfo.isNotEmpty
                              ? statusInfo
                              : 'Your donation has been verified by the medical administrator.',
                          style: TextStyle(
                            fontFamily: AppTextStyles.fontFamily,
                            color: Colors.black54,
                            fontSize: context.rf(10),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        );

      case 'cancelled':
        return _finalStatusBlock(
          context: context,
          title: 'Request Cancelled',
          buttonLabel: 'Cancelled',
          message: statusInfo.isNotEmpty
              ? statusInfo
              : 'This request has been cancelled and is no longer accepting responses.',
        );

      case 'missed':
        return _finalStatusBlock(
          context: context,
          title: 'Request Missed',
          buttonLabel: 'Request Missed',
          message: statusInfo.isNotEmpty
              ? statusInfo
              : 'This request is no longer active.',
        );

      case 'slotsfull':
      case 'slots full':
      default:
        return Column(
          children: [
            Container(
              width: double.infinity,
              height: btnHeight,
              decoration: BoxDecoration(
                color: AppColors.disabled.withValues(alpha: 0.5),
                borderRadius: BorderRadius.circular(radius),
              ),
              alignment: Alignment.center,
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(Icons.close,
                        color: AppColors.textMuted, size: context.rs(15)),
                    SizedBox(width: context.rs(6)),
                    Text(
                      'Slots Full',
                      style: TextStyle(
                        fontFamily: AppTextStyles.fontFamily,
                        color: AppColors.textMuted,
                        fontWeight: FontWeight.bold,
                        fontSize: context.rf(13),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(height: context.rs(8)),
            Container(
              width: double.infinity,
              padding: EdgeInsets.all(context.rs(12)),
              decoration: BoxDecoration(
                color: const Color(0xFFFFEBEE),
                borderRadius: BorderRadius.circular(context.rs(12)),
                border: Border.all(color: const Color(0xFFFFCDD2)),
              ),
              child: Row(
                children: [
                  Icon(
                    Icons.error_outline,
                    color: const Color(0xFFD32F2F),
                    size: context.rs(18),
                  ),
                  SizedBox(width: context.rs(8)),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Slots Full',
                          style: TextStyle(
                            fontFamily: AppTextStyles.fontFamily,
                            color: const Color(0xFFD32F2F),
                            fontWeight: FontWeight.bold,
                            fontSize: context.rf(13),
                          ),
                        ),
                        Text(
                          statusInfo.isNotEmpty
                              ? statusInfo
                              : 'This blood request has reached its maximum number of participants.',
                          style: TextStyle(
                            fontFamily: AppTextStyles.fontFamily,
                            color: Colors.black54,
                            fontSize: context.rf(10),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        );
    }
  }

  Widget _finalStatusBlock({
    required BuildContext context,
    required String title,
    required String buttonLabel,
    required String message,
  }) {
    final double btnHeight = context.rs(44);
    final double radius = context.rs(14);

    return Column(
      children: [
        Container(
          width: double.infinity,
          height: btnHeight,
          decoration: BoxDecoration(
            color: AppColors.disabled.withValues(alpha: 0.5),
            borderRadius: BorderRadius.circular(radius),
          ),
          alignment: Alignment.center,
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  Icons.cancel_outlined,
                  color: AppColors.textMuted,
                  size: context.rs(15),
                ),
                SizedBox(width: context.rs(6)),
                Text(
                  buttonLabel,
                  style: TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    color: AppColors.textMuted,
                    fontWeight: FontWeight.bold,
                    fontSize: context.rf(13),
                  ),
                ),
              ],
            ),
          ),
        ),
        SizedBox(height: context.rs(8)),
        Container(
          width: double.infinity,
          padding: EdgeInsets.all(context.rs(12)),
          decoration: BoxDecoration(
            color: const Color(0xFFFFEBEE),
            borderRadius: BorderRadius.circular(context.rs(12)),
            border: Border.all(color: const Color(0xFFFFCDD2)),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(
                Icons.error_outline,
                color: const Color(0xFFD32F2F),
                size: context.rs(18),
              ),
              SizedBox(width: context.rs(8)),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: TextStyle(
                        fontFamily: AppTextStyles.fontFamily,
                        color: const Color(0xFFD32F2F),
                        fontWeight: FontWeight.bold,
                        fontSize: context.rf(13),
                      ),
                    ),
                    SizedBox(height: context.rs(4)),
                    Text(
                      message,
                      style: TextStyle(
                        fontFamily: AppTextStyles.fontFamily,
                        color: Colors.black54,
                        fontSize: context.rf(10),
                        height: 1.35,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class BloodMetricCard extends StatelessWidget {
  final String title;
  final String value;
  final String subtitle;

  const BloodMetricCard({
    super.key,
    required this.title,
    required this.value,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 105,
      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
      decoration: BoxDecoration(
        color: const Color(0xFFFFEBEE),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFFFCDD2).withValues(alpha: 0.5)),
      ),
      child: Column(
        children: [
          Text(
            title,
            style: const TextStyle(
              fontFamily: AppTextStyles.fontFamily,
              fontSize: 10,
              fontWeight: FontWeight.bold,
              color: Colors.black54,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            value,
            style: const TextStyle(
              fontFamily: AppTextStyles.fontFamily,
              fontSize: 24,
              fontWeight: FontWeight.bold,
              color: AppColors.brandRed,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            subtitle,
            style: const TextStyle(
              fontFamily: AppTextStyles.fontFamily,
              fontSize: 8,
              color: Colors.black45,
            ),
          ),
        ],
      ),
    );
  }
}