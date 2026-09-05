import 'package:flutter/material.dart';

import '../../../core/theme/theme.dart';

class VellaAppBar extends StatelessWidget implements PreferredSizeWidget {
  const VellaAppBar({
    super.key,
    required this.title,
    this.automaticallyImplyLeading = false,
  });

  final String title;
  final bool automaticallyImplyLeading;

  @override
  Size get preferredSize => const Size.fromHeight(kToolbarHeight);

  @override
  Widget build(BuildContext context) {
    return AppBar(
      automaticallyImplyLeading: automaticallyImplyLeading,
      backgroundColor: AppColors.accent_color,
      foregroundColor: Colors.white,
      elevation: 0,
      centerTitle: true,
      title: Text(title, style: AppTextStyles.appBarTitle),
    );
  }
}
