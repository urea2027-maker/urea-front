---
name: urea-mobile-capacitor
description: Package a Urea React web app as an Android and iOS app with Capacitor (store-ready), and keep the code mobile-safe. Use when preparing a build for the Play Store or App Store, or when adding a feature that touches device capabilities.
---

# Web app → Android / iOS (Capacitor)

The app is a PWA first. `capacitor.config.ts` wraps the `dist/` bundle in a native shell.

## One-time setup

```bash
npm i @capacitor/android @capacitor/ios
npx cap add android
npx cap add ios        # requires macOS + Xcode
```

Change `appId` (`com.urea.app`) and `appName` in `capacitor.config.ts` **before** the first
`cap add`; the id is permanent once published.

## Each release

```bash
npm run cap:sync       # builds the web app and copies it into the native projects
npx cap open android   # Android Studio → Build > Generate Signed Bundle (AAB)
npx cap open ios       # Xcode → Product > Archive
```

Store assets: icons come from `public/icons/` (regenerate with `npm run icons`); splash screens,
screenshots, privacy policy and signing keys are prepared per store and never committed.

## Mobile-safe code rules

- Wrap storage access (`src/shared/lib/storage.ts`); use Capacitor plugins (Preferences, Secure Storage) for tokens before production.
- Respect safe areas (`env(safe-area-inset-*)`), use `100dvh`, 16px input font, ≥44px targets.
- No `window.open`/downloads/`alert()` without a native fallback; use Capacitor plugins for camera, files, share, etc.
- Backend CORS must allow `capacitor://localhost` (iOS) and `https://localhost` (Android).
- Use `BrowserRouter` only if the bundle is served with SPA fallback; the native shell does this by default.
- Keep the service worker for the web build only if it conflicts with native updates.
