import 'package:flutter/material.dart';

import '../../core/theme/theme.dart';

class RequestFilterSheet extends StatefulWidget {
  final List<String> municipalities;
  final String? selectedMunicipality;

  const RequestFilterSheet({
    super.key,
    required this.municipalities,
    this.selectedMunicipality,
  });

  @override
  State<RequestFilterSheet> createState() => _RequestFilterSheetState();
}

class _RequestFilterSheetState extends State<RequestFilterSheet> {
  String? selected;

  @override
  void initState() {
    super.initState();
    selected = widget.selectedMunicipality;
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 42,
                height: 4,
                decoration: BoxDecoration(
                  color: AppColors.divider,
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
            ),
            const SizedBox(height: 20),
            const Text(
              'Filter Blood Requests',
              style: AppTextStyles.headingSmall,
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String?>(
              initialValue: selected,
              decoration: InputDecoration(
                labelText: 'Municipality',
                filled: true,
                fillColor: AppColors.softInputFill,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                  borderSide: BorderSide.none,
                ),
              ),
              items: [
                const DropdownMenuItem<String?>(
                  value: null,
                  child: Text('All Municipalities'),
                ),
                ...widget.municipalities.map(
                  (e) => DropdownMenuItem<String?>(value: e, child: Text(e)),
                ),
              ],
              onChanged: (value) => setState(() => selected = value),
            ),
            const SizedBox(height: 18),
            FilledButton(
              onPressed: () => Navigator.pop(context, selected),
              child: const Text('Apply Filter'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(context, null),
              child: const Text('Clear Filter'),
            ),
          ],
        ),
      ),
    );
  }
}
