# MQSIO PRO — Approved requirements v1.0

Owner approval: 2026-12-15. Requirements only; no implementation, deployment or external transmission authorized by this commit.

## PRO-001 — Standard & PLUS inheritance
Retain all tested Standard and PLUS functions and approved STD-001–006 and PLUS-001–005 requirements, including 15 languages, independent report language, Before & After documentation, configurable spatial matching and all previous export formats. Preserve existing data, local-first workflows and compatibility. Strict change control applies; no unrelated refactoring.

## PRO-002 — GIS & CAD Export Engine
Extend existing XLSX, DOCX, PDF, KML, KMZ, CSV and ZIP export with the following approved target formats:
- GeoPackage (.gpkg)
- Esri Shapefile (.shp with required companion files)
- GeoJSON (.geojson)
- Esri File Geodatabase (.gdb directory/package)
- Geographic Markup Language (.gml)
- GPS Exchange Format (.gpx)
- Spatial SQLite (.sqlite)
- AutoCAD DXF (.dxf)
- AutoCAD DWG (.dwg)
- LandXML (.xml)

Use an extensible exporter architecture to accommodate additional GIS/CAD formats later. Export appropriate geometry, actual coordinates, CRS metadata, identifiers, descriptive attributes, timestamps, media links and Before/After relationships as supported by each format. Where a format cannot represent information directly, use documented companion files or linked manifests; do not silently discard data. Keep original coordinates and files unchanged; do not invent geometry or metadata.

GDAL/OGR is a candidate for applicable GIS/CAD drivers, subject to validation of write support, target-platform availability and commercial licensing. Native DWG output requires evaluation of a suitable licensed engine such as Autodesk RealDWG. Never rename DXF as DWG or claim unsupported export capability. Verify LandXML and other format-specific semantics, and document unsupported fields or features. Exact implementation, commercial licensing and deployment compatibility remain subject to technical validation and owner review.

## PRO-003 — Team Management
Provide a dedicated team-management view in the approved PRO V2 black/silver/petroleum-teal visual identity. Allow users to add, edit and remove members, with name, email, WhatsApp number and other relevant channel destinations. Configure channels per member and project, and share only with explicitly authorized recipients. Do not expose one member's private data to another without authorization. Persist configuration securely. Preserve normal individual and offline workflows.

## PRO-004 — Automatic Distribution Engine
Allow the user to enable or disable automatic distribution and select payload types (photos, videos, reports, GIS/CAD files) and delivery channels per member. Approved channel targets: WhatsApp, email, Google Drive, OneDrive, Dropbox and extensible custom integrations. Allow trigger configuration: after each capture, after report completion, after session completion, or manual approval before sending. Distribution is opt-in; do not upload or transmit project data unless the user explicitly configures and authorizes it. Use official provider interfaces and secure authentication; do not store service secrets in client code. Large media may require authorized access-controlled links according to provider capabilities. WhatsApp unattended delivery requires evaluation of the official Business Platform, recipient opt-in, templates where required, fees and limits; opening a share sheet is not equivalent to automatic delivery.

## PRO-005 — Offline queue, synchronization and delivery audit
Preserve originals locally before distribution. If offline, persist authorized distribution jobs and resume when connectivity and platform execution capabilities permit. Track per-recipient, per-channel delivery status: Pending, Sent, Delivered only where confirmed by provider, Failed. Retry safely, prevent duplicate sends and retain a traceable delivery log. Provide visible status and failure reasons. Allow users to control pending distribution and prevent unwanted transmission. Do not promise background execution when the device OS or app state cannot support it.

## Acceptance criteria
- Verify all Standard and PLUS baseline/regression tests.
- Export and independently open each supported GIS/CAD format in compatible software; validate geometry, CRS, IDs, attributes, Before/After links, timestamps, media paths and companion files. Document unsupported capabilities and licensing/platform blockers before release.
- Test member creation/edit/removal, channel and payload settings, each distribution trigger, opt-in, recipient permissions, offline persistence, reconnect, retry, deduplication, failure handling and delivery status accuracy using authorized test recipients.
- Verify no cloud upload or transmission when sharing is disabled or not authorized.
- Validate Android, iOS, Windows and macOS compatibility; document provider costs, credentials, commercial license conditions and limits before production use.
- Report actual test outcomes and obtain owner approval before release.

## Scope and status
All three edition requirement sets are now approved as planning scope. This document does not constitute implementation or successful tests. Branding references are documented separately; final PLUS/PRO PNG upload remains pending. No application runtime code or main branch has been changed by this requirements commit.

## Approved supplement — MQSIO Session Distribution & Collaboration (2026-12-15)
Refines PRO-003 through PRO-005 without removing earlier approved capabilities. This is an approved specification, not implemented functionality.

- Session Manager owns a stable, independent Session ID, linking photos, videos, spatial records, notes, reports and evidence IDs. Never mix evidence or recipients across sessions.
- Maintain reusable recipient profiles with name, role, contact channels, and reusable recipient groups. Allow session-specific overrides without modifying saved group defaults. Sharing is opt-in and limited to authorized recipients.
- Instant Sharing: save each photo or video locally with its identifiers, actual coordinates and capture time before enqueueing delivery to configured recipients.
- Batch Sharing: after session closure, assemble the complete session's media, data and reports in an organized ZIP or secure session link, respecting provider attachment limits.
- Hybrid Sharing: immediate authorized distribution during capture followed by a final comprehensive session package/report; reuse already uploaded media references where possible instead of uploading identical files twice.
- Allow the user to select any of the three modes per session, save a default for future sessions, and change it before starting a new session. Do not impose a universal default mode. Retain previous report-completion and manual-approval controls where applicable.
- Persist the original files locally before sending; retain a final organized session copy. Persist pending jobs offline, retry after connectivity returns as platform capabilities allow, and support resumable/chunked transfers where supported.
- Track status per evidence/file, recipient and channel, including pending, sending, sent, failed, and delivered only where confirmed. Display counts and actionable failures. Use stable idempotency keys to prevent duplicate deliveries where providers support them; reconcile uncertain outcomes rather than blindly resend.
- Support secure access-controlled links for large files, appropriate expiry, revocation and audit of sharing operations. Revocation cannot recall copies already downloaded by recipients. Use official integrations, authorization and consent, respect channel limits and provider costs; no claim of automatic WhatsApp delivery without validated official integration.
- Session Distribution is responsible for delivering evidence to people; Multi-Storage Engine is responsible for preservation and backups. Keep the two modules independent and integrate via Session ID, Evidence/File ID and authorized storage references.
- Carry this specification into the PRD, System Architecture, Data Model & Relationships, API & Integration Design, Security & Privacy, Failure Handling & Testing, MVP and Roadmap. Test all three modes, group reuse and overrides, session isolation, offline resume, per-recipient status, link authorization/revocation, and hybrid deduplication before release.
