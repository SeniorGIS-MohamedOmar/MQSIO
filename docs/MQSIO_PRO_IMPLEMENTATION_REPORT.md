# MQSIO PRO | Parallel development handoff

[Coordination #1](https://github.com/SeniorGIS-MohamedOmar/geocamera./issues/1) permits isolated development while inheritance is pending. [Draft PR #2](https://github.com/SeniorGIS-MohamedOmar/geocamera./pull/2) is for engineering review only. The dated preflight observations below describe the earlier repository snapshot. This section supersedes them for current status.

- Branch `feature/mqsio-pro-v1` in dedicated worktree `/workspace/work/pro`. Original detached audit checkout retained in `/workspace/work/repo`.
- Temporary development parent and rollback reference `568805b2adccefe3404a7686b08b077609428bd2`. Source tip before this report `e41eb6a1313b2cd956d671931d42f2a50892cfe8`. The draft PR tracks subsequent report commits.
- PLUS appeared after the draft opened. Inspected `49e1a1133eb5875d8bfe6b7ef90e1f328974d9e8`. Common ancestor is the temporary parent. Neither branch inherits the other. No Standard implementation branch was advertised at this check. No inherited edition is certified.
- Changed files are src/pro/evidence.ts, src/pro/evidence.test.ts, src/pro/geojson.ts, src/pro/geojson.test.ts and this report. No shared module, UI, dependency, worker, database, branding or original file changed. No unauthorized functionality, cloud transmission, deployment or merge. To withdraw this isolated work, close the draft and keep the parent build. Preserve the branch for review.

## Current acceptance delta

| Scope | Verified implementation | Remaining |
|---|---|---|
| PRO-001 | Compared PLUS evidence contract to PRO read-only projection | Review Standard and PLUS ancestry, then integrate and rerun regression |
| Asset QR | Exact matching of opaque tokens within a caller-authorized project. Invalid, unknown, missing, duplicate and unavailable cases return explicit states | Agree on registry token syntax, camera decoding, registry access, confirmation and saved session association |
| Visual history | Stable chronological query by asset, case or location across authorized sessions within one project | Persistent identity adapter and timeline UI |
| PRO-002 | RFC 7946 GeoJSON writer, WGS84 points or null geometry, explicit attributes, relative media paths, IDs and pair roles | Validate package file existence in PLUS adapter, connect export UI, validate other nine formats |
| PRO-003 through PRO-006, backup and privacy | No delivery, analysis or backup implementation in this change | See gate matrix below. No live provider or model tests |
| Enhancement | Deferred | No implementation |

The PRO projection is an input contract, never a second record store. PLUS Evidence.id, sessionId, createdAt, kind and location can supply corresponding values. Resolve pair role from the explicit PLUS Pair index. Require a stable project ID, authorized registry identity, file ID and verified package path from the shared adapter. Never derive those from a project label, sequential stamp or nearby GPS point. Only pass approved attributes and records already cleared for the intended recipient. No runtime adapter ships in this draft.

## Current test run

- TypeScript and production build passed. Vitest passed 84 of 84 across 13 files, including 11 QR/history and 13 GeoJSON tests.
- Independent GDAL ogrinfo opened a synthetic two-feature file. It reported EPSG 4326 and POINT (46.6753 24.7136), preserved 001 and 002, Arabic media path and before/after roles. The missing fix produced no second point. This was a format check without physical media.
- Chromium passed 39/39 inherited E2E cases. WebKit passed 13/16 with the same three fixture failures in seed at startup-gps.spec.ts:13 as the preflight. No new browser UI is connected. Physical devices, provider tests and cross-edition integration remain untested.
- Draft comparison retargeted to feature/mqsio-plus-v1. Rechecked PLUS at 245a5605f8698e5f18f60a9d29d7a7d723ebf496. The added PLUS report, voice and test changes have no overlapping files and the merge base is unchanged. This does not certify integration.

---

## Appendix | Original preflight snapshot before issue #1 coordination

## MQSIO PRO | Phase A implementation report

**Blocked before implementation.** The published repository contains MQSIO v2.0 and approved specifications. No validated Standard or PLUS implementation commit or corresponding acceptance report was found. Section 3 requires a verified PLUS parent for `feature/mqsio-pro-v1`. No PRO branch or final implementation commit exists from this audit.

### Reproducible evidence

Repository [SeniorGIS-MohamedOmar/geocamera.](https://github.com/SeniorGIS-MohamedOmar/geocamera.) includes a trailing period. A fresh detached checkout at `99a675b8840fe5973b252c7a981459030d5dda86` was clean before testing. No pre-existing project checkout was supplied. All seven remote heads were inspected. No tags or pull heads were advertised.

| Reference | Observation |
|---|---|
| main · 568805b2adccefe3404a7686b08b077609428bd2 | v2 comparison and rollback reference only |
| feature/mqsio-v2 · 92ff96b | Latest reachable source change, release branding |
| requirements/mqsio-standard · 7ccef5d | One requirements document beyond main |
| requirements/mqsio-plus · 9c8466e | Two requirements documents beyond main |
| requirements/mqsio-pro · 99a675b | Seven requirements documents beyond main |
| branding/mqsio-plus · a47346c | README only beyond main |
| branding/mqsio-pro · 9a0d691 | V2 README only beyond main. Approved PNG absent |

The main and three requirements heads all resolve to Git tree `2772900162921289dc0226518795c8f034ac9589` under src. Recheck with `git rev-parse origin/main:src origin/requirements/mqsio-{standard,plus,pro}:src` and `git diff --stat origin/main origin/requirements/mqsio-pro`. Reviewed all seven requirements files, both v2 release/review records and PRO identity instructions. December 15 freeze governs extraction. Enhancement remains deferred.

### Acceptance matrix

Status reflects source inspection unless explicitly tested. Blocked rows have no release acceptance.

| ID | Status | Evidence or missing prerequisite |
|---|---|---|
| STD-001 | Gap | Required English developer line absent from src |
| STD-002 | Gap | inspection/generate.ts requires gulf and neom branding, no three independent roles |
| STD-003 | Blocked | No zero-logo option to exercise across eight selections |
| STD-004 | Audit only | Clean source preserved, no edition change validated |
| STD-005 | Gap | inspection/data.ts fixes fieldActivity to Inspection and title to Periodic Fence Inspection |
| STD-006 | Gap | Static labels in App.tsx and report columns, no confirmed language workflow found |
| PLUS-001 | Blocked | Standard gaps above |
| PLUS-002 | Gap | No 15-language catalog or switching workflow found |
| PLUS-003 | Gap | InspectionSettings has preparedBy and jobTitle only, no independent report locale found |
| PLUS-004 | Gap | No persistent pair identity, tolerance or Pending After state in RecordItem |
| PLUS-005 | Partial | XLSX and DOCX photo reports, CSV and media ZIP. No PDF, KML or KMZ exporter found |
| Shared extensions | Partial | GPS freshness and offline persistence exist. Source/edit audit, recovery conflicts and event history unverified |
| PLUS extensions | Blocked | Validator, duplicate evidence review, speech review, report builder, signatories and integrity manifest lack validated implementations |
| PRO-001 | Blocked | No verified PLUS ancestor |
| PRO-002 | Blocked | GeoPackage, SHP companions, GeoJSON, FileGDB, GML, GPX, spatial SQLite, DXF, DWG and LandXML all untested |
| PRO-003 | Blocked | No verified recipient profiles, groups or session overrides |
| PRO-004 | Blocked | Instant, Batch, Hybrid, manual and completion triggers untested. Native sharing does not establish delivery |
| PRO-005 | Blocked | No verified durable recipient queue, retry reconciliation or provider acknowledgement |
| Multi-storage | Blocked | Local records exist. No verified independent backup destinations or remote hash checks |
| Asset QR | Blocked | No verified registry binding |
| Visual history | Blocked | No verified cross-session asset identity |
| Privacy | Blocked | No verified recipient-specific redacted derivatives |
| PRO-006 | Blocked | No approved model integration, source intake, schema/templates, extraction, review or approved dataset export validated |
| V2 identity | Blocked | Obtain branding/pro/MQSIO_PRO_Official_V2.png before sampling palette |
| AI enhancement | Deferred | Excluded from implementation |

### Compatibility and risk assessment

React 19 and TypeScript run as a Vite PWA. useGeolocation validates fixes and handles retries. domain.ts converts WGS84 to UTM via proj4. App.tsx uses media/stamp and media/recording to produce stamped media. storage.ts commits a Blob and metadata in IndexedDB geocamera v1, records keyed by id. Project and inspection preferences use localStorage. VitePWA generates an auto-updating worker. Preserve origin, keys and worker continuity.

RecordItem contains time, day, media type, optional place labels, nullable coordinates with accuracy and project/stage/asset. The stored stamped Blob alone cannot establish independent raw-original retention. No persistent file hash, session, event or derivative chain is evident. Preserve existing bytes and IDs. Never infer historical capture provenance. The sequenceVersion duplicate guard can reject reuse of an asset string. Validate the PLUS pairing design before linking repeat visits. Avoid treating day, nearest coordinate or sequential asset label as a session or registry ID. Any migration needs owner approval.

Require independent GIS readers to verify axis order, CRS, missing locations, links and attributes. Verify GDAL driver write support and commercial redistribution rights before selection. Native DWG needs a suitable licensed writer. No license or pricing assumed.

Separate backup verification from delivery status. Neither provider credentials nor test recipients were used. Require scoped provider authorization, server-held secrets where needed, retention decisions, recipient consent and approved costs for WhatsApp Business, mail, cloud storage and secure links. Never retry uncertain sends without reconciliation.

For extraction, benchmark local OCR on approved labeled images first. Test video sampling separately for missed events, repeat counts, memory and heat. Existing silent recordings cannot supply speech. Preserve source regions and timestamps, mark unreadable fields and require human approval. No provider selected, media transmitted for analysis, accuracy measured or cloud cost incurred by this audit. Cloud evaluation requires owner consent, format and size limits, retention terms, licensing and cost review.

### Verification on the unchanged v2 source

- Passed — npm ci with temporary writable cache, npm test (60/60 across 11 files, 4.48 seconds), npm run build (TypeScript plus Vite, generated worker with 24 precache entries totaling 9174.52 KiB).
- Passed — npm run test:e2e -- --workers=3 (39/39 Chromium, 1.3 minutes). Includes browser camera simulation, GPS retry, identifier sequencing, persistence, sharing, report and offline cases. No physical sensor or provider certification.
- Blocked — no separate Standard or PLUS acceptance suites or reports in the inspected refs.
- Untested — Android, iOS, Windows, macOS, live provider delivery, independent GIS/CAD readers, model accuracy and sustained field performance. The v2 release document reports historical upgrade/rollback results. This audit did not repeat that worker transition.
- WebKit environment — Playwright WebKit 27.2 on Linux with temporary Debian libraries isolated from the project and host dependency preflight skipped after provisioning. An independent blank-page IndexedDB probe wrote a string successfully but failed to write a five-byte Blob with “UnknownError: Error preparing Blob/File data to be stored in object store”. The seed helper at e2e/startup-gps.spec.ts:13 writes photo and video Blobs before testing recovery. Treat those failures as unresolved compatibility risk. This reproduction requires no MQSIO code and cannot establish physical Safari behavior.
- Failed — full npm run test:webkit -- --workers=3 run, 13 passed and 3 failed in 40.9 seconds. IndexedDB recovery, module recovery and temporary settings denial all failed in seed with page.evaluate: null. Recovery assertions in these cases remain unverified.

### Change control and resumption

Repository diff is empty, including tests and lockfile. The sole authored deliverable is docs/MQSIO_PRO_IMPLEMENTATION_REPORT.md in the workspace outside the detached checkout. No unauthorized functionality, application edits, schema changes, storage resets, commits, remote writes or deployment. No rollback is needed. For reproduction use a separate detached checkout of the pinned requirements commit. Preserve the original origin, records and settings. Never clear storage to force a passing result.

Supply the validated PLUS commit and its Standard ancestry with test reports, or authorize a separate Standard then PLUS implementation if those commits do not exist. Verify inheritance and resolve critical failures before creating the PRO branch. Retest Blob persistence on target Safari devices.
