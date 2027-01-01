# Requirements traceability

Requirements: [approved specification](../requirements/MQSIO_STANDARD_APPROVED_V1.md), copied unchanged from the `requirements/mqsio-standard` branch. Baseline: `fc76fd4`. PASS means an automated test ran on this candidate with simulated camera and location unless the row says otherwise. Results per device and browser are in [platform compatibility](PLATFORM_COMPATIBILITY.md).

| ID | Requirement | Code | Test evidence | Result |
|---|---|---|---|---|
| STD-001 | Exact developer signature above the footer, not in reports | `src/App.tsx` | `standard.spec.ts` language and Office tests | PASS |
| STD-002 | Three independent optional logos | `src/inspection/logos.ts`, `InspectionExport.tsx` | `branding.test.ts`; `standard.spec.ts`, all 8 combinations, Word and Excel | PASS |
| STD-003 | No placeholder or reserved space without logos | `src/inspection/generate.ts` | Same tests, plus 32 reports rendered to PDF in LibreOffice | PASS. Native Microsoft Office NOT RUN |
| STD-004 | Strict change control and storage compatibility | `src/storage.ts` | `scripts/release/upgrade.cjs`: production `main` to candidate and back | PASS in Chromium |
| STD-005 | Seven task choices, Inspection default, history unchanged | `src/standard.ts` | `standard.spec.ts`, `data.test.ts`, `storage.test.ts` | PASS |
| STD-006 | Arabic RTL and English LTR, confirmation, persistence, offline, reports | `src/messages.ts`, `src/standard.ts` | `standard.spec.ts` in ar-SA, en-GB, fr-FR | PASS |
| §5 | Photo and silent video capture, stamping, media integrity | `src/media/` | `app.spec.ts`, `mqsio.spec.ts`, `stamp.test.ts` | PASS in Chromium, Chrome on an Android emulator and Safari on an iPhone simulator. Physical cameras NOT RUN |
| §5 | Location: denied, unavailable, stale, timed out, retry | `src/useGeolocation.ts` | `startup-gps.spec.ts` in Chromium and WebKit | PASS. Physical GPS NOT RUN |
| §5 | Manual coordinate correction | `src/storage.ts` audit path only | `storage.test.ts` | Not applicable: STANDARD has no coordinate editor |
| §5 | Recovery after restart or interruption | `src/startup.tsx`, `index.html` | `startup-gps.spec.ts`, desktop relaunch tests | PASS |
| §5 | CSV and ZIP export for GIS use | `src/domain.ts` | `app.spec.ts`; 2,450 worldwide points compared with PROJ, largest difference under 0.001 mm | PASS |
| §5 | Sharing | `src/App.tsx` | `app.spec.ts` with a simulated share sheet | PASS. Real share targets NOT RUN |
| §6 | Dependency vulnerabilities | `package.json` | `scripts/check-dependencies.mjs` | PASS: 0 reported on 31 December 2026 |
| §6 | Untrusted content and data disclosure | `vercel.json`, `src/places.ts` | `release.spec.ts` policy test, `mqsio.spec.ts` place lookup test | PASS |
| §7 | Phone, tablet and desktop layouts in both languages | `src/style.css` | No horizontal overflow at 5 sizes × 2 languages × 2 screens | PASS |
| §7 | Readable contrast | `src/style.css` | axe-core: 18 texts below WCAG AA on the camera screen | FAIL. The approved palette is protected, so this needs an owner decision |

## Defects fixed in this candidate
Each has a test in `e2e/release.spec.ts` that failed before the fix.

| Defect | Effect before the fix |
|---|---|
| A stopped camera left its last frame on screen | An old image could be saved with a new time and location stamp |
| A paused preview could be captured | Same risk |
| Camera errors showed raw browser text | English technical text appeared in Arabic, with no advice |
| Full storage showed raw browser text | The user was not told that the capture was lost |
| Report files missing after an update | A technical error, or misleading advice in Arabic |
| Records kept yesterday's date after midnight | New captures seemed to be missing |
| A good video was refused because Chrome on Android had not drawn it yet | Lost footage, in 6 of 18 clips across the four emulator runs that logged the app's message |
| A device whose graphics surface cannot be read back | Photos, report images and logos failed. Found in Safari on a Mac test machine |

Found while using the live version on a phone, 1 January 2027. Each has a test in `e2e/field-notes.spec.ts`, `report-fit.spec.ts` or the unit tests that failed before the fix.

| Defect | Effect before the fix |
|---|---|
| City and country were dropped when GPS moved 20 m, and a one-minute limit then blocked the next lookup | Photos taken after Retry GPS showed Unavailable |
| A small GPS change cancelled a running lookup | The names could be missing for a minute or more |
| The camera frame had a fixed shape | Empty space beside the live picture |
| The report photo column had a fixed width | Empty space beside portrait photos |
| Stamps, times, file buttons and some report labels ignored the app language | English text in Arabic mode. Covered by `e2e/language.spec.ts` and `src/language.test.ts` |

The two third-party report logos that shipped with the app were removed at the project's request. The logo tests now upload their own files, and the artifact check fails if any other image is bundled.

The report layout tests now require a full cell. They previously required a 4 px gap. Two other existing assertions changed because they checked the raw browser text that is now replaced: `app.spec.ts` (camera denied) and `identifiers.spec.ts` (failed save). Both still check that a specific message appears and that nothing is lost.

The Android review app also crashed at every launch because its manifest lacked one component of the launcher library. It was fixed, and the emulator check now covers launch before and after an upgrade.

Also changed: the app asks the browser to protect stored records from automatic eviction, and Office files without a preparer name now show MQSIO, not GeoCamera, as author.

## Known test behaviour
`standard.spec.ts` "task snapshots…" fails now and then while waiting for the offline worker to control the page. The baseline does the same. It happens when the page reloads while the worker is still installing. The worker is active, and reopening the app offline worked in all 6 observed cases. The test was left strict.
