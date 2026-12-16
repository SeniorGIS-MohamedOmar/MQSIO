# Standard engineering acceptance — HOLD commercial release

Tested release/standard-readiness at `18b14cb0ccfcee04235c193619163f7d0ea983dd` for #13 and draft #12, coordinated in #1. The diff from protected `035c028216cbfb32707fe0cba5f5eb15e6497e9b` contained only the readiness document and static verifier. Subsequent evidence and tooling changes leave application code, dependency declarations, storage, origin and branding unchanged.

## Gate decisions

| Gate | Outcome | Evidence and limits |
|---|---|---|
| R1 | Pass | Clean npm ci with audit and funding calls off, 497 packages. Typecheck and production build succeeded. Vitest 71/71 and Chromium 44/44 passed with three workers. npm reported deprecated transitive packages and an esbuild script policy warning. Dependency security review remains separate. |
| R2 | Pass | All 14 verifier assertions passed. Root scope, relative root launch, standalone preference, burgundy identity, HTML links, service worker and icon dimensions verified. Workbox listed 24 entries with four repeated URLs. The live cache held 20 entries in one store. |
| R3 | Blocked | Playwright 1.64.1 requested WebKit 2370. Both supported download hosts denied access with HTTP 403 on initial and escalated attempts. All 16 WebKit launches failed before test execution. No conclusion on Blob behavior or Safari compatibility. |
| R4 | Partial | Headless Linux Chromium passed installability and installed via CDP in a new profile. With preview stopped, browser restarted and networking offline, launch recovered a synthetic project and decoded its stored JPEG. Default launch returned standalone=false (probe exit 2). Setting the installed app preference explicitly to standalone in a second isolated run produced standalone=true (exit 0). The manifest alone does not certify the default experience. |
| R5 | Partial | Offline UI exports produced 32 files from two synthetic captures, Inspection and Survey. Each language × eight masks × DOCX/XLSX opened and exported to PDF using LibreOfficeDev 26.8.0.0.alpha0. Text and image inspection found one page, both activities, two stage values and two photos plus the expected number of logos in every PDF. Fontconfig reported cache write warnings. Native Word/Excel, print fidelity, long reports and commercial rights remain open. |
| R6 | Prepared, blocked for native builds | Verified web ZIP plus Android TWA and Windows MSIX **input** ZIPs. OpenJDK 21.0.13 available. Android SDK manager, adb, Gradle, bundletool, Windows SDK MakeAppx, MSBuild and Xcode unavailable. No approved application IDs, verified production association, publisher reservations, developer enrollment or signing authority supplied. No AAB, MSIX, Apple binary, signature or store installation claimed. |
| R7 | Evidence prepared | Checksums, logs, synthetic screenshots, proposed copy, privacy review and rollback guidance supplied. No owner release approval. |

Linux x86_64, Debian Chromium 156.0.8078.79, Node 24.22.3 and npm 11.19.1. [Execution evidence](release/18b14cb/) includes the browser logs and both [Arabic](release/18b14cb/ar.png) and [English](release/18b14cb/en.png) simulated captures for review. These are engineering screenshots. [Platform preparation and draft disclosures](MQSIO_STANDARD_PACKAGING.md) list the remaining owner decisions.

## Compatibility and privacy

The test CSV was parsed as UTF-8 with BOM and CSV quoting. The original 18 headers stayed in order followed by field_activity, gps_source, gps_timestamp_iso and gps_manually_edited. Both media paths resolved to JPEGs. Coordinates, mixed Arabic and English text, embedded comma and task values survived. Consumers hard-coded to exactly 18 fields still need validation. Existing Chromium recovery and conflict tests passed. Browser-origin storage remains geocamera v1. No user data was used or migrated.

The local probe observed zero external page requests before enabling place names. The intercepted request included only synthetic latitude, longitude and localityLanguage=en as query fields. The mock supplied a result without contacting the provider. Source specifies omitted credentials and no referrer. This does not measure production hosting, third-party retention or OS traffic. Camera requests disable audio. Chromium coverage includes denied, stale and missing GPS, silent video, share payload, local export and offline recovery. Sharing and provider calls use test doubles. Verify provider terms, branding rights and privacy disclosures before distribution.

## Reproduction and artifact verification

Run the commands from [the readiness specification](MQSIO_STANDARD_RELEASE_READINESS.md) with the locked dependencies. Use the following additional commands from the repository root after building. The output directory must be new. The probes use port 4284, /usr/bin/chromium and disposable Linux browser profiles.

```sh
node scripts/release/pwa.cjs
node scripts/release/pwa.cjs --prefer-window
python3 scripts/release/stage.py /tmp/mqsio-review
(cd /tmp/mqsio-review && sha256sum -c SHA256SUMS)
(cd dist && sha256sum -c ../docs/release/18b14cb/web.sha256)
```

The staging tool checks ZIP CRCs, member sets and every extracted byte. Compare the generated hashes against [recorded checksums](release/18b14cb/SHA256SUMS). Archive compression can vary by toolchain. The web ZIP contains only dist files. Input archives contain the manifest, icons, review instructions and explicit missing identity fields. They are not executable packages.

## Remaining acceptance matrix

| Target | Device / OS / browser | Required evidence |
|---|---|---|
| Android | No physical device available | Chrome PWA and verified TWA launch, Play signing association, installed profile and AAB-derived APK set |
| iPhone | No physical device or Safari | Safari and Home Screen storage separation, accurate GPS and media persistence |
| Windows | No Windows host or Edge | Browser and installed MSIX identity, certification, download and upgrade continuity |
| macOS | No Mac or Safari | Safari and Dock app continuity, permissions, native distribution decision |

All four physical rows are blocked. For each record model, OS, browser and package version, then repeat fresh install and icon launch, permission denial and recovery, photo/video, stale and missing GPS, offline cold restart, record recovery, real share targets, export, update and rollback on disposable profiles. Compare the same existing records byte-for-byte across update and installed contexts. Stop on isolation or loss. On a permitted WebKit host compare the three Blob-seeding recovery tests under temporary and persistent profiles and capture request and transaction errors. No storage workaround is justified by a missing executable.

## Rollback and controls

Retain the current production artifact, service worker and matching hashed assets before any future approved rollout. Back up synthetic test records and establish a record count and media digest before updating. Keep the exact origin, scope and profile. Verify caches and reload under controlled connectivity. If continuity fails, stop rollout and restore the previous complete web artifact on the same origin, including its worker and assets. Verify the active worker and repeat offline reads after closing older tabs. Never clear site data or downgrade IndexedDB. To remove this preparation, revert its tooling and evidence commit on the release branch. No deployment, merger, commercial publication or purchase was performed.
