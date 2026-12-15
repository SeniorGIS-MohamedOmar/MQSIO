# MQSIO Standard — Approved change specification v1.0
Owner approval: 2026-12-15. Planning only; coding planned for 2026-12-16 using Codex. No runtime changes in this commit.

## STD-001 — Developer Signature
Add the fixed, unobtrusive English line `SENIOR GIS : MOHAMED OMAR` above the existing final footer divider, below the local-data privacy notice, at the location marked in the owner's screenshot. Keep the existing footer, typography and burgundy identity; no additional panel or signature in exported reports.

## STD-002 — Optional report logos
Company, Consultant and Owner logos are independently optional. A missing or unselected logo must not prevent generating or exporting reports. Only selected, available logos appear.

## STD-003 — Natural report header
With no logos selected, use the normal report header without empty logo frames, placeholders or reserved blank logo space. With a subset selected, show only that subset and preserve the existing report style and all unaffected content.

## STD-004 — Strict Change Control (mandatory)
Preserve all tested functions, architecture, code structure, current branding, existing data and storage behavior. Make only minimal changes necessary for explicitly approved requirements. No unrelated refactors, cleanup, dependency updates, visual changes, schema migrations or feature additions. If an approved feature genuinely requires an internal change beyond these constraints, document it and obtain owner approval before proceeding. Before coding inspect the actual repository, establish a baseline and backup/rollback path, inspect working tree and tests. After coding inspect Git diff, verify each changed line is attributable to an approved requirement, run baseline and regression tests, and report results. Do not modify main or deploy without owner approval.

## STD-005 — Field Task Selector
Add a dropdown in existing UI style: Inspection (default), Documentation, Monitoring, Assessment, Survey, Maintenance, Other — Custom Task. Other opens a manual task-name field. Without a user selection, use Inspection. Use the selected task for report title, relevant descriptive metadata and exports that already include work type. Keep historic records unchanged; do not retroactively rewrite existing activities. Preserve internal field identifiers and storage compatibility.

## STD-006 — Arabic and English
Support Arabic and English throughout user-facing UI, with RTL for Arabic and LTR for English; read device/browser language preference at first launch, propose Arabic for Arabic or English for English and use English fallback for unsupported locales. Show an explicit language confirmation/change prompt before starting work; save the user's confirmed preference locally and allow changing language in settings at any time. Do not repeat first-launch confirmation after preference is confirmed. Work offline. Support both languages in reports and exports with appropriate layout while preserving existing field identifiers, coordinates, image data and user-entered project/asset names; never auto-translate recorded user data.

## Acceptance and boundaries
- Verify exact footer text and placement, retaining original footer.
- Test all eight combinations of three optional logos, including none; confirm report creation/export still works and no unused placeholders.
- Test default task, all task options and valid custom task; confirm historic data is unaffected.
- Test Arabic, English, unsupported locale, confirmation/change, persistence, offline operation, RTL/LTR and report/export rendering.
- Verify baseline capture, GPS, local storage, existing export behavior and all other existing functionality through regression tests; document actual results.
- Publication packaging for Android, iPhone, Windows and macOS, standalone icon launch, and commercial release remain separate previously agreed objectives; no new packaging implementation is authorized by this document.
- PLUS and PRO feature scopes remain separate and are not included here.
- This is a requirements record, not evidence of implementation, tests, deployment or store approval.
