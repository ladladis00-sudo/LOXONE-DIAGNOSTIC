# 0.230 Alpha — implementation checkpoint
Integrated implementation of the roadmap, not a production or paid release.

| Stage | Implemented | Remaining validation / limitations |
|---|---|---|
| 0.221 | Source/scan coverage strip, dashboard historical sparklines, adaptive 6-channel layout | Physical mobile/tablet/TV visual and focus tests |
| 0.222 | Extension counts and details, separate historical protocol evidence | Physical Tree/Air/Link/Modbus enumeration and signal metrics not implemented without verified source |
| 0.223 | Six channels, common time window, independent scales, CSV/JSON export, stale/out-of-order filtering | Physical WSS compatibility and prolonged use |
| 0.224 | Source-bound selected-period export, paired observed production/consumption, missing-day counts, Huawei/Fronius mapping guidance | Manual source confirmation; no direct vendor integration or inferred daily totals |
| 0.225 | ISO timestamped log timeline, unparsed-time records, compare two summaries, line references | More real vendor timestamp formats require fixtures |
| 0.226 | SD occupancy change, CPU/heap/latency comparison, historical evidence | No physical wear estimate or RAM inference |
| 0.227 | Size/depth/object caps, unsafe-key rejection, reference/shared-state findings, paginated inventory and count-only export | Full proprietary parser, additional field-level diff metadata and large real project benchmarking remain open |
| 0.228 | Native local job detail, manual checklist, optional verified scan links, before/after references, manual findings and export, report handoff | Real upgrade/migration, physical PDF and storage tests |
| 0.229 | Live batch validation, clear focus on session reset, new control translations, existing private storage and explicit reconnect | Full translations, independent security audit, dependency review and real-device validation not completed |
| 0.230 | Versioned APK/HTML, CI, previews and SHA-256 prerelease workflow | Actual release confirmed only after CI passes |

Existing read-only Miniserver operations unchanged. No cloud uploads, background reconnect, automatic repair, production signing or billing. Debug keys may vary. Do not uninstall old version without exporting local records. The planned roadmap remains in ROADMAP-0.230.md.

Visual QA after build #67: actual preview review revealed poor contrast on several light-theme buttons and an incorrectly captured live-monitor scene. This revision explicitly fixes light-theme controls, compacts the phone dashboard, moves optional history below tool cards, and validates active modules in isolated preview fixtures. Shared-state detection now also covers separate objects with the same name.

Wide-layout visual QA: actual tablet and TV previews showed empty grid cells. Explicit dashboard grid rows now keep the Miniserver and telemetry panels side by side, with a browser geometry assertion at wide viewports.

Follow-up visual QA: light mode explicitly sets native web color-scheme and fixed control colors, then removes overrides in dark mode. Browser test measures a 4.5:1 text/background contrast ratio rather than comparing one exact serialized RGB string.
