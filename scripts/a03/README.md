# PLUS A03 Security and Regression Guard

Engineering review only. No commercial clearance, release, deployment or risk acceptance is granted.

## Scope and invocation

Use an isolated clean Linux checkout with LF files, Node 24.22.3 and npm 11.19.1. Start at snapshot/plus-a02-verified-20261217 (cbe9e46c021d49c0808785b59e2725197f30add7). The prerequisite dependency patch has SHA-256 43196cebbf13e13c0cebcf5bb2a2e395c6296ca595d5ecea82ef08b20c39cb8a. Apply that patch first, then this separate governance patch. No release job is present.

Use a clean runner per invocation. The unchanged browser tests use fixed /tmp paths. Do not run suites concurrently on a shared host. The browser command needs full Chromium and WebKit with system dependencies. Use Xvfb on CI when system Chromium is unavailable. Keep the configured browser permissions and test timeouts.

```bash
set -euo pipefail
out=$(mktemp -d)
bash scripts/a03/frozen.sh
npm ci --no-audit --no-fund
bash scripts/a03/security.sh "$out/security"
node scripts/a03/negative.mjs "$out/security"
bash scripts/a03/build.sh "$out/build"
xvfb-run -a bash scripts/a03/browser.sh "$out/browser"
node scripts/a03/office.mjs "$out"
```

A01 and A02 scripts and workflows remain frozen. The historical A02 comparator intentionally rejects the A03 production inventory. Run it on the A02 snapshot for historical assurance. A PLUS-targeted PR may still trigger the old check. Its status and any branch protection changes require separate owner review. Do not treat an A03 pass as overriding another check.

## Acceptance controls

1. The two SHA-256 package pins bind exact bytes, including ExcelJS overrides.
2. The lock digest binds all dependency paths, classifications, scripts, URLs and integrity values. Relative to A02 the reviewed delta has 16 removals, two additions, three upgrades, 93 production-to-dev moves and two dev-to-production moves. Check the on-disk versions after clean installation. Optional platform packages can be absent.
3. Require ExcelJS 4.4.0, Unzipper 0.12.5, UUID 11.1.1, Vite 6.4.6, Vitest 5.1.2 and cross-spawn 7.1.2. Reject Tinypool. Keep the A01 installed guard.
4. Require zero critical and high findings. Fail closed on unavailable, malformed or inconsistent npm audit results. npm exit 1 alone never passes.
5. Compare audit identities, ranges, paths and severities to advisories.json for full and production. Even a reduction needs review before replacing evidence.
6. Check ExcelJS dist file, source map, UUID inventory, Vite resolution and emitted chunk against A02.
7. Keep the residual risk record below under review. The guard checks fingerprint drift and cannot grant human approval.
8. Require 167 unit passes, 19 test files, typecheck, all branding checks and identical sorted SHA-256 manifests for all 33 built files. Review any drift before repinning.
9. Test Office geometry in Chromium. Use both browser photos for a fixed Arabic RTL comparison with a logo, approval field and video reference. Check archive CRCs, photo and logo bytes, Node parsing and streaming. office.json pins the sorted non-media members of the reviewed A02 fixture. Only core created/modified timestamps and archive container metadata are excluded.
10. Require 49 Chromium tests including offline operation, 16 WebKit startup/GPS tests and five independent repeats of each of two recording cases. No retries or skipped cases.
11. Keep separate first-run logs, JSON, retained failure traces and synthetic reports for seven days. Inspect failures before rerunning. Use only synthetic evidence. Never upload user records.

## Open risks and review gates

- Embedded UUID. The prebuilt ExcelJS chunk retains UUID 8.3.2-equivalent code affected by GHSA-w5hq-g745-h8pq despite the installed fix. The reviewed ExcelJS call sites use v4 without external buffers. No affected execution was observed in the tested workflow. This is limited evidence. No owner exception has been granted. Require a named owner, documented scope and expiry before any release decision. Reassess on bundle, report input, API or advisory changes and prefer a reproducible corrected upstream build.
- Audit. Production has five moderate package reports. Glob 7.2.3 (GHSA-c6wh-w8c3-cv3g) propagates through Archiver-utils, Zip-stream, Archiver and ExcelJS. The full graph also reports minimatch, terser, workbox-build and vite-plugin-pwa. See advisories.json for exact paths and direct IDs. Neither npm nor a byte comparison proves deployed exploitability or safety. Review new advisories before accepting changes. The two overrides exceed ExcelJS's declared ranges and need Office tests on every future change.
- Video. Windows previously had two empty-Blob failures in 49 tests and then passed 49/49. A zero-byte MediaRecorder result does not prove missing canvas draws. The timing, encoder and dependency hypotheses remain unconfirmed. Keep first failures, browser versions, device and load details, and compare capture events before changing any test. Full Chromium avoids a separate Headless Shell speech IPC issue. Physical-device acceptance remains pending.

Protect this policy and its reference files through independent review. Never refresh expected values from an unreviewed candidate. Roll back only this guard by verifying git apply --reverse --check on its patch before reverse application in a clean isolated copy. Keep A03 dependency and user data unchanged.
