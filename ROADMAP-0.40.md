# LOXONE DIAGNOSTIC — roadmap 0.31 to 0.40

Planning milestone: 2026-12-08. Baseline 0.30.0-alpha, commit 12c0eb19efec4099bcffb69f49de3917061ef09a, Actions run 48133184499 completed successfully. This roadmap is a plan, not an assertion that the listed features already work.

## Product direction
Independent read-only smart-home service tool for owners and installers. Real diagnostics first; a premium, animated, accessible interface second; monetization only after evidence of reliability. Preserve current working LAN functionality, offline import, history, reports and Android TV layout. No automatic changes to program, outputs, firmware or router. No competing Modbus TCP connection to Huawei. No private customer data in source or tests.

## 0.31 — Connection & authentication foundation
- Refactor transport/session management out of MainActivity; explicit state machine: disconnected, resolving, verifying, authenticating, connected, error, closed.
- Check Gen.1 vs Gen.2 and firmware capabilities from verified API responses; LAN/Cloud DNS/HTTPS/VPN are distinct transports.
- Implement/verify documented token authentication and key exchange with synthetic protocol fixtures. Certificate-chain and destination verification; no TLS downgrade or certificate trust bypass. Gen.1 experimental cipher remains opt-in, not equivalent to TLS; recommend VPN.
- Credentials ephemeral; scoped tokens, explicit logout/cleanup, bounded requests, lifecycle and retry backoff. No token, password or serial in diagnostic logs.
- Gate: tests for wrong credentials, wrong device, invalid certificates, cancellation, expired token, unsupported transport and rejected redirect; hardware authentication matrix remains mandatory.

## 0.32 — LIVE DATA ENGINE
- Native authenticated WebSocket client following official protocol, fixed read-only command policy and binary header/payload decoder. Reuse 0.23 decoder behavior with fixtures; verify endian, lengths, fragmented/combined messages, non-finite values and malformed frames.
- Match state UUIDs to configuration and expose timestamps, provenance and freshness; unknown/stale/disconnected values distinct from zero.
- Foreground-first lifecycle, stop/reconnect, bounded event queue, coalesced UI updates, no actuator commands.
- Gate: synthetic server integration plus actual Gen.1/Gen.2 test when available. If hardware authentication fails, keep transport experimental and preserve one-shot sensor query; never label simulated data as live.

## 0.33 — ENERGY DOCTOR LIVE
- Map PV generation, household load, grid import/export, battery power, SOC and daily energy counters from available Loxone state definitions.
- Explicit user confirmation of mapping, unit (W/kW/kWh/%), sign, measurement boundary and duplicate UUIDs; do not treat DC and AC powers as directly interchangeable.
- Animated directional energy flow, battery visualization and histories with timestamp freshness.
- Huawei SUN2000 integration through existing Loxone states only; no extra Modbus session. Compare telemetry with known-good reference at same time. Detect inconsistent balance as review, not confirmed inverter fault.
- Gate: fixture tests for charging/discharging/import/export/night/zero/missing/stale/duplicates; hardware verification of actual values and units.

## 0.34 — SYSTEM STATUS & DEVICE DOCTOR
- Consume available documented System Status and device status data. Separate Extensions, Link, Tree, Air and Modbus evidence with time and source. Import official Config device details/TechReport where API does not expose a field.
- Show confirmed offline/online, updating, unsupported/unknown, and logged historical indicators separately. Signal/battery values only if documented and present.
- Categorize manufacturer messages and prioritize actual faults; no generic green health score from incomplete coverage.
- Gate: known status fixture examples, unknown and duplicate tests, physical comparison with Config Device Status; no reboots, writes or updates.

## 0.35 — SD CARD & STORAGE DOCTOR
- Retrieve documented existing SD diagnostic results/status or import them if not readable. Parse usage, write load, read/write errors and wear where genuinely supplied and supported.
- Track trends and explain backup/check/replacement recommendations. Capacity is not wear; no remaining-life estimate from capacity alone. Do not trigger SD quality test automatically.
- Gate: dated reports, unknown units, incomplete and contradictory responses, explicit source and warning severity; verify against real Miniserver output.

## 0.36 — PREMIUM UX
- Dashboard: selected-device identity, connection and freshness bar, actual check coverage, live gauges, animated energy flow, fault timeline, quick actions.
- Cohesive design system: typography, spacing, vector icons, dark theme and optional light theme, restrained animations, skeleton/loading/empty/error states.
- Simplify navigation, clear distinction between live and archived data. Phone/tablet/TV responsive layouts, D-pad focus, contrast and reduced motion.
- Gate: browser interaction and layout tests at mobile/desktop sizes, Android phone/tablet/TV visual checks, no overlap or nonfunctional controls. Do not ship static mockups as implemented UI.

## 0.37 — LOCALIZATION
- Full string catalog SK/CS/EN/DE; UI labels, native Android dialogs, error messages, tooltips and report templates. Locale-aware dates, decimals and units; preserve device names and original raw diagnostic values.
- Persist language preference locally, default to supported system language, fallback to SK or EN. No automatic translation of device identifiers.
- Gate: key parity checks, long German text layout, language switching and report tests. Missing translations visibly tracked.

## 0.38 — PROJECT & SERVICE PRO
- Extend structure audit, configuration comparisons, duplicate/shared state detection, changes timeline and evidence-based recommendations.
- Explore supported .Loxone/TechReport formats with sanitized fixtures; no claim of full-project parsing before verified format support.
- Professional service protocol: metadata, source/time/device identity, fault severity, suggested actions, measurement charts, PDF/JSON/CSV as appropriate, explicit data sharing.
- Gate: known mismatched devices blocked from combined report; print/PDF on physical Android, demo data marked, no credentials or private raw config in exported defaults.

## 0.39 — PRODUCT & SECURITY READINESS
- Threat model and independent review for bridge, remote address handling, protocol cryptography, tokens, storage and data export. Fix known issues, run dependency/security checks, release build tests and performance profiling.
- Draft Free/PRO entitlement architecture and feature matrix. Prefer one-time unlock hypothesis initially; no charge or payment feature activation without Play Console setup and explicit product decisions.
- Prepare original branding/trademark review, privacy notice, data safety answers, permissions, support contact, AAB signing/release strategy and test-track billing scenarios. Do not embed signing keys or secrets.
- Gate: production features gated by verified capabilities; no payment collection in alpha. Real purchase/restore/revocation tests only when Play Console configured with license testers.

## 0.40 — BETA CANDIDATE GATE
- Integrate 0.31–0.39; regression tests, clean install/upgrade, offline/reconnection, invalid credentials, network changes, memory and lifecycle, Android phone/tablet/TV.
- Test matrix: Gen.1 (including firmware 15.3 where available), Gen.2, LAN, HTTPS/WSS, VPN, Cloud DNS; remote Gen.1 experimental unless independently reviewed and physically confirmed.
- Validate one real local scan, one real live state, documented energy mapping, device status, history and service report end-to-end where hardware allows.
- Publish internal testing package and known-issues list; beta candidate only if gate met. Do not call it production-ready if live transport or security validation is missing. No production paid distribution until remaining BETA-CHECKLIST gates are satisfied.

## Definition of done for every version
1. Separate commit and version bump; preserve previous build.
2. Unit/fixture tests for new logic, browser smoke tests and Android build; verify Actions conclusion and artifact link.
3. Label supported, experimental, manual/imported, stale, unavailable and unknown sources explicitly.
4. No silent fallbacks to insecure public login, no private data committed, no device actuation. Check battery/traffic impact.
5. Record what was actually tested on hardware vs simulated, and unresolved blockers.

## Reference documents
- https://www.loxone.com/enen/kb/api/
- https://www.loxone.com/enen/kb/web-services/
- https://www.loxone.com/enen/kb/systemstatus/
- https://www.loxone.com/enen/kb/sd-card-diagnostics-2/
- https://www.loxone.com/enen/kb/miniserver-gen-1/
- https://developer.android.com/google/play/billing/test

Version numbers are milestones, not evidence of production readiness. If a feature cannot be verified, explicitly defer it rather than shipping a fake or unsafe implementation.
