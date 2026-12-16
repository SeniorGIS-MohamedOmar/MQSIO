# MQSIO PLUS v1 engineering handoff

**Draft #6, tracking #1 and #4. Independent modules only.** The historical audit below predates the parallel protocol. No PLUS requirement has passed end-to-end acceptance.

- Isolated worktree `/workspace/plus`, branch `feature/mqsio-plus-v1`. Original checkout `/workspace/repo` remains on audit commit 391cde7c75b2f7176aa3c71678e3e777fb4c6928, the direct branch point.
- Provisional comparison base 568805b2adccefe3404a7686b08b077609428bd2 (v2). Implementation commits 49e1a11 and 245a5605f8698e5f18f60a9d29d7a7d723ebf496. The PR head includes this report update. No Standard branch was available for inheritance. Review, pin and test Standard before retargeting and integration.
- Diff limited to this report and six new files in src/plus. No shared files, runtime imports from the app, migrations, deployment or service access. The existing application remains unchanged. To roll back, leave the draft unmerged and use the original checkout.

| Scope | Isolated implementation | Remaining |
|---|---|---|
| PLUS-001 | Type-only reuse of RecordItem and Location | Verified Standard, shared integration and acceptance |
| PLUS-002/003 | report.ts provides 15 sets of offline observation labels, direction, fixed/follow mode and a storage adapter | Full UI and template localization, first launch, device and rendering tests |
| PLUS-004 | evidence.ts validates IDs, pairs, chronology on association, 5 m adjustable spherical distance and accuracy review. Caller supplies pair IDs and explicit decisions | Atomic persistence, restart, capture controls, labels on media and comparisons |
| PLUS-005 and allocation 13 | export.ts creates KML, KMZ and ZIP with relative paths, SHA-256 checks, media reuse and ZIP Manifest.json | Earth compatibility, selected reports and derivatives, Office/PDF integration, streaming and memory qualification |
| 01/02 | evidence.ts checks required items, GPS, pending pairs and image flags. review.ts compares SHA-256 and difference hashes with pair context | Review UI, actual quality analysis, browser decoding tests and worker scheduling. Pairwise comparison is quadratic. Unsupported visual decoding leaves exact matching only |
| 03 | voice.ts requires transcript review, reapproval after edits and evidence binding | Permission, audio capture and verified local transcription. No provider selected |
| 11/12 | report.ts groups and sorts evidence and filters signatories | Standard layout, report review, logo and signature rendering |

## Verification

89/89 unit tests passed including 29 in plus.test.ts. TypeScript and production build passed. Tests use synthetic bytes, an injected visual hash, supplied transcript text and in-memory preference storage. Archives were reopened with JSZip. No claim of Google Earth or real speech verification. In-memory archive limits cover input media and final bytes, not peak allocation.

Browser regression on the unchanged v2 app during module development passed 39/39 Chromium and 13/16 WebKit. The same three seed failures described below recurred on WebKit with a temporary preview port and local libraries. No PLUS browser UI or physical device testing. Branding still requires the approved PNG. No PRO or deferred enhancement work.

---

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
