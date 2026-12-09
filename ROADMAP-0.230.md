# LOXONE DIAGNOSTIC — Roadmap 0.221–0.230

Status: PLANNED. Baseline: 0.220.0-alpha, successful build #63, commit 97bbc55c0b41bbde2051e5608a07ac79dac5526f. Preserve all working features and the accepted Studio visual direction. The numbered milestones describe planned deliverables, not already implemented features.

## Product goal
A coherent field-service diagnostic console for Android phones, tablets and Android TV, with trustworthy local evidence, efficient live monitoring and practical service documentation. Keep the existing read-only network policy, no actuator commands, no automatic repair, no firmware/configuration writes, no external customer-data uploads.

## Milestones

| Version | Scope | Deliverables and acceptance |
|---|---|---|
| 0.221 | Studio UX 3 | Compact mobile header, clear scan status and source/time, adaptive landscape/tablet/TV layout, consistent icons, empty/loading/error states, touch and D-pad focus. Preserve user favorites and all 16 existing destinations. No overlap or horizontal page overflow at 320/390/430/768/1280/1920 px. |
| 0.222 | Network & Hardware Center | Unified logical Miniserver/Extension inventory, counts and interactive details with explicit source and status; separate Tree/Air/Link/Modbus historical evidence from physical device enumeration. Support only documented, verified read-only data or validated imports. Unknown is never offline; no fabricated bus topology or signal levels. |
| 0.223 | Live Monitor Pro | Up to six independently scaled, selectable numeric channels, bounded buffers, consistent time axes, stable cursor, CSV/JSON export, pause/clear and session freshness indicators. Use existing authenticated WSS only; no extra polling or background connection. Tests cover gaps, invalid values, duplicate timestamps, disconnect and source changes. |
| 0.224 | Energy Analytics | Source-bound daily-counter archive charts, comparison of observed production/consumption by day and selected installation, coverage/missing-day indicators, export selected source/range, safe mapping revalidation, SOC and sign consistency. Do not sum partial daily readings into claimed full-day totals or interpolate missing days. Vendor profiles are templates requiring user-confirmed mapping. |
| 0.225 | Communication Doctor Pro | Filtered protocol/issue dashboard, timeline only for explicitly parsed and valid timestamps, separate unparsed-time records, compare two manually imported log summaries, line references and documented next steps. Raw logs remain local/in-memory and excluded from summary exports. Counts are text indications, not unique incidents or confirmed live faults. |
| 0.226 | SD & Performance Doctor | Capacity trend and change between explicitly labeled observations, historical write-wear evidence, latest-versus-previous CPU/heap/latency comparison with measurement context. Different installation/card labels must not mix. No automatic SD test, no wear/lifetime prediction from capacity, no reinterpretation of heap ratio as RAM usage without verified semantics. |
| 0.227 | Project Doctor Pro | Extend visualization export audit with room/category reference integrity, duplicate state IDs, changes by field/type/room where available, paginated/filterable inventory and privacy-aware export. Bound import size, traversal depth, object count and recursion; test malformed/oversized input and adversarial strings. Full proprietary .Loxone/TechReport parsing remains gated on verified format fixtures. |
| 0.228 | Service Center Pro | Job detail view, optional link to a verified installation identifier, manual checklist saved per job, findings and before/after references, printable service report with source/time, local deletion and explicit export. Backward-compatible migration from existing job records; unknown identity is labeled; avoid automatic merging across devices; no credentials in records. |
| 0.229 | Reliability & Localization | Review session lifecycle, stale data and busy-state gates; keep explicit credential prompt for reconnect; review native bridge, storage validation, dependency versions, export redaction and privacy controls. Expand SK/CS/EN/DE for new controls and error messages; disclose any untranslated diagnostics. Real-device and independent security validation remain separate gates. |
| 0.230 | Integrated Alpha release | Integrate previous milestones, automated JS/Java/browser regression tests, screenshot review and release artifact verification. Generate actual previews for dashboard, topology, live monitor, energy, log, service report and light/tablet/TV layouts. Build versionCode 230, versionName 0.230.0-alpha, versioned offline HTML, changelog, SHA-256 and direct APK GitHub prerelease only after CI passes. |

## Development rules
- Preserve 0.220 baseline and avoid silently dropping working modules.
- Each milestone has functional tests and UI checks; use commits describing real changes, not empty version bumps.
- Demo fixtures are explicitly synthetic and must not become real diagnostics or stored customer records.
- Unknown, unsupported, protected, stale and reported fault are distinct states. Retain source and timestamps; do not generate arbitrary health scores.
- Prefer local assets, accessible contrast, reduced motion and responsive layouts. Inspect generated previews rather than treating passing compilation as graphic approval.
- Minimize unnecessary network activity; do not introduce new Miniserver endpoints until vendor documentation and appropriate tests support them.
- No production credentials, signing keys or actual site exports in Git.

## 0.230 release acceptance
1. All required modules remain accessible in mobile, tablet and TV-sized layouts; regression scenarios pass with no uncaught browser errors.
2. Live channels, charts, archive filters, report creation, comparison invalidation, job migration and category deletion have representative automated tests.
3. Separate synthetic fixtures from physical observations; test offline, wrong/missing access, stale states, changed target and malformed imports.
4. Generated APK and actual UI previews correspond to the same successful commit; check direct download asset and SHA-256 file in Releases.
5. Label 0.230 as an internal Alpha until hardware/firmware, Gen.1/Gen.2, actual Android TV focus, real vendor data, independent security review and production signing are validated. Billing and production distribution remain outside this milestone.

Documentation only: this roadmap does not change runtime code or the existing 0.220 release.
