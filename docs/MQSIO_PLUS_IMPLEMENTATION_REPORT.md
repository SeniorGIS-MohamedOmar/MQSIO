# MQSIO PLUS v1 pre-flight report

**Phase A blocked.** No validated Standard commit was found in SeniorGIS-MohamedOmar/geocamera. The available application is v2.0 at 568805b2adccefe3404a7686b08b077609428bd2. The initial clone was clean. Local rollback ref `audit/v2-568805b` points to that exact tree. This report is on local branch `audit/mqsio-plus-preflight`. No PLUS branch or product commit exists from this audit.

## Evidence and decision

All seven remote heads were inspected for a baseline. No tag, Standard implementation report or Standard release commit was found. The only feature branch is feature/mqsio-v2. The entire diff from main to requirements/mqsio-standard (7ccef5d) is the Standard specification, which explicitly records planning only. The seven changes at requirements/mqsio-pro (99a675b) are all requirements documents. The v2 release and review notes describe earlier tests and do not certify Standard.

Reviewed the Standard and PLUS specifications, allocation, scope freeze, roadmap study and both v2 notes at 99a675b. The freeze and allocation govern. No roadmap proposal was treated as approval. The PLUS branding README at a47346c records approval, but the branch contains only the README under branding/plus. Obtain the exact 1,474,883-byte MQSIO_PLUS_Official.png before integration.

| Standard gate | Source evidence |
|---|---|
| STD-001 | src/App.tsx around lines 786–815 lacks the required developer line. |
| STD-002 and 003 | src/inspection/export.ts lines 109–126 load both fixed assets. generate.ts requires both and draws fixed header positions. The three independent options and empty header path are absent. |
| STD-004 | This audit preserves runtime code. No Standard change set exists to review for compliance. |
| STD-005 | App.tsx and inspection settings lack the approved task selector and custom task workflow. |
| STD-006 | No first-run language confirmation, saved language selection or complete bilingual report workflow was found. |

Allocation items 09, 10 and 14 also need Standard verification. Existing GPS freshness and offline recovery do not establish manual edit auditing, conflict detection or full evidence model compliance.

## Existing functionality and data

React 19, TypeScript and Vite form a PWA. App.tsx coordinates camera access and settings. media/recording.ts and stamp.ts handle video and overlays. useGeolocation.ts validates timestamps, domain.ts handles UTM and CSV, and identifiers.ts supports sequencing. Inspection exports use a worker with ExcelJS and docx. inspection/data.ts excludes video from photo reports. Retain these shared modules when a baseline is available. No edition boundary was introduced.

IndexedDB geocamera v1 stores records keyed by id. Local storage includes geocamera-settings and geocamera-inspection-settings. No migration, settings rewrite, media operation on user data, dependency change or service integration occurred.

## Scope held

PLUS-001 inheritance remains unverified. Phases B–K remain pending, including interface and report languages, Before/After pairing, validation, duplicate review, voice transcription, report builder, signatures, advanced exports and package, branding and cross-platform qualification. No PRO features or other runtime functionality were added. No paid service was selected. Speech availability, offline capability and licensing remain unassessed.

## Baseline verification

Fresh locked install, Node 24.22.3. TypeScript and Vite production build passed (8.70 s Vite stage, 24 precache entries totaling 9174.52 KiB). Vitest passed 60/60 in 11 files (4.46 s). These timings describe the build host only.

Chromium passed 39/39 in 1.4 minutes with simulated devices. Coverage includes stamped media, record restoration, GPS retries, identifiers, offline startup, ZIP and CSV, and Excel and Word photo layout. PDF, KML, KMZ, PLUS packages, all eight Standard logo combinations and bilingual acceptance were not tested. No physical devices, native packaging, Safari or store readiness were verified. No post-change product regression run applies.

## Recovery and next decision

The only tracked change relative to 568805b is the addition of docs/MQSIO_PLUS_IMPLEMENTATION_REPORT.md. No main modification, merge, deployment or publication occurred. To inspect the unchanged application in a separate directory, run `git worktree add --detach ../mqsio-v2 audit/v2-568805b`. No data rollback is necessary.

Supply the completed Standard branch or SHA and implementation results, or separately authorize Standard completion. Verify its diff, test results, data compatibility and acceptance criteria before creating feature/mqsio-plus-v1 from that exact validated commit.

## WebKit exception

The initial launch was blocked by missing libraries. After staging WebKit and Debian libraries under /tmp and skipping the host dependency check, the full unmodified WebKit suite ran with a temporary HOME. **13 passed, 3 failed in 31.4 s.** All three failures returned `page.evaluate: null` in the shared seed helper at e2e/startup-gps.spec.ts:13. The affected cases at lines 89, 115 and 167 concern IndexedDB retry, module recovery and settings preservation. The helper writes settings and stores synthetic media blobs in IndexedDB. The failures precede the recovery assertions. Reproduce on a supported WebKit host and isolate the storage error before certifying these cases. No conclusion about actual user data loss follows from this run.
