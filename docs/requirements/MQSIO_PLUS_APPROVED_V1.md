# MQSIO PLUS — Approved requirements v1.0
Owner approval: 2026-12-15. Requirements only; no implementation or deployment in this commit.

## PLUS-001 — Standard inheritance
Retain all existing tested Standard functionality, including approved STD-001 through STD-006 in MQSIO_STANDARD_APPROVED_V1.md, subject to the explicit PLUS enhancements below. Preserve existing data and compatibility. Strict change control applies; do not introduce unrelated changes.

## PLUS-002 — Multilingual interface
Support 15 languages: Arabic (ar), English (en), French (fr), Spanish (es), German (de), Italian (it), Portuguese (pt), Russian (ru), Simplified Chinese (zh-Hans), Japanese (ja), Turkish (tr), Hindi (hi), Urdu (ur), Indonesian (id), Swahili (sw).
Arabic and Urdu use RTL; the remaining languages use LTR. Inherit first-launch device-language detection, explicit confirmation/change, local preference persistence, English fallback for unsupported device languages, manual switching, and offline operation. Validate localized UI and text rendering. Do not translate user-entered records automatically.

## PLUS-003 — Independent report language
Provide two report language modes: Same as application language, and Independent report language (fixed). In independent mode the user selects a supported language, saves it locally, and it remains unchanged by automatic device-language detection or UI language changes until manually changed. Report headings, labels, templates and appropriate text direction follow the effective report language. Preserve source data and identifiers.

## PLUS-004 — Before & After Documentation Engine
Provide an optional Before & After mode with explicit Before and After capture states. When off, retain standard capture workflow. When on, associate two observations with one logical location or asset record, using a persistent identity and spatial validation. Support photo and video documentation; label the media and report BEFORE/AFTER in the applicable language. Retain actual GPS coordinates and capture date/time for each observation independently; never snap, overwrite or fabricate coordinates to make them match.
Use a configurable spatial matching tolerance, default 5 metres, considering actual GPS accuracy and project context. Within tolerance means candidate match, not proof of identical asset. Outside tolerance requires user review, not silent pairing. Link the observations explicitly; do not infer identity solely from nearest point. Each location under this mode requires both observations to be marked complete; allow a persisted Pending After record when the user needs to return later. Show incomplete status in reports rather than pretending completion. Preserve existing records and standard workflows.
Implementation must verify how media labels are rendered for photos and video on target platforms, including offline capture, and ensure originals are retained. Exact UI placement, acceptable configurable range, handling ambiguous matches and media processing architecture must be resolved during technical design without expanding approved scope.

## PLUS-005 — Advanced export
Support Excel (.xlsx), Word (.docx), PDF (.pdf), Google Earth KML (.kml) and KMZ (.kmz); retain existing CSV and ZIP exports. Include relevant descriptive data, actual coordinates, timestamps and Before/After comparisons when applicable. KMZ should package supported images/attachments and relative references where feasible; KML must use appropriate WGS84 longitude/latitude ordering. Do not promise embedded video playback in Google Earth without compatibility tests. Preserve existing exports. Language and text direction must follow report-language settings as applicable.

## Acceptance checks
- Verify all Standard requirements and regression suite before release.
- Check all 15 interface languages, first-launch detection, fallback, RTL/LTR and offline preference persistence.
- Change UI/device language while report language is fixed; verify fixed language remains unchanged. Verify same-as-UI mode.
- Test ordinary capture with mode off; paired photo/video observations with mode on; persisted pending pairs and later completion; within/outside tolerance, accuracy and ambiguous candidates; preserve original coordinates and timestamps.
- Open and validate XLSX, DOCX, PDF, KML and KMZ using compatible applications; verify correct location association, media references, localized report labels, and unchanged CSV/ZIP behavior.
- Document actual test results and limitations before owner release approval. No unrelated refactors or changes to the Standard application.

## Scope boundary
PRO requirements are not included. Existing branding decisions are separately documented; final PLUS image upload remains pending. The current specification does not constitute implementation, test success, or commercial release approval.
