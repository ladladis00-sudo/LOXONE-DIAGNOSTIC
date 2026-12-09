# LOXONE DIAGNOSTIC — product roadmap 0.310 to 1.0

Baseline: 0.300 Alpha, commit 00a6ac42098a535081d2802be7b1794c113427a7. This plan supersedes broad feature-count roadmaps; versions are milestones, not dates or claims of implementation. Product is independent and unofficial, read-only by design.

## Product promise
Answer within one workflow: what happened, when, what evidence supports possible causes, what safe check to perform next, and whether the problem recurred. Homeowner mode emphasizes symptoms and plain language; technician mode exposes sources, timelines and exports. Do not copy Loxone Config or Exosphere.

## Phase A — reliable diagnostic foundation
| Version | Deliverable | Acceptance gate |
|---|---|---|
| 0.310 | Connection Doctor: discovery, saved profiles, secure reconnect with bounded backoff, permission/route/identity errors, Gen1/Gen2 capability matrix | Wrong credentials, unsupported endpoint, network loss and wrong target distinguishable; no public HTTP Basic or TLS bypass; remembered secrets protected by Android Keystore and opt-in |
| 0.320 | Unified evidence store: typed observation, source, timestamp, identity, freshness, permission and coverage; migrate existing local history | No cross-installation or stale evidence as live; unknown never healthy/offline |
| 0.330 | Incident engine: deduplicated episodes, recurrence, time correlation, ranked hypotheses, contradictory evidence | Fixture tests for simultaneous faults, missing data and false causation; no made-up certainty |
| 0.340 | Symptom-guided workflows for lights, shading, heating, ventilation, intermittent availability, energy and offline device | Each path ends in a safe check, relevant evidence or explicit data limitation; no control commands |
| 0.350 | Persistent local Black Box and bounded user-started monitoring; gap-aware timeline and retention | Android foreground service where allowed, visible notification, stop control, battery/network testing; no promise of monitoring after OS kills app |
| 0.360 | Tree/Air/Link/Extension diagnostic adapters and topology from validated reports only | Per firmware field provenance; unsupported values remain unknown; physical signal/voltage/cable faults never asserted without evidence |
| 0.370 | SD/performance doctor and log normalization, baseline and trend comparison | No estimated SD lifetime, arbitrary OEM thresholds or automatic stress tests |
| 0.380 | Modbus, network and energy correlation using permitted existing telemetry; freshness and unit/sign checks | No competing active Modbus bus polling or invented daily totals |
| 0.390 | Homeowner/technician UX, accessible mobile/tablet/TV, full SK/CS/EN/DE critical workflows | No clipped screens, clear focus navigation, source and uncertainty visible; demo separated from real data |
| 0.400 | Hardware validation alpha checkpoint | Gen1 and Gen2 tested where available, build/test matrix, known issues and capability gaps published; no beta claim without gate |

## Phase B — field service value
- 0.450: import supported LoxApp3.json, def.log and TechReport samples; optional local .Loxone parser only for validated documented or tested formats. Structural diff with no inference of physical wiring from visualization alone.
- 0.500: Service Case: installation-scoped incidents, before/after scan, checklist, attachments, redacted PDF/CSV/JSON, handoff to technician, confirm whether evidence recovered. No autonomous repairs.
- 0.550: long-term monitoring architecture: optional local always-on Android TV or separate local agent, after proof of feasibility; persistent store, explicit opt-in, sampling budget, gap/restart recovery. Remote alerting only after secure design and consent.
- 0.600: maintenance insights based on observed trends and configurable thresholds, notification deduplication and clear source/freshness.
- 0.650: installation portfolio, role-appropriate views, per-site isolation and encrypted local backup/export of app-owned data (not Miniserver restore).
- 0.700: closed beta only after real hardware, representative fault cases, credential and privacy/security review, accessibility and performance gates.
- 0.800: field feedback, regression fixtures from sanitized samples, compatibility matrix, polish; measure time-to-evidence and false positives.
- 0.900: release candidate; independent security review, legal/trademark/privacy and Play Data Safety, production signing, billing if validated, crash and migration tests.
- 1.0: production only once core scenarios pass in real installations, no unresolved high-severity security defects, support process and rollback/recovery documented.

## Scenario acceptance
1. Whole home appears offline: distinguish reachable LAN, Miniserver endpoint, auth and remote path; never equate a timeout to a power outage.
2. Multiple devices fail: show event sequence and verified common parent if available; suggest supply/bus check by qualified person, not a confirmed cause.
3. Intermittent device: show first/last observation, recurrence and gaps; compare against baseline.
4. Heating/lighting/shading: guide state and dependency checks based on exposed values; no movement or safety override.
5. PV/Modbus: correlate missing or stale telemetry with logs; do not claim inverter fault solely from no data.
6. SD/performance: show vendor-reported warnings and observed trends; no automatic SD test/reboot.
7. Technician handoff: redacted case with evidence, timestamps, coverage and unresolved hypotheses; before/after compare.

## Definition of done and pilot
All automated suites pass; real device tests are separately reported; unavailable checks explicitly labeled. Target (not measured): time to useful evidence under 2 minutes for typical reachable installation, at least 30 representative sanitized fault scenarios, compare false positives and time saved against normal workflow. Test Gen1/Gen2, LAN/HTTPS/VPN, wrong credentials, intermittent Wi-Fi, app restart, missing/old data and Android TV focus. Do not ship public legacy encryption before independent review. No actuator, reboot, firmware, configuration write, SD test or safety bypass. Never send raw customer data to cloud by default.

## Commercial validation
Free basic scan and guided checks; PRO local history, alerts and advanced comparisons; SERVICE portfolio and service case workflow. Earlier price proposal is unvalidated; no billing until field tests prove value. No subscription for features without ongoing value.

## References
https://www.loxone.com/enen/kb/api/
https://www.loxone.com/enen/kb/web-services/
https://www.loxone.com/enen/kb/systemstatus/
https://www.loxone.com/enen/kb/miniserver/
https://exo.loxone.com/docs/miniserver/quick-actions
