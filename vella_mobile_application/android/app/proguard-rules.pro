# ProGuard / R8 rules para sa VELLA release build.
#
# Flutter mismo ang nag-a-add ng default optimize rules at
# `flutter_proguard_rules.pro` (tingnan ang Flutter Gradle plugin). Ang file
# na ito ay dagdag pa para sa mga third-party SDK na ginagamit ng app.
#
# Tandaan: sinusunod ng R8 ang default rules na kasama sa mga AAR ng
# Firebase at Google Play services. Ang mga keep rules sa ibaba ay
# defense-in-depth para sa reflection-heavy code paths (Credential Manager,
# Google Sign-In, Firebase Auth callbacks) na minsan na-strip out ng R8
# dahil sasob lang na reference ang mga ito.

# ── Google Play services / Firebase core ──────────────────────────────
# Ang mga Firebase AAR ay may sariling consumer rules, pero pinipigilan
# natin dito ang R8 na mag-rename/strip ng mga core na ginagamit ng
# auth at messaging callbacks.
-keep class com.google.firebase.** { *; }
-keep class com.google.firebase.auth.** { *; }
-keep class com.google.firebase.messaging.** { *; }
-dontwarn com.google.firebase.**

-keep class com.google.android.gms.** { *; }
-dontwarn com.google.android.gms.**

# ── Credential Manager / Google Sign-In ────────────────────────────────
# Reflection-heavy: gumagamit ng dynamic na class resolution para sa
# credential providers.
-keep class com.google.android.libraries.identity.googleid.** { *; }
-keep class androidx.credentials.** { *; }
-keep class androidx.credentials.plugi.** { *; }
-keep class com.google.android.gms.auth.api.identity.** { *; }

# ── Flutter embedding ──────────────────────────────────────────────────
# Nakapagdag na ng Flutter ang sarili nitong rules, pero pinapalakas natin
# para sa mga plugin entry points.
-keep class io.flutter.app.** { *; }
-keep class io.flutter.plugin.** { *; }
-keep class io.flutter.util.** { *; }
-keep class io.flutter.view.** { *; }
-keep class io.flutter.** { *; }
-keep class io.flutter.plugins.** { *; }

# ── Mga plugin na ginagamit ng VELLA ───────────────────────────────────
# url_launcher at image_picker gumagamit ng platform channels na
# nire-resolve reflectively.
-keep class dev.flutter.plugins.urllauncher.** { *; }
-keep class dev.flutter.plugins.imagepicker.** { *; }

# ── Play Core (deferred components) ────────────────────────────────────
# Ang Flutter embedding ay may reference sa Play Core split-install API sa
# `FlutterPlayStoreSplitApplication` at `PlayStoreDeferredComponentManager`.
# Ang mga ito ay ginagamit lamang sa **Android App Bundle** na may deferred
# components — hindi kailangan sa standalone APK distribution, kaya wala
# silang nasa classpath at nai-strip sila ng R8.
#
# `FlutterPlayStoreSplitApplication` ay hindi ginagamit ng VELLA (gumagamit
# tayo ng plain `Application`), kaya safe ang i-dontwarn ang buong package.
# Binigay ng AGP ang mga specific rules sa
# `build/app/outputs/mapping/release/missing_rules.txt`.
-dontwarn com.google.android.play.core.**

# ── Misc ──────────────────────────────────────────────────────────────
# Huwag mag-warning sa mga reference sa Android OS classes na wala sa
# compile classpath.
-dontwarn java.lang.invoke.**
-dontwarn javax.annotation.**