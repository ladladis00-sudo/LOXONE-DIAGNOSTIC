# 0.300 Alpha — diagnostic-first product checkpoint
Based on the revised product concept following 0.250: make the app answer what is reported, what may explain it, and what to check.

Implemented in this milestone:
- Three prominent home actions: FULL SYSTEM SCAN, FIND MY PROBLEM, BLACK BOX; saved connection first, telemetry and existing tools retained.
- One-tap selected installation scan. Local API scan includes available Extensions and visualization audit and chains a bounded, identity-checked system log request. Cached LAN login reused when applicable; if protected or unavailable, clearly offer another login/manual steps. Remote scans are limited to existing verified remote read-only API paths.
- Local Smart Diagnostic Engine: current reported faults, suspicions, historical evidence and unknowns separated; exact source identity/time checks; symptom-specific guided next actions; recurring faults, performance correlation, energy balance and timestamped Modbus/PV-event correlation only with appropriate evidence; no invented causes or health scores.
- Black Box: opt-in 300 local events (scan, log, WSS start/stop/error, bounded availability checks), per-device/type filter, latency stats, JSON export/deletion. Explicit LAN watch, up to 20 checks at 30-second intervals, foreground only, stops on network/identity change, app pause or user stop. Unanswered request is not proof of outage or its duration.
- Smart diagnostic findings can be exported independently or inserted as a dedicated service report section (PDF via existing print path, CSV/JSON). Aggregate export only counts. Existing audit, SD, energy, Live Monitor, connection and service tools retained.
- Informational FREE 0 EUR / PRO 19.99 EUR once / SERVICE 49.99 EUR yearly proposal, all tools unlocked in Alpha; no purchase, billing or licensing.
- Native identity-scoped log and monitor evidence, additional regression tests and preview fixtures.

Not completed / release gates: continuous background Black Box or long-term recording, actual physical Tree/Air/Link/Modbus inventory/signal diagnostics without validated sources, full proprietary format parsing, verified Gen.1/Gen.2 and firmware compatibility, true day totals without complete source evidence, automatic reconnect, backup restore, 12-channel live monitor, complete translations, independent security audit, production signing, billing and store distribution. This implements the revised diagnostic-first product direction, not every item of the earlier broad 0.300 roadmap. Debug APK only. No write/control commands. Real-device tests required.
