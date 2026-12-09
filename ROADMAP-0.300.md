# LOXONE DIAGNOSTIC — Roadmap 0.251–0.300

Status: PLANNED. Verified baseline: 0.250.0-alpha, build #74, commit 9f62b4d53729b28aaef6453f3739c517663868b8. Build and prerelease publication succeeded. This document proposes ten five-version development blocks, not fifty completed releases.

## Goal
An independent, coherent Android diagnostic and field-service console with excellent mobile/tablet/TV UX, reliable connection reuse, source-aware diagnostics and durable local records. Existing diagnostic-only/read-only policy remains unchanged. No actuator commands, configuration/firmware writes, automatic repair, unauthorized network access, insecure TLS fallback, or external upload of customer data.

## Milestones
### 0.251–0.255 — Smart Connect 2.0
- Remember last profile and verified server identity; allow explicit opt-in foreground auto-connect to that profile after app launch, with visible cancel/disconnect. Default off.
- One active connection at a time; authenticated HTTPS/WSS credential reuse with Android Keystore; per-target forget/account change and clear authentication failure states.
- Bounded reconnect only during a user-authorized foreground session, same endpoint and verified identity; exponential backoff and maximum 3 attempts; stop on authentication rejection, identity mismatch, certificate error, user stop or background transition.
- Keep existing temporary LAN HTTP cache (no persisted plaintext HTTP password). Investigate authenticated encrypted alternatives for legacy Gen.1 before implementing durable LAN credential reuse; do not treat a serial alone as authenticated identity.
- Connection history with duration, status and source, not secrets. Test expiry, app restart, wrong password, changed network and server, and explicit cancel.
- Review existing vault lifecycle and access scope; do not claim independent security certification.

### 0.256–0.260 — STUDIO UX 5 / System Center
- Rework dashboard information hierarchy: saved installation and connection state first; compact real CPU/heap/latency instruments; fault/unknown counts, last scan and source/time, quick actions and customizable tools.
- Responsive tablet split-pane and TV layout, focus visibility, 44px touch targets, accessible typography, reduced motion and coherent dark/light theme.
- Separate active, stale, unavailable and synthetic demo states; no fake readings, animated graphs only when meaningful.
- Add a searchable module command center and navigation back stack; preserve favorites and existing modules.
- Actual generated UI screenshot fixtures and geometry/contrast checks at 320/390/430/768/1024/1280/1920 CSS px; physical Android and D-pad testing required for device claims.

### 0.261–0.265 — Network & Hardware Doctor
- Interactive logical topology with Miniserver, verified Extensions, source, status, timestamps and firmware metadata where provided.
- Capability matrix by verified firmware/device generation; distinguish direct measurements, imported evidence and unsupported endpoints.
- Network measurement history: API latency, failed requests, reconnect events and availability during authorized foreground sessions.
- Tree/Air/Link/Modbus inventory, signal, bus and firmware data only if documented and validated by actual device fixtures or recognized export formats. No fabricated topology, signal values or live status from historical logs.
- Log comparison with protocol/severity/time filters, source line references, valid timestamp parsing and explicit unknown timestamps.
- No uncontrolled discovery, additional polling or hardware access outside the existing authorized scope.

### 0.266–0.270 — Live Monitor PRO 2
- Expand from six to up to twelve selectable channels after performance testing; cap buffers and render only visible charts; preserve six-channel presets and migrate safely.
- Independent units/scales and shared time axis; compare same-unit data on optional common chart, cursor, zoom, pause, min/max/mean and sample timestamps.
- Persist named per-device channel/threshold presets, source revalidation, threshold duration/debounce/hysteresis; alerts are user-defined conditions, not confirmed faults.
- Explicit foreground recording to bounded local history; CSV/JSON exports with source and session metadata, stop/clear controls.
- No background monitoring by default; no interpolated missing samples. Review memory growth, disconnect and stale-data behavior.

### 0.271–0.275 — Energy Center PRO 3
- More polished animated actual flow visualization and a clear energy mapping wizard with unit, sign, source and boundary validation.
- Daily/weekly/monthly observed-counter coverage and same-source period comparison; show missing days and time-of-reading context.
- Optional local capture of explicitly mapped readings while authorized foreground session is active, with bounded retention.
- Verified full-day totals only if source semantics and complete reset/boundary evidence justify them; no extrapolated totals or summation of partial daily counters.
- Optional user-configurable buy/sell tariffs and indicative cost calculations only for validated energy quantities; distinguish power from energy, costs from savings.
- Huawei/Fronius and other templates only as verified/user-confirmed mapping guides, not claimed direct manufacturer integrations.
- Export selected dates and sources; never combine different installations silently.

### 0.276–0.280 — System Doctor / Smart Diagnostics
- Evidence-based local rule engine for correlated CPU, heap ratio, response time, connectivity, log indications and storage observations.
- Prioritize findings; show rule, evidence source/time, confidence/limitations, recommended manual checks and links to relevant modules.
- Distinguish reported faults from heuristic suspicion and missing data; no arbitrary health score or medical-style certainty.
- SD occupancy trend and explicit manufacturer wear/status evidence only; never infer remaining lifespan from usage percentage.
- Compare before/after same-device scans and flag persistent or recurring reported faults.
- No automatic repair. Optional future AI analysis must be explicitly opt-in, redacted and separately reviewed; local rules are the default.

### 0.281–0.285 — Project Doctor & Compatibility Lab
- Improve bounded LoxAPP3 visualization export audit: invalid references, shared states, repeated names, structure and changes by room/type/category.
- Searchable large-project inventory, paging, grouping, filters and privacy-preserving exports.
- Compare configuration snapshots and display added/removed/changed objects with specific changed fields; never claim full project equivalence from a visualization export.
- Develop compatibility fixtures for Gen.1/Gen.2 and actual firmware versions; record unsupported features and data semantics.
- Investigate proprietary .Loxone/TechReport formats; implement parsers only after format evidence and safe test fixtures, no arbitrary execution of imports.

### 0.286–0.290 — Service Center & Data Portability
- Better installation/job organization, technician checklist templates, before/after references, manual notes, report history and printable professional PDF.
- Selected local-record backup and validated restore: schema/version/size checks, preview/dry-run, explicit merge/replace, duplicate handling, cross-device identity checks, rollback on failure. Never import/export credential vault, tokens, private keys or pairings.
- Optional user-defined report branding and service signature field; distinguish manual confirmations from verified diagnostic outcomes.
- Retention/deletion controls, record counts and explicit sensitive-data warnings; aggregate-only support exports.
- No silent migration or loss of existing local data. Real-device upgrade and restore tests are release gates.

### 0.291–0.295 — Security, Stability & Commercial Preparation
- Native bridge and endpoint allowlist review, TLS and credential lifecycle tests, data-flow review, dependency/license inventory, vulnerability scanning and remediation.
- Plan stable app signing via user-controlled secure signing infrastructure. Never commit signing keys/passwords or silently replace the existing debug signing identity. Document migration and export before uninstall if needed.
- Memory/performance benchmarks and long-session foreground tests; graceful failure without secrets in logs.
- Complete SK/CS/EN/DE for UI, errors, empty states and report labels; explicitly disclose any diagnostic text not translated.
- Draft FREE/PRO feature boundaries, onboarding, store description, privacy policy and independent/unofficial branding. No live billing, Play publication or production certification without separate approval and requirements.

### 0.296–0.300 — Professional Alpha / Beta Candidate gate
- Integrate validated features; fix blockers, regressions and visual defects rather than padding build numbers.
- Version code 300, versionName 0.300.0-alpha; actual APK, versioned offline HTML, changelog, SHA-256, release notes, screenshots and known limitations.
- Automated Java/JS/native/browser regressions and actual UI snapshots; verify generated assets correspond to the same commit.
- Physical device/firmware compatibility matrix, actual Android/TV focus, credential persistence/rejection, backup restore, report printing and prolonged session tests where hardware is available.
- Independent security review and stable release signing remain separate acceptance gates. Only call 0.300 a beta candidate if those gates and physical tests are satisfied. Otherwise publish as Alpha with unresolved items explicitly listed.

## Implementation order and release acceptance
P0: credential safety and stable connection lifecycle, data isolation, non-destructive backup/restore, regression protection. P1: mobile/tablet/TV visual quality, usable live monitoring, actual evidence-based diagnosis. P2: expanded analytics, service experience and commercial preparation.
- Preserve all working 0.250 modules, local records and diagnostic-only network behavior.
- Do not invent diagnostic values, supported endpoints, hardware compatibility or claims of security.
- Unit tests for pure logic and negative cases; native integration tests where available; browser tests for user workflows, focus, layout, and no uncaught errors.
- Check every published release asset and its source commit. Document failed or unverified builds.
- No background work is implied by this roadmap; implementation is separate.
