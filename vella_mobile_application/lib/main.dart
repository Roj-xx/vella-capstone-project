import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'core/theme/theme.dart';
import 'navigation/push_action.dart';
import 'screens/splash_screen.dart';
import 'firebase_options.dart';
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

    if (settings.authorizationStatus == AuthorizationStatus.denied) {
      return;
    }

    final token = await messaging.getToken();
    if (token != null) {
      await _uploadNotificationToken(token);
    }

    messaging.onTokenRefresh.listen(_uploadNotificationToken);

    FirebaseMessaging.onMessage.listen((message) {
      NotificationCenter.instance.refresh();
      _showForegroundBanner(message);
    });

    FirebaseMessaging.onMessageOpenedApp.listen(_openFromPush);

    final initial = await messaging.getInitialMessage();
    if (initial != null) {
      _openFromPush(initial);
    }
  } catch (_) {
    // Walang FCM config (hal. Flutter web) o offline — hindi problema.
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

  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(
        behavior: SnackBarBehavior.floating,
        content: Text(
          notification.title ?? notification.body ?? 'New notification',
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(fontFamily: 'GoogleSans'),
        ),
        action: SnackBarAction(
          label: 'View',
          onPressed: () => _openNotificationScreen(context),
        ),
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
  if (value == null) return;
  try {
    await launchUrl(Uri.parse(value), mode: LaunchMode.externalApplication);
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