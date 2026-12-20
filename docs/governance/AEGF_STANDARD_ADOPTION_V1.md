# MQSIO STANDARD — AEGF Governance Adoption V1.0
Date: 2026-12-21. Status: adopted as engineering working reference; commercial acceptance NOT GRANTED.
Scope: MQSIO Standard only. This branch is documentation-only. No authorization to change application behavior, publish, deploy, sign, submit, merge or migrate user data.

## References and precedence
- Continue the owner-approved [AEGF Engineering Quality & Release Assurance Protocol V1.0](https://github.com/SeniorGIS-MohamedOmar/MQSIO/blob/122c722b8c36ba7ed1047f772d409f178b063448/docs/governance/AEGF_ENGINEERING_QUALITY_RELEASE_ASSURANCE_V1.md) (Q01–Q14), and existing [Standard requirements STD-001–006](https://github.com/SeniorGIS-MohamedOmar/MQSIO/blob/122c722b8c36ba7ed1047f772d409f178b063448/docs/requirements/MQSIO_STANDARD_APPROVED_V1.md).
- Portfolio AEGF Constitution, Reference Architecture and IP/Multi-Store Standard V1.0 supplement this protocol. Keep detailed internal audit, rights evidence and findings in owner-controlled private documentation. Do not copy confidential material here. All gates refer to exact candidate, not merely project name.
- [Engineering acceptance](../MQSIO_STANDARD_ENGINEERING_ACCEPTANCE.md), [release readiness](../MQSIO_STANDARD_RELEASE_READINESS.md), [platform preparation](../MQSIO_STANDARD_PACKAGING.md). Prior evidence remains historical; no new tests implied.

## Candidate
Documentation branch based on existing security review commit `16b9dbcf89aae58ec9148278b7797f297469ca51`. This reference is not approval of source or acceptance of a final candidate. Keep main and prior approved function/data baseline unchanged. Confirm the current intended release candidate before further engineering work.

## Mandatory gates
| Gate | Scope |
|---|---|
| G00 | Verify candidate, source provenance, owner scope and rollback point |
| G01 | Requirements, actual product value and edition differentiation |
| G02 | Architecture, modular boundaries, UX, branding and accessibility |
| G03 | Trademark and logo research, rights to source, assets, services, actual shipped SBOM and license notices |
| G04 | Controlled implementation, minimal diff, pinned dependencies |
| G05 | Q02–Q09 applicable evidence including regression, data integrity, performance, stability, offline and actual target devices |
| G06 | Q01/Q10/Q13 security, privacy, SDK and permissions review, operational diagnostics |
| G07 | Q11/Q12 store/package readiness, verified signed artifacts and rollback; current platform-specific compliance |
| G08 | Q14 independent evidence review, owner approval tied to exact candidate/hash |
| G09 | Explicit owner-authorized submission and observed store decision |
| G10 | Monitoring, support, incident response, maintenance and rollback |
Retain Q01–Q14 in full. G-gates supplement, not replace, prior requirements. Start with verified baseline and security preflight. Missing mandatory evidence blocks release; no blanket PASS based on old tests.

## Product architecture and change control
Preserve the existing local-first PWA architecture, burgundy identity, capture and GPS provenance, field-task workflow, local data, bilingual support, reports, export and approved optional logo controls. Do not silently migrate storage, add cloud/account requirements or remove accepted functionality. Use modular domain/application/UI/platform and service boundaries; external providers and advertising must be isolated from sensitive evidence. Any future change requires scoped authorization, backup/rollback, exact diff, actual test evidence and review. Use synthetic data in tests.
Free/ad-funded model requires review of SDK terms, consent, permissions, actual transmitted data, accurate platform disclosures, non-disruptive placements and test ads; core functions must not depend on ads. No user capture, project, location or report evidence may be shared with ad systems.

## Brand and store controls
Before distribution: search exact and similar marks by territory/classes (including phonetic/transliteration and logo similarity), verify original logo and derivative digests, contributor/code rights, third-party assets, exact dependency license texts and actual artifact notices, commercial service permissions, metadata, naming and no unauthorized assets in distribution. Record dated official sources, observations, uncertainty and approvals privately. Separate store profiles cover Google Play, Apple App Store, Microsoft Store and other intended platforms. Verify edition-specific meaningful utility rather than cosmetic differences, app identity and signing, privacy/ads declarations, applicable testing, actual installation/update and review requirements. Store acceptance cannot be guaranteed; only record acceptance after actual platform decision.
Official policy references: https://support.google.com/googleplay/android-developer/answer/9888072 ; https://support.google.com/googleplay/android-developer/answer/9899034 ; https://support.google.com/googleplay/android-developer/answer/10144311 ; https://developer.apple.com/app-store/review/guidelines/ ; https://learn.microsoft.com/windows/apps/publish/store-policies . Recheck at submission.

## Evidence and approval
Each record must include requirement ID, exact commit/artifact SHA-256, expected/actual result, environment, evidence, reviewer and disposition. Distinguish verified, historical, not run, blocked and not applicable with rationale. Public repository must not contain private rights contracts, sensitive findings, identities, signing keys or private field data. Internal audit is maintained separately.
```yaml
edition: STANDARD
governance_version: "1.0"
engineering_acceptance: IN_REVIEW
commercial_acceptance: NOT_GRANTED
owner_release_authorization: false
store_submission: NOT_AUTHORIZED
```
Next action: confirm actual candidate and conduct controlled evidence review. No publication or new implementation performed by this adoption document.

## Repository identity update
On 2026-12-21 the owner-requested GitHub repository rename from `geocamera.` to `MQSIO` was completed. Main remained `568805b2adccefe3404a7686b08b077609428bd2`; the existing branches and governance adoption were verified under the new name. Existing application origin/hosting and storage identifiers were not changed; hosting integration and local clone remotes require separate validation. No release approved.
