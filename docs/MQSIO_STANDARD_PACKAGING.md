# MQSIO Standard distribution inputs for review

The ZIPs contain a web build and separate handoff material for Android and Windows. The review JSON documents missing decisions. It is deliberately unsuitable for submission to a store or use as a signing configuration. Keep the production HTTPS origin and root scope unchanged. Localhost is only for testing. Never ship the synthetic screenshots as proof of a real survey.

## Android

Evaluate a Trusted Web Activity with Bubblewrap on a machine with the Android SDK, build tools and an approved JDK. Confirm browser support, owner-controlled origin, Play application ID, unused integer version code, target API policy and Play App Signing enrollment. The internal npm name is not a store ID. Feed the approved origin's /manifest.webmanifest into Bubblewrap init. Review the generated launcher, full-color and adaptive icons, allowed host, fallback behavior, deep links and permissions. Do not declare background location, microphone or broad media access. Test system camera and location grants separately from browser grants.

For the selected package use the Play **app signing** SHA-256 fingerprint in the origin's /.well-known/assetlinks.json with namespace android_app and relation delegate_permission/common.handle_all_urls. An upload certificate is not a substitute. Require successful verification and test offline startup in the installed browser profile. Build the reviewed Gradle project with bundleRelease and validate the resulting AAB with bundletool. Test a generated APK set on an actual device before requesting upload approval. Protect upload keys outside the repository. No relationship file has been published.

## Windows

Reserve the app in Partner Center before creating an MSIX. Copy the exact package identity name, publisher, display name and version constraints from that reservation. Review the Microsoft Store packaging path in PWABuilder for Edge with the approved same-origin web manifest. Do not submit source or user records to an external generator. Review the package manifest, visual assets, supported architectures, protocol handlers, minimum OS and requested capabilities before packaging. Validate the unpacked identity and payload with the Windows SDK, verify the signature and run Windows App Certification Kit and clean install/upgrade/uninstall tests with disposable profiles. Compare records and downloads in both Edge and the installed window. A browser install is a separate path.

## Apple

Test Safari Add to Home Screen on iPhone and Add to Dock on supported macOS with the bundled touch icon. Compare records in Safari and in the installed container before relying on continuity. Check restart after process termination, denied and regranted camera and precise location, media playback, sharing and Files access. iOS native distribution requires a separately approved app project, substantive functionality review under guideline 4.2, bundle identity, team, usage descriptions, privacy declarations and provisioning. macOS requires an approved distribution route, entitlements and either Mac App Store review or Developer ID signing and notarization. No native project or identity has been assumed.

## Proposed listing copy

**MQSIO — GIS Field Tools**<br>
Capture stamped photos and silent video, organize field activities, and export daily records or illustrated Word and Excel reports. Use Arabic or English. Location is optional. Export backups regularly.

**MQSIO — أدوات العمل الميداني**<br>
وثّق العمل بصور ومقاطع فيديو مختومة دون صوت، ونظّم المهام وصدّر السجلات اليومية وتقارير Word وExcel المصوّرة. يدعم التطبيق العربية والإنجليزية. الموقع اختياري. صدّر نسخًا احتياطية بانتظام.

## Privacy disclosure for legal review

Project and asset names, photographs, silent video, timestamps, optional location and accuracy can identify people or sites. Browser storage is local to the profile and origin and can be lost on clearing, eviction or profile removal. The record delete action does not erase copies already exported. Media stamps are permanent. Turning off place names does not remove existing stamps or exports. Camera access enables capture. Location can be denied. Opting into online place names sends latitude, longitude and a language parameter to BigDataCloud. The service can see network metadata including the IP address. The app caches results locally. Location sharing can disclose a map link, project, asset and accuracy through a chosen share target or clipboard. File selection for logos and saving exports are user actions. Browser requests to the app host may also generate logs.

Before commercial release approve the controller identity, contact and policy URL, hosting and provider retention, legal basis, user rights, consent text, third-party terms, store data declarations, support, territories, price and licensing. Clear MQSIO artwork and embedded Gulf Skyline and NEOM rights explicitly. Optional logo controls alone do not establish distribution rights. Review production hosting and real device traffic with authorization. No accounts, rights or commercial terms are inferred.
