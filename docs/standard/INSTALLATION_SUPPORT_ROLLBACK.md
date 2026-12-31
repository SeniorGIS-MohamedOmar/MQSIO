# Installation, support and rollback

## Install
| Device | Steps |
|---|---|
| Android | Open the web address in Chrome, then menu, Install app. The review APK is for testing only |
| iPhone | Open the web address in Safari, then Share, Add to Home Screen. Open it once online from the icon |
| Windows | Edge or Chrome: Install app from the address bar. Or run the desktop installer. It is unsigned, so Windows shows a warning |
| macOS | Safari: File, Add to Dock. Or open the DMG and drag MQSIO to Applications. It is not notarized, so macOS blocks it until allowed in Privacy & Security |

Use the installers only for review until they are signed. The web app, an iPhone Home Screen app and the desktop app may each have separate records. Choose one per device and export before changing.

**Desktop location.** The desktop app depends on the location service that Electron can reach. It is not verified on physical computers. When coordinates matter on a laptop, use the Edge, Chrome or Safari installation.

## Update
The web app updates itself after an online start. The desktop app has no automatic update: run the newer installer over the old one. Records are kept in both cases.

## Uninstall
Export first. Removing the web app with its site data deletes records. The Windows uninstaller leaves records in `%APPDATA%\MQSIO` or `%APPDATA%\mqsio-standard-desktop`, and macOS leaves them in `~/Library/Application Support/`. Delete that folder to erase them.

## Support
1. Record the MQSIO version, device, system and browser, and the exact message.
2. Never ask the user to clear site data or reinstall before exporting.
3. For location problems, open the site with `?gps_debug=1` and run `MQSIO_GPS_DEBUG.text()` in the browser console. The log stays in memory and holds no coordinates.
4. Severity 1 is lost, altered or wrongly stamped evidence: stop the rollout and roll back. Severity 2 is a blocked capture or export. Severity 3 is anything else.
5. Monthly: run `node scripts/check-dependencies.mjs`, the full tests, and check store policy changes.

## Versions
Use major.minor.patch. The Android version code must rise with every upload. Record the commit and checksums for every release.

## Rollback
1. Keep the complete previous `dist` before every release.
2. To roll back, serve that complete folder on the same address, including `sw.js` and its hashed assets. Never lower the database version or clear storage.
3. Close old tabs, reopen online, then check offline.
4. Source rollback: `git revert` the candidate commits, or check out `fc76fd4`, the verified baseline. The full repository bundle in the handover restores every branch: `git clone mqsio-all-refs-20261231.bundle`.

`scripts/release/upgrade.cjs` rehearses update and rollback on one browser profile and compares every record and media hash.
