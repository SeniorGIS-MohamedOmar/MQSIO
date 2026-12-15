# MQSIO Field Evidence Workflow — Strategic study register
Date: 2026-12-15. The owner supplied recovered conversation records approving ten ideas for future study/design. This register preserves them; it does not add implementation authority to STD/PLUS/PRO approved release specifications.

## Strategic direction
Proposed direction for final owner confirmation: combine field inspection, trustworthy field evidence, and location/asset-linked history in phases. Product identity remains professional field documentation, not a full asset management system. Capture -> Identify -> Validate -> Organize -> Report -> Distribute -> Archive.

## Study register
1. Offline Session Reliability: local-first preservation, durable queue, recoverability, conflict detection; basic reliability is foundational, advanced sync requires scoped approval.
2. GPS Evidence Validation: record reported accuracy in metres, source, capture time, distinguish manual edits with audit; no false survey precision.
3. Before & After Tracking: stable location/case identity and temporal evidence; already approved for PLUS/PRO per PLUS-004, not a duplicate implementation.
4. Asset QR Scanner: resolve QR to an authorized asset registry and stable Asset ID; no assumption that scanning alone establishes identity.
5. Smart Session Validator: check required checklist items, location metadata, notes and media quality, report gaps before closure; no invented completeness score when requirements undefined.
6. Visual History Timeline: non-destructive chronological asset/location/case history across sessions, dependent on stable identities.
7. Duplicate Evidence Detection: exact hash and candidate similarity checks, user review, no automatic deletion.
8. Smart Report Builder: group by location/asset/task, chronological ordering, branding, signatures, metadata and reviewable summaries; no fabricated findings.
9. Voice-to-Report: reviewable speech transcription linked to evidence, time and location; verify numbers and asset identifiers; language/offline capabilities require validation.
10. Privacy Protection: detect sensitive elements and propose labeled redacted distribution derivatives, preserve originals and apply recipient-specific authorization; review for missed redactions.

Order above is a proposed engineering study sequence, not a final implementation schedule. Security, privacy and reliable offline capture are baseline constraints regardless of feature scheduling.

## Proposed common model (not approved schema migration)
Project ID, Session ID, Location ID, optional Asset ID and Case ID, Event ID, Evidence ID, timestamps, GPS metadata, actor identity when available, revision and audit history. Keep original evidence and historical events; preserve existing records, do not overwrite history. Define relationships, cardinality, identity and migrations after actual source audit. Do not require login for existing local-first workflows solely to populate User ID.

## Proposed allocation — not yet approved
Standard: baseline GPS quality and offline reliability; existing report features. PLUS: inherited baseline, approved Before/After plus candidate validator, duplicate detection, voice notes and advanced report builder. PRO: inherited functions plus candidate QR registry, visual history, advanced privacy derivatives and multi-storage. Approved PRO distribution and three sharing modes stay in existing requirements. AI Media Enhancement is separately approved and deferred; edition allocation remains for later confirmation.

## Reconciliation gates
Recovered November discussions and December approved documents may differ: 17 versus 15 languages, fallback report logo, actual PDF support, monetization and distribution packaging, multi-storage providers and release allocation. Preserve existing verified capabilities and newest explicit requirements; do not silently resolve contradictions. Audit current source, APK/PWA status and export support before coding. Commercial pricing/AdMob scope, store account status, platform requirements, cloud provider costs/licensing and exact release stages need separate validation. Existing release specifications govern until amended by owner. No runtime code changes, no schema migrations, no deployment.
