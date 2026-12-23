# THOMU Life OS — Android PWA & Capacitor Build Guide

## Option 1: Instant Android PWA (Active Today)
`apps/web/src/app/manifest.ts` and `icon.svg` configure `display: "standalone"` with dark theme `#0D0F12`.
1. Open your deployed HTTPS Vercel URL in **Android Chrome**.
2. Tap Chrome menu (`⋮`) -> **Add to Home screen** / **Install app**.
3. Launches fullscreen with bottom navigation, floating `+` button, swipe cards, and offline cached read fallback.

## Option 2: Native Android APK via Capacitor (After Vercel HTTPS Launch)
Prerequisites: Node.js + Android Studio / Android SDK on your PC.
```bash
cd apps/web
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "THOMU Life OS" "com.thomu.lifeos" --web-dir=out
```
Set `"server": { "url": "https://YOUR-VERCEL-URL.vercel.app", "cleartext": false }` in `capacitor.config.json`, then run:
```bash
npx cap add android
npx cap open android
```
Use Android Studio -> **Build -> Generate Signed Bundle / APK** for release distribution.
