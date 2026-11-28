import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'core/theme/theme.dart';
import 'core/utils/app_snackbar.dart';
import 'navigation/push_action.dart';
import 'screens/splash_screen.dart';
import 'firebase_options.dart';
import 'services/live_refresh.dart';
import 'services/notification_center.dart';
import 'services/notification_service.dart';
import 'widgets/notification/notification_screen.dart';

final GlobalKey<NavigatorState> navigatorKey = GlobalKey<NavigatorState>();

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await Firebase.initializeApp(
    options: DefaultFirebaseOptions.currentPlatform,
  );

  NotificationCenter.instance.start();
  LiveRefresh.startTimer();
  _initFirebaseMessaging();

  runApp(const VellaMobileApp());
}

/// FCM wiring (add-on, best-effort — hindi kailanman sisirain ang startup).
Future<void> _initFirebaseMessaging() async {
  try {
    final messaging = FirebaseMessaging.instance;

    final settings = await messaging.requestPermission(
      alert: true,
      badge: true,
      sound: true,
    );

    final permitted =
        settings.authorizationStatus != AuthorizationStatus.denied;

    // Silent data messages (events_changed) work without notification
    // permission, so topic + data handling stay above the permission check.
    try {
      await messaging.subscribeToTopic('events');
    } catch (_) {
      // Best-effort; sasalo pa rin ang 60s timer.
    }

    FirebaseMessaging.onMessage.listen((message) {
      _handleEventsChanged(message);
      if (!permitted) return;
      // events_changed already refreshed the inbox in _handleEventsChanged.
      if (message.data['type'] != 'events_changed') {
        NotificationCenter.instance.refresh();
      }
      _showForegroundBanner(message);
    });

    FirebaseMessaging.onMessageOpenedApp.listen((message) {
      _handleEventsChanged(message);
      if (permitted) _openFromPush(message);
    });

    if (!permitted) return;

    final token = await messaging.getToken();
    if (token != null) {
      await _uploadNotificationToken(token);
    }

    messaging.onTokenRefresh.listen(_uploadNotificationToken);

    final initial = await messaging.getInitialMessage();
    if (initial != null) {
      _openFromPush(initial);
    }
  } catch (_) {
    // Walang FCM config (hal. Flutter web) o offline — hindi problema.
  }
}

void _handleEventsChanged(RemoteMessage message) {
  if (message.data['type'] == 'events_changed') {
    LiveRefresh.bump();
    NotificationCenter.instance.refresh();
  }
}

Future<void> _uploadNotificationToken(String token) async {
  try {
    if (FirebaseAuth.instance.currentUser == null) return;
    await NotificationService.registerToken(token);
  } catch (_) {
    // Best-effort lang; tratatransact ulit sa susunod na token refresh.
  }
}

void _showForegroundBanner(RemoteMessage message) {
  final context = navigatorKey.currentContext;
  final notification = message.notification;
  if (context == null || notification == null) return;

  showAppSnackBar(
    context,
    message: notification.title ?? notification.body ?? 'New notification',
    action: SnackBarAction(
      label: 'View',
      onPressed: () => _openNotificationScreen(context),
    ),
  );
}

void _openFromPush(RemoteMessage message) {
  final context = navigatorKey.currentContext;
  if (context == null) return;

  final data = message.data;
  final destination = resolvePushDestination(
    type: data['type'],
    url: data['url'],
  );

  // I-refresh ang list para hindi mawala ang bagong notification sa inbox.
  NotificationCenter.instance.refresh();

  switch (destination) {
    case PushDestination.website:
      _openUrlInBrowser(data['url']);
    case PushDestination.notifications:
      _openNotificationScreen(context);
  }
}

Future<void> _openUrlInBrowser(dynamic url) async {
  final value = url is String && url.trim().isNotEmpty ? url.trim() : null;
  final uri = value == null ? null : Uri.tryParse(value);
  // Security: https links only (no tel:, intent:, file:, etc. from a push).
  if (uri == null || uri.scheme != 'https') return;
  try {
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  } catch (_) {
    // Best-effort lang; kung mabigo, bukas pa rin ang notification list.
  }
}

void _openNotificationScreen(BuildContext context) {
  Navigator.of(context).push(
    MaterialPageRoute(builder: (_) => const NotificationScreen()),
  );
}

class VellaMobileApp extends StatelessWidget {
  const VellaMobileApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      navigatorKey: navigatorKey,
      debugShowCheckedModeBanner: false,
      title: 'Vella',
      theme: AppTheme.light,
      home: const SplashScreen(),
    );
  }
}