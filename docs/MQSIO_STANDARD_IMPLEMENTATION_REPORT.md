# MQSIO Standard implementation report

[Draft PR #9](https://github.com/SeniorGIS-MohamedOmar/geocamera./pull/9) continues the isolated `review/standard-std001-footer` branch coordinated in #1 and #3. The sole checkout was clean before the original branch switch. The recovered changes were backed up and reconciled with the unchanged remote tip `281903bc99ccef7701b0f19a999f4b802b56e6ad`. Stable base was `568805b`. The scope freeze and Standard specification were read at `99a675b` on `requirements/mqsio-pro`.

## Coverage

- **STD-001** preserves the exact English signature above the original footer, outside generated reports.
- **STD-002 and STD-003** connect three independent logo choices to the report worker. Company and Owner start with the existing Gulf Skyline and NEOM assets. Consultant starts empty. Local PNG/JPEG selections up to 10 MiB last until leaving Records. Unchecked and unreadable images are omitted. No logo row or placeholder frame is required. The existing two-logo layout is retained for standard titles.
- **STD-004** keeps the app origin, identifiers, database version 1, stores, dependencies, worker, media and capture architecture. No migration, bulk rewrite, external logo service, deployment or merge. The initial tests used the existing PR branch, including its candidate logo changes.
- **STD-005** defaults to Inspection and preserves its existing report title. All six predefined activities and Other are selectable. Blank custom names block capture and report generation. Titles use the current selection. Rows retain the captured task and legacy rows keep their original Inspection behavior. Custom names remain verbatim in both languages.
- **STD-006** adds first-use confirmation, Arabic and English directions, English fallback, local preference and a settings switch. Recovery, camera, library, settings and Office reports use the selected language. Original stamps and media are preserved. Machine-readable CSV headers and task identifiers remain stable. Browser-native errors and controls may follow the device locale.

## Evidence and local storage

New records retain browser-reported accuracy, capture time, source and normalized fix time when a current fix exists. The browser cannot certify the underlying positioning hardware. A generic record update that changes coordinates or accuracy stores a dated before/after event and the previous provenance in the same transaction. This path has unit coverage. There is no manual location editor. Unknown historic provenance stays unknown. CSV appends field_activity, gps_source, gps_timestamp_iso and gps_manually_edited after the existing columns. Downstream consumers that assume a fixed column count should check this addition.

The existing serialized capture transaction and sequence-conflict checks remain in place. Returning to the app refreshes IndexedDB records and ignores superseded reads. No automatic purge or cloud synchronization was introduced.

## Verification

Implementation `68e9a23fe689207f20404f9b55a3e6fd49ceeb1c` passed `npm run typecheck`, `npm run build`, `npm test` (71/71) and `npm run test:e2e -- --workers=3` (44/44 Chromium). The full WebKit command reported 16 launch failures because the browser executable was missing. Zero WebKit test bodies ran.

Baseline at `281903b` passed the build, 68 unit tests and 39 Chromium tests. The existing Playwright suites start with a confirmed English preference. New Standard tests use empty profiles and include Arabic, English and French fallback, switching and offline reload, Arabic recovery after storage denial, task history, an invalid upload, and all eight logo selections in both Office formats offline. The browser tests use simulated camera and GPS inputs. Office checks inspect document structure and embedded content. Physical devices and native Office print rendering remain untested.

## WebKit release gate

The official WebKit 2370 downloads returned HTTP 403 (Domain forbidden) from both cdn.playwright.dev and playwright.download.prss.microsoft.com, including the sandbox retry. The previously reported 13/16 result cannot be independently confirmed here. The three tests in e2e/startup-gps.spec.ts using the shared Blob seed cover IndexedDB denial, module failure and temporary settings read denial. The fixture writes photo and video Blobs directly through IndexedDB before recovery assertions. They are candidates for investigation, not confirmed WebKit failures. No browser-level Blob exception was observed here. No storage reset, conversion or bypass was applied.

With the official downloads allowed, install the pinned browser with `npx playwright install webkit`, build, then run `npm run test:webkit` on a free port 4173. If the seed fails, compare a direct Blob round trip in temporary and persistent WebKit profiles and record the failing request or transaction and DOMException before changing storage behavior.

## Change surface and rollback

Shared changes cover index.html, App, startup, standard, messages, style, domain, storage, the inspection settings/export UI, inspection data, logos, export and generator, both Playwright configurations and related unit and browser tests. Use the PR Files changed view for the complete diff. To undo this continuation, revert the implementation and report commits on the review branch in reverse order to restore the candidate at `281903b`. Preserve the browser profile and local records. Older code can ignore optional fields.
