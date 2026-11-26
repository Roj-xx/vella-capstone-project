import 'package:flutter/material.dart';

import 'gallooner_tokens.dart';

const galloonerActionMaroon = Color(0xFFA8112B);

enum GalloonerActionStyle { primary, outline, ghost }

class GalloonerActionButton extends StatefulWidget {
  const GalloonerActionButton({
    super.key,
    required this.label,
    required this.icon,
    required this.onPressed,
    this.style = GalloonerActionStyle.primary,
  });

  final String label;
  final IconData icon;
  final VoidCallback? onPressed;
  final GalloonerActionStyle style;

  @override
  State<GalloonerActionButton> createState() => _GalloonerActionButtonState();
}

class _GalloonerActionButtonState extends State<GalloonerActionButton> {
  bool _pressed = false;

  void _setPressed(bool pressed) {
    if (_pressed != pressed) setState(() => _pressed = pressed);
  }

  @override
  Widget build(BuildContext context) {
    final palette = GalloonerTokens.of(context);
    final primary = widget.style == GalloonerActionStyle.primary;
    final outlined = widget.style == GalloonerActionStyle.outline;
    final enabled = widget.onPressed != null;
    final foreground = enabled
        ? primary
              ? Colors.white
              : galloonerActionMaroon
        : const Color(0xFF6F6360);
    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(14),
      side: outlined
          ? const BorderSide(color: galloonerActionMaroon)
          : BorderSide.none,
    );
    return Listener(
      onPointerDown: enabled ? (_) => _setPressed(true) : null,
      onPointerUp: (_) => _setPressed(false),
      onPointerCancel: (_) => _setPressed(false),
      child: AnimatedScale(
        scale: enabled && _pressed ? .98 : 1,
        duration: MediaQuery.disableAnimationsOf(context)
            ? Duration.zero
            : const Duration(milliseconds: 100),
        child: DecoratedBox(
          decoration: ShapeDecoration(
            shape: shape,
            shadows: primary && enabled
                ? const [
                    BoxShadow(
                      color: Color(0x42A8112B),
                      offset: Offset(0, 6),
                      blurRadius: 16,
                    ),
                  ]
                : null,
          ),
          child: TextButton.icon(
            onPressed: widget.onPressed,
            icon: Icon(widget.icon, size: 20),
            label: Text(widget.label, textAlign: TextAlign.center),
            style: TextButton.styleFrom(
              minimumSize: const Size(double.infinity, 48),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              foregroundColor: foreground,
              disabledForegroundColor: foreground,
              backgroundColor: switch (widget.style) {
                GalloonerActionStyle.primary => galloonerActionMaroon,
                GalloonerActionStyle.outline => Colors.white,
                GalloonerActionStyle.ghost => Colors.transparent,
              },
              disabledBackgroundColor: const Color(0xFFF4EFEC),
              shape: shape,
              textStyle: palette.action.copyWith(
                fontSize: 14,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
