enum PushDestination { website, notifications }

/// Given the `data` payload of a tapped FCM push, decides where the user
/// should go. `announcement` pushes carry an optional `url`; when present the
/// user is taken straight to that website link instead of the notification
/// list. Anything else keeps the existing behavior (open the notification
/// screen).
PushDestination resolvePushDestination({
  String? type,
  String? url,
}) {
  final hasUrl = url != null && url.trim().isNotEmpty;
  if (type == 'announcement' && hasUrl) {
    return PushDestination.website;
  }
  return PushDestination.notifications;
}