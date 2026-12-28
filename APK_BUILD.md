# APK Build — Dark Night Revenge (Android 9+, minSdk 28)
Status: wrapper skeleton included, **NOT compiled** — this VM has no JDK/Android SDK. Code-only phase 2.

## What you need
- JDK 17 (Temurin)
- Android SDK command-line tools + platform android-34 + build-tools 34
- Gradle 8.x (or Android Studio, easiest)
- A signing keystore (create once, back it up — losing it = can't update the app)

## Steps (plain WebView wrapper, no Capacitor needed)
1. Copy game files into `android-wrapper/app/src/main/assets/www/`:
   `index.html, css/, js/, vendor/, assets/logo.webp`
2. Open `android-wrapper/` in Android Studio, let it sync Gradle.
3. Run on a real Android 9+ phone (USB debugging) — test touch, sound, FPS on Low.
4. Build signed release: Build → Generate Signed Bundle/APK → APK → release keystore.
5. Install `app-release.apk` on the phone; verify offline (airplane mode) full play.
6. Optional Play Store: build AAB instead, store listing, privacy policy (no data collected in v1).

## Wrapper design
- `MainActivity.java`: fullscreen immersive WebView, JavaScript + DOM storage on (localStorage save works), hardware acceleration, loads `file:///android_asset/www/index.html`, keeps screen on, back button = pause/menu handling via JS bridge stub.
- `AndroidManifest.xml`: minSdk 28 (Android 9), targetSdk 34, landscape, no internet permission needed for offline v1 (add only when backend launches), `android:hardwareAccelerated="true"`.
- App icon: use `assets/logo.webp` → generate mipmap sizes in Android Studio (Image Asset wizard).

## Performance checklist on device
- Low quality default on ≤3GB RAM; pixel ratio capped; rain off on Low
- 30 FPS target on TECNO Spark-class; 60 FPS mid-range
- Battery/heat 30-min session; audio latency check

## Later: Capacitor alternative
If native plugins needed (ads, IAP, push): `npm i @capacitor/core @capacitor/android`, `npx cap add android`, set `minSdkVersion 28` in `android/variables.gradle`. Same web code, no rewrite.
