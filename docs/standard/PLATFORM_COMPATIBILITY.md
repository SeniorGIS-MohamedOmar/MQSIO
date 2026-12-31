# Platform compatibility

Checked on 31 December 2026 in GitHub Actions on commit `0878dbf`. Every camera and position was simulated. No physical phone, tablet or computer was used.

| Platform | What ran | Result | Not run |
|---|---|---|---|
| Web, Chromium | Full end-to-end suite on Linux, Windows and macOS | PASS | Branded Chrome and Edge |
| Web, WebKit engine | Startup, location and recovery tests on Linux, Windows and macOS | PASS | Capture and reports |
| Safari 27.2 on macOS 15 | Real browser, driven automatically | PASS: language, photo, reload, Word and Excel. BLOCKED: video, see below | Physical Mac |
| Safari on iPhone simulator | Real browser, driven automatically | PASS: language, photo, stamped video, reload, Word and Excel | Physical iPhone, Home Screen installation |
| Android 14 emulator, Chrome 113 | Location, photo, five stamped videos, offline reload with records kept | PASS | Physical phone, current Chrome, Android 16 |
| Android review app | Install, launch, upgrade, launch, uninstall | PASS | Full-screen mode, which needs the owner's domain file and signing key. The emulator opened Chrome's first-run page |
| Windows installer, unsigned | Install, offline capture and reports, upgrade, uninstall, reinstall with records kept | PASS | Signed build, physical PC, location |
| macOS app, not notarized | Install, offline capture, upgrade, removal, reinstall with records kept | PASS | Signed build, physical Mac, location |
| Microsoft Office | Reports opened in LibreOffice only | PASS in LibreOffice | Word and Excel |

## Graphics fault found in Safari
On the Mac test machine, Safari could not read back a normal drawing surface. This happened on a plain text page with no MQSIO code too, so the machine is the cause. The CPU-backed surface worked. MQSIO now uses that type for photos, report images and logos, so a device with the same fault no longer loses photos. Video needs a live drawing surface and still fails there. MQSIO reports the failure and saves nothing unstamped.

## Exact blockers
| Target | Blocker |
|---|---|
| Google Play | Owner's developer account, permanent application ID, signing key, and the domain association file on the final address |
| App Store | No approved native project, Apple developer account or iPhone |
| Windows public installer | Code-signing certificate |
| macOS public installer | Apple Developer ID certificate and notarization |
| Field acceptance | Physical devices and a user at a real site. See [the acceptance form](FIELD_ACCEPTANCE.md) |
