# RetailFlow POS Universal App

RetailFlow is now structured as a universal Expo app with:

- web dashboard in `App.web.js`
- Android and iPhone app in `App.native.js`
- shared POS logic in `src/store/usePosStore.js`
- live barcode scanning with `expo-camera`
- receipt printing with `expo-print` on mobile and A5/A4 sheet print layouts on web
- GSAP-powered desktop motion and parallax styling
- animated bottom navigation for mobile
- EAS build configuration for installable Android and iOS app builds

## Run

If PowerShell blocks `npm`, use `npm.cmd` or `npx.cmd`.

### Web

`npx expo start --web`

### Android / iPhone

`npx expo start`

Then open the project in Expo Go or run a native build flow.

## Build Installable App Versions

This project is configured for Expo Application Services (EAS), so you can create:

- Android preview APK builds
- Android production AAB builds
- iPhone internal preview builds
- iPhone production App Store builds

### One-time setup

1. Install dependencies:

`npm.cmd install`

2. Sign in to Expo:

`npx.cmd eas login`

3. Configure the project the first time if prompted:

`npx.cmd eas build:configure`

### Build commands

Preview Android APK:

`npm.cmd run build:android:preview`

Preview iPhone build:

`npm.cmd run build:ios:preview`

Production Android build:

`npm.cmd run build:android:production`

Production iPhone build:

`npm.cmd run build:ios:production`

Production build for both platforms:

`npm.cmd run build:all:production`

### App identifiers

- Android package: `com.retailflow.pos`
- iOS bundle identifier: `com.retailflow.pos`
- App version: `1.0.0`
- Android version code: `1`
- iOS build number: `1`

### Important release notes

- Android production builds usually generate an `.aab` package for Play Store release.
- Android preview builds generate an `.apk` for direct install and testing.
- iOS production builds require an Apple Developer account.
- Android Play Store release requires a Google Play Console account.
- EAS can guide you through signing credentials if they are not configured yet.

## Notes

- Web camera scanning needs browser camera permission and generally works best on HTTPS or localhost.
- Web receipt printing now uses a dedicated receipt HTML document with A5/A4 paper sizing to avoid the old multi-page whitespace issue.
- Shared data persists in `localStorage` on web and `AsyncStorage` on native.
- Legacy prototype files like `index.html`, `app.js`, and `styles.css` may still be present in the folder, but the Expo app uses `App.web.js` and `App.native.js`.
