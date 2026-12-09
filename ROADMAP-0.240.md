# Roadmap 0.231–0.240
Baseline 0.230 (published #67); latest visual fixes require passing CI. Each milestone is a plan, not a completion claim.

| Version | Focus | Deliverables |
|---|---|---|
| 0.231 | Remember login | Native HTTPS credential vault, temporary LAN session, explicit opt-in and forget controls; no plaintext fallback |
| 0.232 | Connection Center | Saved installation selection, restore last non-secret connection profile, one-tap identity recheck, account change and per-profile credential removal |
| 0.233 | Session reliability | Foreground reconnect with bounded retry only after explicit user action, clear expiry/rejection, no fallback to insecure transport; real device fixtures |
| 0.234 | Studio UX 4 | Mobile spacing, consistent dark/light contrast, wide dashboard, screenshot and focus QA |
| 0.235 | Live Monitor | Channel presets per verified identity, cursor and pause improvements, bounded sampling and threshold review |
| 0.236 | Energy Center | Counter coverage, source-isolated archive, period comparison and export; no inferred daily totals |
| 0.237 | Hardware & communication | Validated log formats and time zone evidence, Extension/Tree/Air/Modbus capabilities only from documented read-only sources |
| 0.238 | Service Center | Job detail, source-linked reports, local backup/export of non-secret records and safe migration |
| 0.239 | Security & localization | Keystore lifecycle, rejection/target/network change tests, native bridge review, translation coverage, dependency and permissions audit |
| 0.240 | Integrated release | CI unit/browser/native checks, physical test matrix where available, verified APK and SHA-256, previews and changelog |

Release gates: real Gen.1/Gen.2 and firmware validation, physical Android/TV, credential lifecycle and independent security review remain open; no production signing or billing claim. No automatic repairs or control commands. Never put secrets in repo, logs, UI exports or backup. No automatic insecure fallback.
