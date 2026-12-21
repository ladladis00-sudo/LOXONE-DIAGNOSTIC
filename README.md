# LOXONE DIAGNOSTIC — 1.0 RC94 (test checkpoint)

Independent, unofficial, read-only diagnostic tool for Loxone Miniserver. Android and Android TV alpha, Slovak UI.

RC93 adds a compact home and direct searchable device workspace, combines both status sources instead of stopping at the first list, and separates PLC enumeration from reported hardware state. Local Config XML import lists supported configured modules/Air/1-Wire definitions without inventing online state. See [inventory behavior, evidence and remaining field checks](DEVICE-INVENTORY.md).

RC94 adds an independently implemented Quido input-recovery script and a mobile tool that explains its acknowledgement, settings, input and decoder-write stages. The app reads bounded numeric telemetry from logs or explicitly selected text UDP reception; it never deploys PLC code. See [Quido recovery, installation and field acceptance](QUIDO-RECOVERY.md).

## Testing
Open the Actions tab, select the latest successful Android build, download the debug APK artifact and extract it. Install only on your own test device. Android Studio: Gradle 8.9, JDK 17, SDK 35. Minimum Android 8.

Connect to the same Wi-Fi/Ethernet as your Miniserver. Select discovery. UDP discovery (7070/7071) and bounded private LAN IPv4 HTTP fallback on port 80 identify a server using its API version and serial. Discovery sends no passwords; optional HTTP Basic diagnostic login is unencrypted and must only be used on a trusted LAN. Only fixed diagnostic endpoints are read. Unsupported, auth-required and unverified checks are distinguished from HTTP service errors. A service error is not proof of hardware failure. Gen 1 and Gen 2 compatibility needs real-device validation. HTTPS-only installations, isolated Wi-Fi and VLANs may require a future adapter.

Import LoxAPP3.json locally for structural audit and compare exports. The offline HTML app is also available in the repository. Findings are candidates for review, not confirmed faults. Exported reports contain room/device names; share carefully. Never commit actual project exports, passwords or credentials.

## Next
Encrypted authentication, live states, SD/Extensions/Tree/Air/Modbus diagnosis, full .Loxone parser and optional black-box monitoring. No write commands, reboots or firmware changes. No cloud uploads.

## Development
Edit template.html and audit.js; run python3 build_web.py. Run node --test tests/audit.test.js and bash tests/test_java.sh. Build with gradle :app:assembleDebug. Debug signing only. TV navigation requires real device testing.

### Mobile home and incident capture

RC92 corrects KNX/EIB assessment using explicit, per-installation usage context and preserves the original offline observation. It removes generic Link advice and placeholder firmware from the finding. Check rows show actual measurements with their meaning; a successful read does not imply healthy hardware. See [KNX assessment and limits](KNX-ASSESSMENT.md).

RC91 replaces the competing owner/expert homes with one owner workspace and four stable destinations: **Domov**, **Problém**, **História**, **Nástroje**. Findings name the reported device, explain what the observation establishes and offer a relevant next action. A high CPU sample is separate from a reported device fault; it never becomes a confirmed outage cause. Advanced readers have a searchable, purpose-labelled directory and a return path to the originating screen. Past-outage investigation follows time → log acquisition → evaluation. Unavailable live telemetry has a setup explanation and a single-reading alternative for Gen. 1. API observation and WSS session status are separate; measured scan latency is retained.

The default **Môj Loxone** home brings together the last verified observation, its age, a check using the existing scan/log workflow, and a direct **Práve niečo nefunguje** entry. Saved service records are available on the phone without loading current measurements into an older incident. Advanced tools remain available through **Pokročilé nástroje**.

Explicit capture retains only newly observed, matching-installation scan and log summaries. If connection is unavailable, the user can retain a separate symptom observation. Up to 12 bounded records are kept locally, with individual export and deletion. The records omit raw messages, addresses, names, credentials and installation identifiers; they do not archive the original log. Phone UTC and unzoned Miniserver log times remain separate. See [behavior and limits](MOBILE-OWNER-WORKSPACE.md).

### Input/output snapshot check

**Môj Loxone → Skúška tlačidla a signálu** brings the observation principle of Config LiveView to three explicit mobile readings: before, held and released. It uses the existing guarded I/O enumeration paths, requires a known input mapping and distinguishes changed, returned, unchanged and unverified values. Missing values or missed pulses never become a broken-button diagnosis. Exports contain aggregate results and receipt times, without channel names, identifiers or values. See [workflow, evidence and limits](SIGNAL-CHECK.md).

### Local Config comparison for 1-Wire

In **1-Wire Doctor → Inventár → Porovnať s uloženým projektom z Configu**, import a saved UTF-8 `.Loxone` XML file (up to 2 MiB) or paste its text. Configured devices and their input channels are counted separately; CRC-valid ROMs do not establish live hardware availability. A current diagnostic inventory and explicit same-installation confirmation are required for label comparison. The import is session-only and its export excludes names and identifiers. XML `Poll` values have no verified unit and are not converted to seconds. See [local findings](CONFIG-RESEARCH-REPORT.md) and [capability matrix](API-CAPABILITY-MATRIX.md). Android picker operation and live Config/hardware comparison still require device validation.

### Investigate a past outage

**Vyšetriť výpadok** examines a chosen period for unresponsive buttons/app control, restart text, PLC and communication clues. It separates events after a user power cycle, supports two alternative dates, and combines recorded sources only with matching identity and an explicit time offset. Local period bookmarks, a source-labelled timeline and redacted JSON handoff are included. Current readings do not establish a past cause, and API monitoring does not capture every physical input. See [workflow, source references and limits](OUTAGE-DIAGNOSTICS.md).

QuidoUDP maintenance, SPINEL frame/stream errors and actual Miniserver reboot messages are recognized separately. A nearby later reboot can be included by explicitly extending the investigation period; it never silently sets the manual intervention time or establishes an earlier cause.

Reference: https://www.loxone.com/enen/kb/api/ and https://www.loxone.com/enen/kb/web-services/ . Discovery packet details: https://github.com/sarnau/Inside-The-Loxone-Miniserver/blob/master/LoxoneMiniserverNetworking.md . Product name is provisional; not affiliated with Loxone.

## 0.3 Alpha
Read-only PLC state, additional counters and Extension status via /status. Optional native HTTP Basic prompt for trusted LAN only, credentials held for a single scan; only responds to Basic challenge, no redirects or cloud. HTTP is not encrypted. Token and HTTPS support pending. Device status is reported by the Miniserver, not a component-level diagnosis. Do not run SD tests, reboot or write commands automatically. Reference: https://www.loxone.com/enen/kb/web-services/ .

## 0.4 Alpha
Local Black Box: last 40 manual scans, per-device hash, compare comparable check states and clear history. No raw serial or credentials in history; names/diagnostic values may be sensitive. No continuous monitoring. SD Card Doctor interprets manually pasted usage and possible warning text, never triggers the SD test or deletes files. Firmware-specific data still requires physical validation. System endpoint list narrowed to documented read-only commands. References: https://www.loxone.com/enen/kb/sd-card-diagnostics-2/ and https://www.loxone.com/enen/kb/web-services/ .

## 0.5 Alpha
Communication Doctor: explicit read-only system log retrieval via documented /dev/fsget/log/def.log, or text file/paste import. 512 KiB / 20,000-line bound; no direct Modbus session, no raw log export, no continuous logging or configuration writes. Protocol-linked timeout, CRC, exception and offline indicators are historical text hints; not confirmed live faults. Output grouped with source line numbers and advice. Native login remains opt-in unencrypted HTTP Basic on trusted LAN; no credential storage. Reference: https://www.loxone.com/enen/kb/systemstatus/ and https://www.loxone.com/enen/kb/web-services/ .

## 0.6 Alpha
First real-device feedback: compact responsive layout, native Android window insets (system bars, display cutout, keyboard), scroll to scan results, grouped protected checks and clear login CTA, explicit configuration retrieval status, and authentication outcome reporting. No password sent without explicit consent and a Basic challenge; no credential storage. HTTP Basic remains unencrypted; token authentication and physical validation of protected endpoints pending. No configuration writes.

## 0.7 Alpha
Premium responsive UI with local vector icons, gradient panels, overview of latest scan, strict CPU and heap ratio parsing, PLC rate and response time, audit counts, and navigation to audit/history. Heap ratio is not interpreted as used/free or a health score until firmware semantics are verified. Prefer documented /data/status with /status fallback on 404. No additional write commands. Physical UI and status XML compatibility need validation. HTTP Basic remains unencrypted. No paid licensing enabled.

## 0.8 Alpha
Foreground resource monitor: user-initiated, 12 samples with at least 10 seconds between them, read-only CPU/heap/latency; per-sample identity and network verification; stop on pause, auth rejection, manual stop or network change. Credentials held only for the run, HTTP Basic remains unencrypted. Missing values are gaps, not zeros. Graphs, min/max/mean and JSON export. 85% CPU for three consecutive samples is an app heuristic, not a manufacturer fault threshold. Prefer /status for Extension list as documented. No cloud, no paid billing. Physical validation pending.

## 0.9 Alpha
Energy Doctor: structural inventory and existing audit findings, manual simultaneous AC-side energy balance with explicit grid/battery signs, numeric validation and JSON export. No direct Modbus session, no live telemetry, no hardware diagnosis from missing data. 0.15 kW / 10% tolerance is an app heuristic.

## 0.11 Alpha
Service report with explicit section selection, source and timestamps, JSON and Android print/PDF workflow. Includes latest scan, structural audit, finished resource sampling, log triage, manual energy balance and SD import. No raw config or raw logs embedded. Device names/diagnostic values may be sensitive; verify sources belong to the same installation before sharing. Print output needs real-device validation.

## 0.12 Alpha
Read-only Task Inspector (one user-selected index 0–127, six whitelisted properties, no arbitrary command path), independent task export, refined navigation and dashboard, improved XML status content negotiation and hierarchy checks, invalidation of stale service reports when starting another scan. Web service property support varies by firmware. No token authentication, direct live energy telemetry or paid billing yet. Test on hardware before commercial release. See https://www.loxone.com/enen/kb/web-services/ .

Browser integration checks: `python3 tests/browser_smoke.py` (Chrome/Chromium required). Exercises generated HTML, navigation, demo audit, manual energy balance, synthetic scan, report generation and task-result rendering. No LAN or customer data required. Android WebView and TV remote still need physical testing.

## 0.13 Alpha
Premium animated dashboard, four-column mobile module grid, separate remote access. Cloud DNS accepts legacy and new address or serial, queries official HTTPS resolver only, supports IPv4 CloudDNS TLS hostname and root-origin Loxone relay URL; no automatic redirects or certificate bypass. Gen. 1 direct public HTTP login blocked; use user-managed active VPN with private IPv4 route or a trusted HTTPS reverse proxy. HTTPS or VPN verified identity, explicit native login, bounded read-only basic diagnostic scan and separate JSON report. No credentials or real addresses stored. Remote support requires real-device testing; encrypted application-layer Loxone token protocol is not implemented. Reference https://www.loxone.com/enen/kb/dns-service/ and https://www.loxone.com/enen/kb/remote-connect/ .

0.13 polish: instrument-style CPU/heap gauges derived from valid responses; remote connection status card and VPN shortcut for unsupported Cloud DNS TLS; Cloud DNS requests transmit only the serial to the vendor service. No personal configuration embedded.

## 0.20 Alpha — experimental Gen.1 direct Cloud DNS
On a trusted local network, explicitly confirm and pin the Miniserver's RSA public key (at least 2048 bits) by serial. Public keys only stored locally. When Cloud DNS reports HTTP-only, use its public IPv4 target and pinned key for documented Loxone `fenc` RSA/AES-CBC application-layer commands. Validate encrypted identity first; short-lived JWT via encrypted getkey2/getjwt, encrypted read-only diagnostic commands, and best-effort revoke only the newly created token. No public HTTP Basic fallback. This protocol is not TLS or authenticated encryption; prefer VPN for strongest security. Physical firmware compatibility not verified; test with minimal-rights account. No remote configuration or raw file downloads via legacy cipher. See Loxone Communicating with the Miniserver, V17.0, pp. 24–28.

## 0.15 stabilization
Fix Android compilation, explicit unknown remote checks even after early termination, localized remote statuses, alternate public-key endpoint on 404. Gen.1 cipher remains experimental; no claim of TLS or physical compatibility.

## 0.16 Sensor Center
Explicit read-only InfoOnlyAnalog/InfoOnlyDigital selection; validates against fresh authenticated configuration and permits only exact UUID/state query. No actuator command, no continuous push. Physical format/support pending.

## 0.17 Energy visualizer
Animated direction-aware energy tiles based on explicit manual snapshot only. Unknown values stay unknown; negative grid/battery direction is explicit. No direct Huawei or Modbus connection.

## 0.18 Local connection profiles
Save up to 20 explicit LAN, Cloud DNS, HTTPS or VPN destinations. Native validation; no passwords/tokens. Profile selection does not connect automatically. Local storage only.

## 0.19 Action Center
Prioritized evidence-based recommendations from local scan, structural audit and completed performance monitor, with separate sources and timestamps. Unknowns never become hardware faults; no synthetic health score or automatic repairs.

## 0.20 Alpha
Four-group navigation for sixteen modules, redesigned dashboard and actual scan coverage indicator, mobile/desktop layout, more offline browser integration checks. All customer values come from runtime or explicit manual entry. No physical verification of new remote/sensor features, no paid billing or full WebSocket telemetry. Commercial release remains pending.

## 0.21 Alpha
Room-based visualisation inventory, accent-insensitive search, room/type filters, cards/table toggle. Local automatic configuration imports carry verified hashed Miniserver identity. Combined service report blocks known mismatched scan/audit identities and recommendations exclude known mismatched audit; manual imports remain unverified. No physical topology or live device status inferred. Browser integration coverage added.

## 0.22 Alpha
Black Box per-device history filter, CPU/latency charts and selected-device trend JSON export. Graph X axis is chronological scan order, not elapsed time. Missing values break line segments. No data mixing across Miniserver identities. Manual scans only.

## 0.23 Alpha
Offline Loxone Value-State payload decoder and structure-based mapping (documented 24-byte numeric events, mixed-endian UUID). Live WebSocket transport/authentication not implemented; no network access from this lab. Source: Communicating with the Miniserver V17.0, pp. 20–21.

## 0.24 Alpha
Solar rated-power comparison from manual AC snapshot and user-entered inverter nameplate. It is not a calculated efficiency or an inverter fault diagnosis; no direct Huawei traffic.

## 0.25 Alpha
Dedicated extension status review from last local scan and manual documented /status XML. Strict structure, no DTD, no raw serial or IP display, unknown distinct from offline. No verified physical Tree/Air enumeration.

## 0.26 Alpha
Visual refinement: active workspace label, improved instrument-panel hierarchy, subtle section transitions, radar grid, refined cards and controls. Reduced-motion mode preserved.

## 0.27 Alpha
Slovak, Czech, English and German navigation labels and workspace selector. Only navigation is translated; diagnostic text remains Slovak. Language selection is session-local.

## 0.28 Alpha
Optional job reference, installation, technician and notes; explicit remote scan and sensor sections in service report. Source/time preserved, user selects sections, no credentials fields. Diagnostic text may contain private names, review before export.

## 0.29 Alpha
Legacy Gen.1 cipher requires explicit session-only opt-in in addition to pairing. Native gate rejects legacy encrypted calls unless opted in. Editing destination clears verified native target. Local paired public keys can be deleted. No TLS bypass or public Basic fallback. This is targeted hardening, not a complete security audit.

## 0.30 Alpha
Beta preparation milestone, not beta release. Readiness panel, minimal technical feedback export (no addresses/serials/configuration), expanded browser test and BETA-CHECKLIST.md. APK remains debug signed. Full live telemetry, verified remote Gen.1, translations and commercial release are outstanding.

## 0.31 Alpha
Session policy foundation: explicit state transition policy, TLS/version and token expiration validation; verified remote firmware retained in memory. Existing Gen.1 route remains experimental. Full transport refactor deferred.

## 0.32 Alpha
Experimental native WSS on previously verified HTTPS target (TLS, firmware 11.2+), token challenge, same-socket identity check, short-lived JWT, current structure, numeric state frames, bounded mapping and batch updates, explicit stop and best-effort revoke. No WSS for Gen.1 plain HTTP, no automatic reconnect, no device writes. OkHttp 4.12.0 added; dependency and hardware validation still required. Frame tests are synthetic, not a real server integration. Source: official Loxone V17 protocol, pp. 3, 17–20, 26–28.

## 0.33 Alpha
Live energy mapping for verified WSS session: explicit units, signs and AC boundary confirmation; duplicate/ambiguous state IDs blocked, freshness and time-window checks, numeric live energy metrics and balance. No Huawei direct Modbus; physical unit/sign validation remains pending.

## 0.34 Alpha
System Status evidence extracted from existing def.log/import: explicit English message patterns for extension/air/tree and SD. Separate historical source from current /status, no live signal or battery inference, no writes. Official System Status and SD documentation; pattern recognition not a full vendor message catalog.

## 0.35 Alpha
SD Doctor consumes historical SD evidence from the existing documented def.log retrieval. Distinguishes wear/write-cycle warnings, storage and write load, source time is import time. No automatic SD test, no deletion, no estimated remaining life. Existing manual usage import retained. Real diagnostic report retrieval/trends not yet validated.

## 0.36 Alpha
Premium UX: actual connection/last-scan strip, light/dark theme toggle, animated directional WSS energy graphic (missing values remain blank). No hardware visual validation yet. Theme session-local in this stage.

## 0.37 Alpha
Persist supported locale and theme in Android private preferences; translate navigation and major controls in SK/CS/EN/DE; locale fallback. Diagnostic text, native dialogs, full reports and all dynamic strings still require translation. No device name translation.

## 0.38 Alpha
Service report summary metrics plus CSV export with quoting and formula-prefix neutralization. Native document picker uses fixed CSV MIME/name. Existing PDF print and JSON retained. Complete .Loxone/TechReport parsing and physical PDF layout testing remain pending.

## 0.39 Alpha
Targeted hardening: WSS route/target guard, token expiry, exact revocation acknowledgment, no network redirect/proxy retry; remote resolution generation guard. Security review and Free/PRO architecture draft only, no billing or independent audit.

## 0.40 Alpha
Internal testing milestone, not approved beta or paid product. Expanded browser fixtures for WSS events/mapping, disconnected state, theme and CSV. See TEST-MATRIX-0.40.md and BETA-CHECKLIST.md. No real hardware validation of new WSS, no production security sign-off, no paid billing.

## 0.50 development snapshot
Integrated professional workspace and selected features from the 0.41–0.50 plan. Not complete or beta approved. See [ROADMAP-0.50.md](ROADMAP-0.50.md) for precise implementation and open items.

## 0.100 integrated alpha
See [ROADMAP-0.100.md](ROADMAP-0.100.md). Direct APK test prereleases are published only by a successful main-branch CI run. They are debug-signed, not production releases. Data is local and read-only; export local data before uninstalling a test APK.

## 0.150 integrated alpha
See [ROADMAP-0.150.md](ROADMAP-0.150.md). Interactive chart inspection, local threshold rules, calendar bars, source-specific comparisons, personalized workspace and category-level local data controls. No production readiness claim.

## 0.220 integrated alpha
See [ROADMAP-0.220.md](ROADMAP-0.220.md). Visual configuration differences, protocol-level log charts, technician checklist, searchable service jobs and inventory type analysis. Test prerelease only.

## 0.230 integrated alpha
See [ROADMAP-0.230.md](ROADMAP-0.230.md) and [CHANGELOG-0.230.md](CHANGELOG-0.230.md). Six-channel Live Monitor, energy comparison, log timelines, bounded project audit, job details, compact mobile and aligned wide layouts. Test prerelease only; physical hardware and production security validation remain open.

## 0.250 integrated alpha
See [CHANGELOG-0.250.md](CHANGELOG-0.250.md). Explicit one-tap profile selection, remembered HTTPS login, six-channel presets, observed energy period comparison and selected local record export. Test release only; physical hardware and credential-store validation remain open.

## Diagnostic-first 0.300
See [CHANGELOG-0.300.md](CHANGELOG-0.300.md). Full System Scan, Find My Problem, opt-in Black Box and actionable reports. Existing 0.250 modules retained. This is a test alpha, not all roadmap gates or production approval.


## 0.350 Alpha
See [CHANGELOG-0.350.md](CHANGELOG-0.350.md) and [ROADMAP-1.0.md](ROADMAP-1.0.md). Connection Doctor, incident timeline, foreground Black Box up to 120 checks, symptom workflows and redacted handoff. Hardware compatibility and background monitoring are not validated. Android CI regenerates the embedded HTML from source.


# 0.500 Alpha — field-service evidence checkpoint
Adds explicit before/after comparison of the last two verified scans per installation, conservative trend detection (three recent observations vs five or more baseline observations), installation portfolio, timestamped log windows and tests. Existing diagnostic, job and report workflows retained. No physical topology or verified hardware compatibility, no automatic repair, no full proprietary project parser, no 24/7 Android service, no production approval. Version is a development checkpoint, not completion of every roadmap item.


# 0.650 Alpha — local monitoring import and portfolio checkpoint
Adds standalone private LAN monitoring agent (Python, SQLite, no credentials), separately labelled manual JSON import in Android/browser, session-aware response sequences, validation and tests. Retains 0.500 portfolio and maintenance. Does not implement Android 24/7 background service, automatic reconnect, authenticated agent imports, encrypted backup, full localization or commercial release. File picker support in native WebView requires device validation; paste is a fallback. Agent is experimental, not physically validated.


## Current checkpoint
See [CHANGELOG-0.660.md](CHANGELOG-0.660.md), [CHANGELOG-0.670.md](CHANGELOG-0.670.md), [CHANGELOG-0.680.md](CHANGELOG-0.680.md), [CHANGELOG-0.690.md](CHANGELOG-0.690.md) and [PRODUCTION-GATES.md](PRODUCTION-GATES.md). APKs remain debug-signed test builds. The [local monitoring agent](LOCAL-AGENT.md) is optional and separate. The [1.0 roadmap](ROADMAP-1.0.md) is not complete.


# 0.700 Alpha — live feedback fixes
Field screenshots revealed generic log and XML failures. Fixed bounded log tail reading (up to 8 MiB transfer, last 512 KiB and at most 20,000 lines), explicit transport/API/identity errors, BOM handling, /status to /data/status fallback for unsupported or malformed responses, separate status-source check from device counts, and Java regression tests. Does not bypass authentication, infer physical devices from missing data or claim actual field validation. Source: https://www.loxone.com/enen/kb/web-services/ .


## 0.750 Alpha — field feedback checkpoint
See [0.710 remote diagnostics](CHANGELOG-0.710.md), [0.720 WSS reconnect](CHANGELOG-0.720.md), [0.730 communication details](CHANGELOG-0.730.md), [0.740 selective restore](CHANGELOG-0.740.md), [0.750 def.log timeline](CHANGELOG-0.750.md) and [field validation](FIELD-VALIDATION.md). These are alpha changes, not completed production approval.


## Background monitoring
See [0.800](CHANGELOG-0.800.md), [0.810](CHANGELOG-0.810.md) and [0.820](CHANGELOG-0.820.md). Explicit local foreground service with visible notification, 4/8/24 h sessions, local SQLite archive, no passwords or cloud. Doze and process termination can interrupt monitoring. Not a certified availability service.


## Native test suite
[Android emulator workflow](.github/workflows/emulator.yml) exercises the notification-visible background observer using an isolated synthetic HTTP identity endpoint. It checks refusal of the wrong identity, persistent samples while the activity is stopped, notification presence, and explicit shutdown. This is not a real Miniserver or Android TV validation. Check CI results separately.


## 0.950 integrated pre-release checkpoint
See [changelog](CHANGELOG-0.950.md), [release preparation](RELEASE-0.950.md), [draft privacy statement](PRIVACY-DRAFT.md), [production gates](PRODUCTION-GATES.md) and [field validation](FIELD-VALIDATION.md). Latest test artifacts are in GitHub Releases and Actions; no claim of production readiness. Android emulator run #1 was blocked by unavailable KVM before executing any device test.


## 0.960 full log analysis
See [CHANGELOG-0.960.md](CHANGELOG-0.960.md). Field feedback confirmed successful status XML, project and log transport. The new full-log transfer is bounded; physical end-to-end testing still required.


## 0.990 pre-release validation checkpoint
See [0.970](CHANGELOG-0.970.md), [0.980](CHANGELOG-0.980.md), [0.990](CHANGELOG-0.990.md) and [PRODUCTION-GATES.md](PRODUCTION-GATES.md). One field screenshot on 0.950 confirmed local XML fallback, visualization retrieval and log transport. Full log analysis, new report safeguards and background runtime still require field tests. Alpha, not a production or commercial release.


## 0.995 integrity checkpoint
See [CHANGELOG-0.995.md](CHANGELOG-0.995.md). Project delivery follows final identity verification. Ambiguous XML and history rows are excluded from device-specific conclusions. Physical device acceptance, full topology, independent security review and commercial distribution remain open. This is a debug test build, not production 1.0.


## 0.996 Mobile Service Toolbox
See [CHANGELOG-0.996.md](CHANGELOG-0.996.md). Passive LAN UDP receiver, bounded foreground capture, text filters and protocol counts; no automatic Config activation or authenticated packet decoding. Existing diagnostic modules remain. Hardware/firmware and production approval pending.


## 0.997 Advanced Protocol Center
See [CHANGELOG-0.997.md](CHANGELOG-0.997.md). Source-scoped protocol cards, retained-event statistics, phone receipt-time chart, exact repeated messages and unsupported binary labels. No hardware counters inferred. Manual Config activation and physical validation remain required.


## 0.998 / 0.999 / 1.0 RC1 integrated checkpoint
See [CHANGELOG-1.0-RC1.md](CHANGELOG-1.0-RC1.md). Read-only System Explorer, retained UDP co-observations and manual field-service checklist. Fixed 0.997 UI preview expected module. This is a debug-signed candidate milestone, not validated production readiness; see PRODUCTION-GATES.md.


## 1.0 RC2
See [CHANGELOG-1.0-RC2.md](CHANGELOG-1.0-RC2.md). Strict bounded SD directory listings, V1 per-object statistics metadata and historical XML, explicit local raw response export, XML LL envelope support and repaired UI screenshot scenes. No control writes, hardware approval or production release.


## 1.0 RC3
See [CHANGELOG-1.0-RC3.md](CHANGELOG-1.0-RC3.md). Local Statistics Lab with explicit XML attribute mapping, time format selection, charts, range and zero filters, sample summary and CSV export. No inferred units, V2, or hardware approval.


## 1.0 RC4
See [CHANGELOG-1.0-RC4.md](CHANGELOG-1.0-RC4.md). Hardware Doctor: identity-scoped Extension histories, missing/unknown states, protocol evidence, manual Config readings and redacted summary. No physical topology or direct radio/bus decoder.


## 1.0 RC5
See [CHANGELOG-1.0-RC5.md](CHANGELOG-1.0-RC5.md). Simplified home, four diagnostic topics, contextual help, manual LED guide and recurring-log explanations. Existing modules preserved.


## 1.0 RC6
See [CHANGELOG-1.0-RC6.md](CHANGELOG-1.0-RC6.md). Field feedback: scoped energy findings, focused sensor and energy tabs, SD shortcuts, explicit local log-code excerpts, high CPU indicator and metric help.


## 1.0 RC7
History modes, comparison layout, CPU coverage and dominant log-code prioritization. See [CHANGELOG-1.0-RC7.md](CHANGELOG-1.0-RC7.md). Debug test build, not production.


## 1.0 RC8
Field-observed Czech 1045 missing-value text and 1-Wire DS-series source grouping with local input-level counts and clock-hour histogram. No raw input names or IDs in existing exports. See [CHANGELOG-1.0-RC8.md](CHANGELOG-1.0-RC8.md).


## 1.0 RC9
Read-only 1-Wire inventory from existing PLC device/input enumeration, explicit ROM CRC checks and unknown-total handling. No active bus discovery. Hardware formats unverified.

## 1.0 RC10
Preserve complete PLC enumeration envelopes; recognize indexed input names, explicit polling units, same-installation historical label matches, five-minute co-observations and redacted 1-Wire diagnostic export. Hardware response shapes remain unverified.

## 1.0 RC11
Three-source read-only 1-Wire inventory, endpoint coverage, explicit Extension status and separately scoped visualization candidates; full physical count still requires hardware validation.

## 1.0 RC12
1-Wire 1045 period ranking, 24-hour/7-day/30-day counts, previous 24 hours, explicit log wall-clock anchor and redacted period export. No inferred measurement values or recovery.

## 1.0 RC13
Read-only bounded batch of up to 12 informational visualization blocks, verified against freshly fetched project and installation identity. No physical measurement freshness or full bus enumeration claim.

## 1.0 RC16
Combined RC14–16: one local service baseline, strictly scoped 24-hour comparison, rule-based evidence assistant and five 1-Wire workspace tabs with home shortcut. No repair or hardware completeness claim.

## 1.0 RC17
Guided local 1-Wire diagnostic after fresh LAN verification: sequential log and inventory reads, cancellation of future steps, partial outcomes and redacted summary. No automatic sensor polling.

## 1.0 RC23
Combined RC18–22: multi-protocol service center, explicit-zone CPU/log co-observations, anonymous service report, mobile-first workspace, TV snapshot dashboard. No new bus discovery.

RC23 hardening: native service/monitor checks, duplicate case-insensitive ID rejection, bounded nested parser and invalidation on target edits. Focused workspace includes individual observed devices; independent audit not performed.

## 1.0 RC24
Global local tool finder, symptom search, service center navigation translations and favorite persistence, four source coverage indicators. Navigation only; no new API requests.

## 1.0 RC25
Unified visual source cards, clickable service metrics, device name/state/bus filters, improved home quick access and light/dark theme styling. RC24 integration catalog count corrected. No new network operations.

## RC26
Observed firmware/API capability matrix; no generation inferred from firmware number.

## RC27
Bounded JSON/XML LL response fallback for local read-only diagnostics and identity/network check before publishing scan or log. Both generations use observed capabilities; actual device acceptance remains open.

## RC28
Same-installation service history view and redacted JSON/CSV export using existing optional history. No extra storage.

## RC29
Reuse navigation headers, skip unchanged service/coverage redraws, deduplicate chronological CPU sample timestamps, reject duplicate metric keys. No measured performance improvement claimed until device profiling.

## RC30
Local release readiness checklist and explicit external/manual gates. Combined RC26–30 source milestones; final CI required. Test release, not production certification.

## RC31
Maintenance checkpoint: Android emulator CI checks acceleration, attempts bounded software fallback, detects early emulator exits, retains diagnostics and reports incomplete instrumentation as failed. RC30 build #140 passed; emulator #30 failed before instrumentation at KVM setup. No new Miniserver commands or physical compatibility claims. See [CHANGELOG-1.0-RC31.md](CHANGELOG-1.0-RC31.md).

## RC32–RC40
Integrated scoped stability analysis, 1-Wire period coverage, CPU/log co-observations, aggregate service action export, focused responsive panel and native Black Box summary. No new network commands or automated repairs. See [CHANGELOG-1.0-RC40.md](CHANGELOG-1.0-RC40.md). Full Android/TV, hardware and security acceptance remain open.

## RC41–RC50
Device Doctor: scoped Extension observation history, 1-Wire label evidence, local filtering, explicit unknowns, redacted export and duplicate sensor response rejection. RC40 build #143 and emulator #33 succeeded; RC50 CI and physical acceptance remain open. See [CHANGELOG-1.0-RC50.md](CHANGELOG-1.0-RC50.md).

## RC51–RC60
Communication Doctor: full-log protocol periods in separate clock domains, KNX/EIB hints, SD historical evidence, separate time axes and read-only service guidance. RC50 build #144 and emulator #34 passed. RC60 CI and field acceptance pending. See [CHANGELOG-1.0-RC60.md](CHANGELOG-1.0-RC60.md).

## RC61–RC70
Energy Doctor PRO: separate manual/WSS balance, non-applied sign/unit hypotheses, freshness indicators, bounded session trends, same-installation Modbus hints and mapped daily-counter archive coverage. No direct inverter communication or continuous energy totals. RC60 main build #145 passed; RC70 CI and field acceptance pending. See [CHANGELOG-1.0-RC70.md](CHANGELOG-1.0-RC70.md).

## RC71–RC80
Config-inspired mobile service workspace, exact documented read-only system endpoints, scoped network and PLC observations, indexed I/O display, separate latency statistics, local service report. No native Config project editing, automatic debug activation or full LiveView. RC70 build #146 passed; RC80 CI and field acceptance pending. See [CHANGELOG-1.0-RC80.md](CHANGELOG-1.0-RC80.md).

## RC81–RC90
Mobile LiveView session pins, Gen.1 snapshot shortcut, Tree/Air observed evidence, separate manually normalized Config import and service guide. See [CHANGELOG-1.0-RC90.md](CHANGELOG-1.0-RC90.md) and [CODEX-CONFIG-RESEARCH.md](CODEX-CONFIG-RESEARCH.md). No native TechReport parser or Config MCP client yet.
