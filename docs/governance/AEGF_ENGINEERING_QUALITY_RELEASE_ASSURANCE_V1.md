# AEGF — Engineering Quality & Release Assurance Protocol V1.0

**Status: owner approved, 2026-12-17.** Permanent engineering governance reference for current and future projects; MQSIO Standard, PLUS and PRO are the first application. Owner: Mohamed Omar. This is an acceptance protocol, not evidence that any release is certified.

## Scope and change control
Apply all applicable gates independently to each edition, platform and exact release candidate. Preserve approved architecture, UI, functionality, privacy and evidence. Do not broaden product scope. Standard and PLUS are currently local-first browser/PWA with IndexedDB; do not invent a backend, accounts, cloud database, monitoring service or synchronization to satisfy a checklist. PRO future connected features require their own threat model and actual authorization tests. Mark nonapplicable checks N/A with architectural evidence and reviewer approval; never silently skip them. Keep immutable source commit, dependency lockfile, build environment, configuration, artifact SHA-256, test evidence and rollback instructions. Use isolated branches/worktrees, disposable test profiles and synthetic data. No destructive production scans, secrets in logs, live external delivery, paid services, production deployment or store submission without explicit authorization.

## Mandatory gates
| ID | Gate | Required acceptance evidence |
|---|---|---|
| AEGF-Q01 | Security | Secret scan working tree, tracked files and reachable Git history (Gitleaks or equivalent); safe redacted reports; dependency advisory scan current online npm audit; SAST and authorized local DAST (Semgrep/OWASP ZAP or equivalent). Environment configuration and no embedded privileged keys; HTTPS/TLS, input validation and XSS, unsafe file handling, CSP/headers review, service-worker/cache integrity; backend authn/authz, IDOR, least privilege, parameterized queries and database exposure where present. No unresolved critical/high security issue; lower severity disposition documented. |
| AEGF-Q02 | Data integrity | IndexedDB schema/version compatibility, actual persistent write/read/delete/restart, capture/export integrity, no silent loss, quota/write failure, interrupted transactions, migration/upgrade and rollback with representative legacy records; compare counts, fields and SHA-256. Database backup and migrations where applicable. |
| AEGF-Q03 | Code quality | Review architecture, modular boundaries, duplication, error handling, typecheck, lockfile reproducibility, build, dependency and license review; no unexplained changes. |
| AEGF-Q04 | Performance | Measure cold/warm start, capture latency, export latency, memory/CPU/storage/network under representative and stress datasets; define device/workload-specific thresholds before testing, record actual values and limitations. Lighthouse/DevTools or equivalent. |
| AEGF-Q05 | Stability | Repeated capture/export, long sessions, restart/crash recovery, interrupted operations, resource exhaustion and failure handling; no unhandled critical errors or record corruption. |
| AEGF-Q06 | Offline | First-install online prerequisites vs installed offline use; offline reload, capture, GPS limitations, save/read/export, cache version transitions and reconnect; never silently substitute stale location or clear storage. |
| AEGF-Q07 | Cross-platform | Actual Windows, macOS, Android and iOS supported browser/installed-app matrix; record OS/browser/device versions, permission grants, denies/regrants and file sharing. Chromium/WebKit automation is not physical device certification. |
| AEGF-Q08 | UX/UI | Approved edition branding, responsive layout, language/RTL/LTR, keyboard/focus, contrast/accessibility, understandable errors and no duplicate controls. Verify splash/favicon/installation icons and report layouts. |
| AEGF-Q09 | Regression | Existing unit, integration, E2E and manual workflows on exact candidate. No unexplained failure. Preserve old records, original stored stamped media, report logo opt-in and exports. Do not equate stamped blobs with raw pre-stamp media. |
| AEGF-Q10 | Privacy & permissions | Data-flow inventory; camera/location and optional provider disclosures, no unauthorized audio/cloud transmission, minimum privileges, actual network inspection, local storage/eviction limits, deletion/export behavior; privacy policy, third-party rights and store declarations. |
| AEGF-Q11 | Deployment | Production config and safe error responses; HTTPS and cache/update/recovery; distinct edition identity and storage isolation; actual signed packages where required, package validation, install/update/uninstall and store-policy checks. Input ZIP is not AAB/MSIX. |
| AEGF-Q12 | Backup & rollback | Tested backup and restore, previous release artifact and SHA, safe downgrade with real legacy test records; migration rollback or documented forward recovery; no removal of necessary backups. |
| AEGF-Q13 | Monitoring & diagnostics | Safe actionable error logs and performance/failure diagnosis, no raw sensitive fields or stack traces to end users; privacy-preserving local diagnostics for local-first; authorized monitoring for hosted services where applicable. |
| AEGF-Q14 | Commercial acceptance | Review all gate evidence, unresolved risks and N/A rationales, exact release SHA, artifact checksums, security report, supported platform scope, legal/store identity/rights/licensing/privacy/support, and explicit owner approval. |

## Evidence and disposition
Each case: gate ID, test ID, edition, exact SHA, OS/device/tool/version, preconditions, synthetic dataset, command, expected/actual, evidence path or URL, status PASS / FAIL / BLOCKED / NOT RUN / N/A, severity, owner and retest. Distinguish engineering readiness from signed distribution readiness and commercial authorization. Missing evidence is NOT RUN or BLOCKED, never PASS. Failed or blocked mandatory checks prevent release. Record approved N/A rationale. Re-run affected gates and full regression after changes. Do not claim zero vulnerabilities from a limited scan. No release certification based only on build or historical passing tests.

## Execution order
Freeze candidate and scope; Q01 security preflight first; then applicable remaining gates one controlled stage at a time, resolve findings surgically with backups and regression, and obtain owner acceptance. Standard first while PLUS logo work remains isolated, then final PLUS candidate, then PRO after inheritance/integration gates. Existing approved functions remain locked. Tool choices are candidates; use available authorized tools, record actual commands and results, and do not claim tools were executed when unavailable.

## Initial baseline inventory (read-only GitHub API, 2026-12-17)
| Edition | Inspected SHA | Tracked blobs | Sensitive filename candidates | Lockfile |
|---|---|---:|---:|---|
| Standard | edf4191826684e5ee4f7fb71146cbbbdb5490c71 | 93 | 0 | present |
| PLUS notification review | 9935ada5585905f52db0be4caf6173f56c2b5d9b | 99 | 0 | present |
| PRO partial | 0707a210d2cceab0bce82bb8ff4beeb74ba7dcf8 | 87 | 0 | present |

All three recursive tree responses were not truncated. Filename heuristic checks .env, id_rsa, credentials, secrets and private-key/certificate/keystore suffixes; this does not inspect contents, local untracked files or Git history. All three package manifests expose build, test, typecheck, test:e2e and test:webkit. PLUS local branding edits are not in the inspected SHA; PRO is not yet integrated with final PLUS. No full security scan, new functional test or release was run by this preflight. Q01 remains OPEN; all release gates require candidate-specific evidence.

## Source and provenance
Owner-provided two video transcripts, 2026-12-17: pre-production ten-point checklist and seven-point AI-generated application security checklist. Technical terminology normalized; unreliable repeated ending excluded. The fourteen-gate protocol is the owner-approved engineering expansion, not a verbatim transcript or external certification.
