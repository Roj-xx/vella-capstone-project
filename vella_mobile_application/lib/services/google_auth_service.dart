import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';
import 'package:google_sign_in/google_sign_in.dart';

/// Result ng isang matagumpay na Google sign-in (bago pa i-commit sa
/// Firebase) — hawak ang Google credential + email + raw ID token na
/// kailangan para sa server-side link/adoption.
class GoogleAuthResult {
  const GoogleAuthResult({
    required this.email,
    required this.displayName,
    required this.credential,
    required this.rawIdToken,
  });

  final String email;
  final String displayName;
  final AuthCredential credential;

  /// Raw Google OAuth ID token — ginagamit ng backend (tokeninfo) para
  /// patunayan ang pagmamay-ari ng Google account bago mag-mint ng token.
  final String rawIdToken;
}

/// Hinahawakan ang buong Google auth flow:
///   - Google sheet sign-in (walang direktang Firebase commit)
///   - pag-commit ng Google credential sa Firebase (sign-in-with-credential)
///   - "adoption": pagkatapos ng custom-token sign-in, ini-link ang Google
///     provider sa target uid (ML-... o umiiral nang email+password account)
class GoogleAuthService {
  GoogleAuthService._();

  /// Sa google_sign_in 7.x, singleton na dapat ma-`initialize` nang isang
  /// beses bago gamitin — tinitiyak dito na laging na-initialize bago mag-
  /// authenticate/signOut (Android: binabasa ang client config sa
  /// google-services.json).
  static final GoogleSignIn _googleSignIn = GoogleSignIn.instance;
  static bool _initialized = false;

  /// Pansamantalang Google credential sa loob ng isang session — ginagamit
  /// para sa `linkWithCredential` pagkatapos ng custom-token sign-in.
  static AuthCredential? pendingCredential;

  static Future<void> _ensureInitialized() async {
    if (_initialized) return;
    await _googleSignIn.initialize();
    _initialized = true;
  }

  /// Nag-sign in sa Google sheet at ibinabalik ang [GoogleAuthResult].
  /// Ibinabalik ang `null` kapag kinansela ng user. Nag-throw kapag may error.
  static Future<GoogleAuthResult?> signIn() async {
    await _ensureInitialized();

    final GoogleSignInAccount account = await _googleSignIn.authenticate();

    // Sa 7.x, sync accessor na ito — hawak ang ID token na makukuha mula sa
    // pagka-authenticate pa lang (bago pa ito mag-expire).
    final String? idToken = account.authentication.idToken;
    if (idToken == null || idToken.isEmpty) {
      throw Exception('Unable to obtain your Google identity. '
          'Please try again.');
    }

    final AuthCredential credential = GoogleAuthProvider.credential(
      idToken: idToken,
    );

    pendingCredential = credential;

    return GoogleAuthResult(
      email: account.email.trim().toLowerCase(),
      displayName: account.displayName ?? '',
      credential: credential,
      rawIdToken: idToken,
    );
  }

  /// I-log out sa Google (at i-clear ang pending credential) — ginagamit
  /// kapag hindi itutuloy ang Google flow.
  static Future<void> signOutGoogle() async {
    pendingCredential = null;
    await _ensureInitialized();
    await _googleSignIn.signOut();
  }

  static void clearPending() {
    pendingCredential = null;
  }

  /// I-reset ang internal state para sa unit tests (bawat test ay naglalagay
  /// ng sariling fake platform). Hindi ginagamit sa production.
  @visibleForTesting
  static void resetForTesting() {
    _initialized = false;
    pendingCredential = null;
  }

  /// Pagkatapos makuha ang custom token para sa target uid:
  /// 1. Sign in bilang target uid (custom token) — pinapalitan ang pansamantalang
  ///    Google session nang walang email-conflict.
  /// 2. Ini-link dito ang Google provider para ang mga susunod na Google login
  ///    ay makarating sa parehong account.
  static Future<void> adoptAndLink({
    required String customToken,
    required AuthCredential googleCredential,
  }) async {
    await FirebaseAuth.instance.signOut();
    await FirebaseAuth.instance.signInWithCustomToken(customToken);

    final User user = FirebaseAuth.instance.currentUser!;
    await user.linkWithCredential(googleCredential);

    pendingCredential = null;
  }
}