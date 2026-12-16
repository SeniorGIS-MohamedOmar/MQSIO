# MQSIO STANDARD — Release Readiness & Commercial Packaging
Date: 2026-12-16. Status: engineering preparation, not release approval.
Frozen implementation candidate: 035c028216cbfb32707fe0cba5f5eb15e6497e9b (draft #9). Main: 568805b2adccefe3404a7686b08b077609428bd2.
Keep release preparation separate from PLUS and PRO. Do not merge, deploy, sign with unknown credentials, buy services, submit to stores, or change the live origin without owner approval.

## Current verified repository evidence
- VitePWA declares MQSIO, standalone display, burgundy #681B35, root start URL, bundled 192/512 icons and 180 Apple touch icon. Workbox is configured. This is a configuration review, not install certification.
- package.json version 2.0.0, internal name geocamera. No Android/iOS/native desktop project or signing assets identified in the pinned tree.
- Existing report documents 71/71 units, 44/44 Chromium and successful build on implementation 68e9a23; Vercel success on 035c028. WebKit browser installation HTTP 403; no WebKit test bodies executed. Physical devices and real Office rendering remain untested.
- Existing IndexedDB geocamera v1 and browser-profile/origin data must be preserved. Current origin must not be silently replaced. Installed app isolation and update behavior require testing.
- Optional reverse geocoding uses BigDataCloud; user-initiated sharing can include coordinates. Verify actual network payloads, settings, privacy disclosures, third-party terms and brand permissions (bundled company/owner logos) before commercial distribution. Do not assume all processing is offline or all logo rights are granted.

## Candidate platform paths — not selected as final store identity
| Platform | Low-change path | Remaining artifact / gate |
|---|---|---|
| Android | Existing PWA install; assess Bubblewrap Trusted Web Activity for Google Play | Owner-approved package ID, verified HTTPS origin, real signing fingerprints / Digital Asset Links, signed AAB and device tests |
| Windows | Edge install; assess PWABuilder MSIX for Microsoft Store | Publisher identity, generated package, certification and installed-profile tests |
| iPhone | Safari Add to Home Screen for standalone launch | Device camera, GPS, storage, video, offline and sharing tests. App Store distribution requires separate iOS project, signing and substantive functionality review; do not assume a web wrapper will pass |
| macOS | Safari web app on supported macOS | Test installed app and storage continuity. Signed/notarized native installer or Mac App Store route needs separate toolchain and owner-approved distribution choice |

References reviewed 2026-12-16:
- https://developer.chrome.com/docs/android/trusted-web-activity/quick-start
- https://developer.chrome.com/docs/android/trusted-web-activity/android-for-web-devs
- https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps-chromium/how-to/microsoft-store
- https://developer.apple.com/app-store/review/guidelines/ (4.2 minimum functionality, privacy and intellectual property)
- https://support.apple.com/en-gb/104996

## Execution gates
- [ ] R1: check exact candidate diff, repeat npm ci, npm run typecheck, npm test, npm run build, npm run test:e2e. Record exact commit, node/browser versions, counts and logs. No unrelated code changes.
- [ ] R2: run node scripts/check-standard-release.mjs after build. Static checks only; inspect manifest and offline caches. No claimed pass before execution.
- [ ] R3: restore official pinned WebKit download on an allowed host, run npm run test:webkit; investigate Blob fixture failures in temporary versus persistent profiles without clearing user data. Test actual Safari.
- [ ] R4: physical Android, iPhone, Windows, macOS: fresh install, standalone icon launch, denied/regranted permissions, photo/video capture, accurate/stale/missing GPS, offline restart, recovery, record persistence, sharing, export and update. Record model/OS/browser, evidence and PASS/FAIL/BLOCKED. Verify existing data access from installed app; separate storage is a blocker, not a reason to silently migrate.
- [ ] R5: real Excel/Word opening and print of Arabic/English, eight logo combinations and mixed activity reports; CSV downstream compatibility including appended fields. Review source/branding and privacy behavior.
- [ ] R6: assess actual store toolchains, IDs, developer accounts, signing, screenshots, store description, privacy policy, data disclosures, permissions and commercial terms. No invented publisher identity or payment. Produce unsigned/test packages only if prerequisites available; verify exact bytes, SHA256 and installation. Do not commit private keys or real user media.
- [ ] R7: prepare final release evidence, rollback/update plan and open blockers. Seek owner approval before production deployment, store submission or paid account action.

## Artifact verification
Run on an isolated clean checkout:
```sh
npm ci
npm run typecheck
npm test
npm run build
node scripts/check-standard-release.mjs
npm run test:e2e -- --workers=3
npm run test:webkit
```
Use disposable synthetic records only. Preserve previous source and user profiles. A static check cannot prove store acceptance, browser permission behavior, actual PWA installability, offline operation or commercial readiness.
