# Architecture and build

MQSIO STANDARD is a local-first web app built with React, TypeScript and Vite. It has no backend and no account.

| Part | Files | Responsibility |
|---|---|---|
| Startup and recovery | `index.html`, `src/main.tsx`, `src/startup.tsx` | Splash, 12-second watchdog and recovery screen that never clears data |
| Interface | `src/App.tsx`, `src/style.css`, `src/messages.ts` | Capture flow, records, both languages |
| Domain | `src/domain.ts`, `src/standard.ts`, `src/identifiers.ts` | Record type, UTM conversion, CSV, tasks, Asset ID sequence |
| Storage | `src/storage.ts` | IndexedDB `geocamera`, version 1, store `records`, key `id` |
| Location | `src/useGeolocation.ts`, `src/places.ts`, `src/usePlaceNames.ts` | Fresh fixes only, optional place names |
| Media | `src/media/` | Permanent stamp, canvas video recording and validation |
| Reports | `src/inspection/` | Image preparation, then Excel or Word in a cancellable worker |
| Desktop | `packaging/desktop/` | Electron container for the same `dist`, with a sandbox and no Node access |
| Android | `packaging/android/` | Trusted Web Activity that opens the approved web address in Chrome |

**Frozen identifiers.** Never rename the `geocamera` database, the `records` store, or the local storage keys `geocamera-settings`, `geocamera-inspection-settings`, `geocamera-place-names-v1`, `mqsio-language` and `mqsio-field-task`. Keep the origin `https://geocamera-chi.vercel.app`, because a new address starts with empty storage. New record fields must be optional. PLUS and PRO inherit these rules.

**Security headers.** `vercel.json` holds the content security policy. `vite preview`, the browser tests and the desktop app read the same file. If the inline startup script in `index.html` changes, its hash in `vercel.json` must change too. `scripts/check-standard-release.mjs` fails when they differ.

## Build and verify
Node 24.22.3 is used in CI.

```sh
npm ci
npm run build
node scripts/check-standard-release.mjs
node scripts/check-dependencies.mjs
npm test
npx playwright install chromium webkit
npm run test:e2e
npm run test:webkit
node scripts/release/upgrade.cjs <previous-dist> dist
node scripts/release/notices.mjs      # after any dependency change
```

Desktop, run on the target system after the web build: `cd packaging/desktop && npm ci && npm run dist`. Android, with JDK 17 and SDK 36: `cd packaging/android && ./gradlew assembleDebug bundleRelease`. The workflows `.github/workflows/standard-rc.yml` and `standard-android.yml` and `standard-safari.yml` run all of this, plus real Safari, an iPhone simulator and an Android emulator. They never sign, deploy or publish.

## Signing, by the owner only
- **Android.** Choose the permanent application ID and pass it with `-PmqsioApplicationId`. Sign the bundle with the owner's upload key. Take the Play app-signing SHA-256 and publish it at `/.well-known/assetlinks.json` on the web address. Until then Android shows a browser bar in the app.
- **Windows.** Set the final `appId` and sign with a trusted code-signing certificate, or reserve the name in Partner Center for a Store package. Unsigned installers show a SmartScreen warning.
- **macOS.** Set the final `appId`, sign with Developer ID, enable the hardened runtime with camera and location entitlements, then notarize.
- **iPhone.** The supported route is Safari, Share, Add to Home Screen. An App Store build needs an approved native project, an Apple team and Xcode 26 or later.
