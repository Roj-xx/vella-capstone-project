import 'package:flutter/material.dart';
import '../theme/theme.dart';
import '../models/blood_request_model.dart';

// Premium Bottom Sheet Modal para sa Blood Request Details
class BloodRequestDetailsModal extends StatelessWidget {
  final BloodRequestModel request;
  final int currentResponses;
  final int maxResponses;

  const BloodRequestDetailsModal({
    super.key,
    required this.request,
    required this.currentResponses,
    required this.maxResponses,
  });

  // Helper method para sa pagpapakita ng bawat detalye sa loob ng modal (English UI)
  Widget _buildDetailRow(IconData icon, String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8.0),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: AppColors.textMuted, size: 20),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 11,
                    color: AppColors.textMuted,
                    fontWeight: FontWeight.w500,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  value,
                  style: const TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 14,
                    color: AppColors.textPrimary,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // Function na tatakbo kapag pinindot ang "Start Screening" button
  // Nagpapakita ng eksaktong "Before You Start" alert dialog na tumutugma sa disenyo
  void _handleStartScreening(BuildContext context) {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (BuildContext dialogContext) {
        return AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
          ),
          backgroundColor: AppColors.surface,
          title: Row(
            children: [
              const Icon(Icons.assignment_late_outlined, color: AppColors.brandRed, size: 28),
              const SizedBox(width: 10),
              Text(
                'Before You Start',
                style: AppTextStyles.headingSmall.copyWith(
                  color: AppColors.textPrimary,
                ),
              ),
            ],
          ),
          content: const Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Please answer the following questions with complete honesty. Your responses will determine your eligibility to donate blood.',
                style: TextStyle(
                  fontFamily: AppTextStyles.fontFamily,
                  fontSize: 14,
                  color: AppColors.textSecondary,
                  height: 1.5,
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.pop(dialogContext); // Isasara ang dialog disclaimer
              },
              child: const Text(
                'Cancel',
                style: TextStyle(
                  fontFamily: AppTextStyles.fontFamily,
                  color: AppColors.textSecondary,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            ElevatedButton(
              onPressed: () {
                Navigator.pop(dialogContext); // Isasara ang dialog
                Navigator.pop(context); // Isasara rin ang bottom details sheet
                
                // Navigation papunta sa Screening Questionnaire screen
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Redirecting to Screening Questionnaire...'),
                    backgroundColor: AppColors.brandRed,
                  ),
                );
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.brandRed,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16), // Rounded Corner 16 base sa image design
                ),
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
              ),
              child: const Text(
                'Start Screening',
                style: TextStyle(
                  fontFamily: AppTextStyles.fontFamily,
                  color: Colors.white,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
          ],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final double percentage = currentResponses / maxResponses;
    final String percentageText = "${(percentage * 100).toInt()}%";

    return Container(
      decoration: const BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.only(
          topLeft: Radius.circular(24),
          topRight: Radius.circular(24),
        ),
      ),
      padding: const EdgeInsets.only(
        top: 8,
        left: 20,
        right: 20,
        bottom: 24,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Slide indicator line sa pinakataas ng sheet
            Center(
              child: Container(
                width: 48,
                height: 4,
                decoration: BoxDecoration(
                  color: AppColors.divider,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: 20),

            // Patient Header Card
            Row(
              children: [
                Container(
                  width: 50,
                  height: 50,
                  decoration: BoxDecoration(
                    gradient: AppColors.accentLinearGradient,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    request.bloodType,
                    style: const TextStyle(
                      fontFamily: AppTextStyles.fontFamily,
                      color: Colors.white,
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Patient Information',
                        style: AppTextStyles.headingSmall.copyWith(
                          fontSize: 16,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      Text(
                        'Urgency Level: ${request.urgencyLevel}',
                        style: TextStyle(
                          fontFamily: AppTextStyles.fontFamily,
                          fontSize: 12,
                          color: request.urgencyLevel.toLowerCase() == 'urgent' 
                              ? AppColors.brandRed 
                              : const Color(0xFF2E7D32),
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const Divider(height: 32, color: AppColors.divider),

            // Mga Patient Fields (English UI labels)
            _buildDetailRow(Icons.person_outline, 'Patient Name', request.patientName),
            _buildDetailRow(Icons.local_hospital_outlined, 'Hospital / Location', request.hospitalName),
            _buildDetailRow(Icons.location_on_outlined, 'Hospital Address', request.hospitalAddress),
            _buildDetailRow(Icons.calendar_today_outlined, 'Needed Date', "${request.dateNeeded.month}/${request.dateNeeded.day}/${request.dateNeeded.year}"),
            _buildDetailRow(Icons.contact_phone_outlined, 'Contact Person', '${request.contactPerson} (${request.contactNumber})'),
            
            if (request.reason != null && request.reason!.isNotEmpty)
              _buildDetailRow(Icons.description_outlined, 'Reason / Medical Case', request.reason!),

            const SizedBox(height: 20),

            // Slots Progress Bar
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Committed Donors Slots',
                  style: TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 12,
                    color: AppColors.textSecondary,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                Text(
                  '$currentResponses / $maxResponses ($percentageText)',
                  style: const TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    fontSize: 12,
                    color: AppColors.textPrimary,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            ClipRRect(
              borderRadius: BorderRadius.circular(10),
              child: LinearProgressIndicator(
                value: percentage,
                backgroundColor: AppColors.divider.withValues(alpha: 0.5),
                valueColor: const AlwaysStoppedAnimation<Color>(AppColors.brandRed),
                minHeight: 8,
              ),
            ),
            const SizedBox(height: 28),

            // Start Screening Button (Premium Rounded 16 Style)
            SizedBox(
              width: double.infinity,
              height: 48,
              child: ElevatedButton(
                onPressed: () => _handleStartScreening(context), // Magbubukas ng confirmation disclaimer popup
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.brandRed,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                  elevation: 0,
                ),
                child: const Text(
                  'Start Screening',
                  style: TextStyle(
                    fontFamily: AppTextStyles.fontFamily,
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                    fontSize: 14,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}