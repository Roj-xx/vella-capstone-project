import 'package:flutter/material.dart';

import '../../../core/theme/theme.dart';
import '../../../core/utils/responsive.dart';

class AnimatedInputField extends StatefulWidget {
  const AnimatedInputField({
    super.key,
    required this.label,
    required this.icon,
    required this.controller,
    this.keyboardType = TextInputType.text,
    this.validator,
    this.obscure = false,
    this.textInputAction,
  });

  final String label;
  final IconData icon;
  final TextEditingController controller;
  final TextInputType keyboardType;
  final String? Function(String?)? validator;
  final bool obscure;
  final TextInputAction? textInputAction;

  @override
  State<AnimatedInputField> createState() => _AnimatedInputFieldState();
}

class _AnimatedInputFieldState extends State<AnimatedInputField> {
  late final FocusNode _focusNode;
  late bool _obscureText;

  bool get _hasText => widget.controller.text.trim().isNotEmpty;

  @override
  void initState() {
    super.initState();
    _focusNode = FocusNode()..addListener(_refresh);
    _obscureText = widget.obscure;
    widget.controller.addListener(_refresh);
  }

  void _refresh() {
    if (mounted) {
      setState(() {});
    }
  }

  @override
  void dispose() {
    _focusNode.removeListener(_refresh);
    _focusNode.dispose();
    widget.controller.removeListener(_refresh);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bool active = _focusNode.hasFocus || _hasText;

    return TextFormField(
      controller: widget.controller,
      focusNode: _focusNode,
      keyboardType: widget.keyboardType,
      validator: widget.validator,
      obscureText: _obscureText,
      textInputAction: widget.textInputAction,
      style: AppTextStyles.bodyMedium.copyWith(fontSize: context.rf(14)),
      decoration: InputDecoration(
        labelText: widget.label,
        floatingLabelBehavior: FloatingLabelBehavior.auto,
        labelStyle: TextStyle(
          color: active ? AppColors.accent_color : AppColors.textSubtle,
          fontSize: context.rf(14),
          fontWeight: FontWeight.w500,
        ),
        floatingLabelStyle: TextStyle(
          color: AppColors.accent_color,
          fontSize: context.rf(12),
          fontWeight: FontWeight.w500,
        ),
        prefixIcon: Icon(
          widget.icon,
          color: active ? AppColors.accent_color : AppColors.textSubtle,
          size: context.rs(20),
        ),
        suffixIcon: widget.obscure
            ? IconButton(
                onPressed: () {
                  setState(() {
                    _obscureText = !_obscureText;
                  });
                },
                icon: Icon(
                  _obscureText
                      ? Icons.visibility_off_outlined
                      : Icons.visibility_outlined,
                  color: AppColors.textSubtle,
                ),
              )
            : null,
        filled: true,
        fillColor: AppColors.softInputFill,
        contentPadding: EdgeInsets.symmetric(
          horizontal: context.rs(14),
          vertical: context.rs(16),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(
            color: AppColors.divider,
            width: 1,
          ),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(
            color: AppColors.accent_color,
            width: 1.3,
          ),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(
            color: AppColors.error,
            width: 1.1,
          ),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(
            color: AppColors.error,
            width: 1.3,
          ),
        ),
        errorMaxLines: 3,
        errorStyle: TextStyle(
          color: AppColors.error,
          fontSize: context.rf(11),
          fontWeight: FontWeight.w500,
          height: 1.25,
        ),
      ),
    );
  }
}
