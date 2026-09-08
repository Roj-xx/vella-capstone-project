import 'package:flutter_test/flutter_test.dart';
import 'package:google_sign_in_platform_interface/google_sign_in_platform_interface.dart';
import 'package:vella_mobileapp/services/google_auth_service.dart';

/// Fake platform para sa mga widget/unit test — hindi umaasa sa tunay na
/// Google native layer. Ginagaya ang MAGANDANG kinalabasan at ang mga
/// posibleng pagkabigo ng [authenticate].
class _FakeGoogleSignInPlatform extends GoogleSignInPlatform {
  _FakeGoogleSignInPlatform({this.results, this.failure});

  final AuthenticationResults? results;
  final GoogleSignInException? failure;

  int initCount = 0;
  bool signedOut = false;

  @override
  Future<void> init(InitParameters params) async {
    initCount++;
  }

  @override
  Future<AuthenticationResults?>? attemptLightweightAuthentication(
    AttemptLightweightAuthenticationParameters params,
  ) {
    return Future<AuthenticationResults?>.value(null);
  }

  @override
  bool supportsAuthenticate() => true;

  @override
  bool authorizationRequiresUserInteraction() => true;

  @override
  Future<AuthenticationResults> authenticate(
    AuthenticateParameters params,
  ) async {
    if (failure != null) throw failure!;
    return results!;
  }

  @override
  Future<ClientAuthorizationTokenData?> clientAuthorizationTokensForScopes(
    ClientAuthorizationTokensForScopesParameters params,
  ) async {
    return null;
  }

  @override
  Future<ServerAuthorizationTokenData?> serverAuthorizationTokensForScopes(
    ServerAuthorizationTokensForScopesParameters params,
  ) async {
    return null;
  }

  @override
  Future<void> signOut(SignOutParams params) async {
    signedOut = true;
  }

  @override
  Future<void> disconnect(DisconnectParams params) async {}
}

AuthenticationResults _successfulResults({
  String? idToken,
  String email = 'Jane.Doe@Example.com',
  String displayName = 'Jane Doe',
}) {
  return AuthenticationResults(
    user: GoogleSignInUserData(
      email: email,
      id: 'google-id-123',
      displayName: displayName,
    ),
    authenticationTokens: AuthenticationTokenData(idToken: idToken),
  );
}

void main() {
  setUp(() {
    GoogleAuthService.resetForTesting();
  });

  test('signIn returns a GoogleAuthResult with email, name, id token', () async {
    GoogleSignInPlatform.instance = _FakeGoogleSignInPlatform(
      results: _successfulResults(idToken: 'id-token-abc'),
    );

    final result = await GoogleAuthService.signIn();

    expect(result, isNotNull);
    expect(result!.email, 'jane.doe@example.com'); // naka-lowercase
    expect(result.displayName, 'Jane Doe');
    expect(result.rawIdToken, 'id-token-abc');
    expect(result.credential, isNotNull);
    // Magagamit sa server-side link/adoption.
    expect(GoogleAuthService.pendingCredential, isNotNull);
  });

  test('signIn throws a clear error when no id token is returned', () async {
    // Ginagaya ang kinalabasan kapag walang serverClientId/ID token —
    // ibig sabihin hindi makakapag-authenticate pa mismo ang native layer.
    GoogleSignInPlatform.instance = _FakeGoogleSignInPlatform(
      results: _successfulResults(idToken: null),
    );

    expect(
      GoogleAuthService.signIn,
      throwsA(
        isA<Exception>().having(
          (e) => e.toString(),
          'message',
          contains('Unable to obtain your Google identity'),
        ),
      ),
    );
    // Hindi dapat mag-leak ang pending credential kapag bigo.
    expect(GoogleAuthService.pendingCredential, isNull);
  });

  test('signIn surfaces platform failures (e.g. config errors)', () async {
    // Ang aktwal na nangyayari sa device kapag kulang ang config: ang
    // native plugin ay nagt-throw ng GoogleSignInException (hal.
    // MISSING_SERVER_CLIENT_ID) bago pa man makakuha ng account.
    GoogleSignInPlatform.instance = _FakeGoogleSignInPlatform(
      failure: GoogleSignInException(
        code: GoogleSignInExceptionCode.unknownError,
        description: 'CredentialManager requires a serverClientId.',
      ),
    );

    expect(
      GoogleAuthService.signIn,
      throwsA(isA<GoogleSignInException>()),
    );
    expect(GoogleAuthService.pendingCredential, isNull);
  });

  test('signOutGoogle signs out and clears the pending credential', () async {
    final fake = _FakeGoogleSignInPlatform(
      results: _successfulResults(idToken: 'abc-123'),
    );
    GoogleSignInPlatform.instance = fake;

    await GoogleAuthService.signIn();
    expect(GoogleAuthService.pendingCredential, isNotNull);

    await GoogleAuthService.signOutGoogle();

    expect(fake.signedOut, isTrue);
    expect(GoogleAuthService.pendingCredential, isNull);
  });

  test('initialize is called exactly once before authenticating', () async {
    final fake = _FakeGoogleSignInPlatform(
      results: _successfulResults(idToken: 'tok-1'),
    );
    GoogleSignInPlatform.instance = fake;

    await GoogleAuthService.signIn();
    await GoogleAuthService.signIn();

    expect(fake.initCount, 1);
  });
}