import 'package:flutter/material.dart';

/// Lumalabas kapag walang match sa current search/filter/tab sa
/// listahan ng donation drives.
class DonationEmptyState extends StatelessWidget {
  const DonationEmptyState({super.key});

  @override
  Widget build(BuildContext context) {
    return const Center(
      child: Padding(
        padding: EdgeInsets.symmetric(vertical: 40),
        child: Column(
          children: [
            Icon(
              Icons.search_off_rounded,
              size: 48,
              color: Color(0xFF98A2B3),
            ),
            SizedBox(height: 12),
            Text(
              'No blood drives match the current filters.',
              style: TextStyle(
                fontFamily: 'GoogleSans',
                color: Color(0xFF667085),
              ),
            ),
          ],
        ),
      ),
    );
  }
}