# Production gate status — 1.0 RC8 (test checkpoint)

The current checkpoint is a test build, not production 1.0.

| Gate | State |
|---|---|
| Java, JavaScript, Python, offline UI, Android debug APK | 0.970–0.990 builds #108–110 passed; check 0.995 run separately |
| Android instrumentation compilation and execution | Compilation passed in #105–110; emulator runtime not confirmed (KVM failure / cancellation) |
| Field LAN scan | User screenshot 10 Dec 2026: /status 404, /data/status 200, 1 recognized Extension, 58 visualization objects, 2,019,188 bytes transferred; one installation only |
| Full log processing and recurrence | Implemented; synthetic 2 MB fixture passed in #107; physical full-log transfer and scope tests remain open |
| Gen.1/Gen.2, HTTPS/VPN/WSS, TV and background/Doze | Physical compatibility not verified across these targets |
| Physical topology | Explicit observations and user-confirmed diagnostic signal mapping; physical Tree/Air/Link topology not established |
| Service reporting | Report scope guards, historical findings, scan integrity and redacted exports; hardware and field service acceptance open |
| Localization | Navigation and major controls SK/CS/EN/DE; dynamic diagnostics and native dialogs partly Slovak |
| Security and privacy | Targeted guard checks; independent audit and final privacy review open |
| Commercial distribution | Debug prerelease only; production signing, AAB, publisher identity, trademark review, Play declarations, billing and store approval open |

The release must remain read-only. Do not equate missing data with a healthy or faulty device. No automated repairs.

## RC1 additional gates
- System Explorer reads: documented fixed paths, synthetic allowlist tests; real firmware response shapes, authentication and timing must be checked on hardware.
- 0.997 #115 Java/JS/browser smoke and instrumentation compilation passed; preview step failed on expected active section; fixed in RC1. Verify RC1 CI separately.
- UDP receiver physical tests, exact protocol decoding, automatic Config activation, full historical series downloads, full directory navigation, SD quality test activation, writes/reboots and commercial readiness are not completed. No production or certification claim.


RC2: RC1 #116 passed JS, Java, browser smoke and instrumentation compilation; screenshot capture failed (blank protocol preview). RC2 isolates preview panels and extends bounded read-only statistics/SD transport; physical sample validation and RC2 CI remain open.


RC3: RC2 #117 succeeded and published APK; #118 failed Maven Central HTTP 429 at Gradle assembly after tests passed. RC3 adds bounded retry for rate-limited dependencies, a manually mapped historical chart and synthetic tests. Real XML layout and time/units remain unverified.


RC4: RC3 #120 successfully published APK. Added identity-scoped hardware history and manual Config observations. Physical device enumeration, actual Tree/Air signal field validation and full bus diagnostics remain open.


RC5: RC4 #121 published APK. Field screenshots from RC3 show navigation duplication and generic log codes; RC5 reorganizes and explains blocks. Real UI/TV validation and verified firmware-specific message-code mapping remain open.


RC6: RC5 #122 passed build; physical screenshots from RC3 show CPU 94%, recurring 1045 and KNX/EIB reported offline. No verified cause. New local original-code excerpts are transient and excluded from reports. RC6 build and real-device validation pending.


RC7: RC6 #124 passed and published APK. Field history and log export confirmed partial CPU coverage and highly recurring code 1045; raw message and cause still unverified. RC7 layout and analysis changes require CI and field validation. Independent security review remains open.


RC8: RC7 #126 passed. Field screenshot established DS2438 missing values in three excerpts; full-log source coverage and root cause remain unverified. Synthetic parser tests added. No automatic repair.

RC9: RC8 #127 passed APK build; 1-Wire inventory parses only recognized structured fields from PLC enumeration. Actual firmware response and full physical sensor count remain unverified.

RC10: RC9 #128 successful APK; RC10 adds bounded passive evidence joins and full enum envelopes. Unknown physical totals and polling cycles remain unknown. No write operations or validated active bus scan.

RC11: RC10 #129 passed and published; additional status and project evidence are bounded and do not guarantee physical inventory. RC11 CI and real device validation pending.

RC12: RC11 #130 published APK. Added synthetic period tests; real log coverage, physical sensor inventory, security audit and hardware acceptance remain open.

RC13: RC12 #131 passed and published. New batched read-only informational state path and synthetic tests; hardware validation, cached-value semantics, and physical sensor count remain open.

RC16: RC13 #132 published; combined RC14–16 adds private aggregate baseline, local rules and focused UI. Hardware count, real sensor values, emulator, independent security audit and field validation remain open. No new network operations.

RC17: RC16 #133 published successfully; emulator run cancelled. New guided read-only workflow and regression tests; actual firmware response shapes and physical inventory still open. No added network endpoints.

RC23: RC17 #134 published. New focused service center, not app-wide redesign. Physical inventory, TV remote testing, real-device and emulator acceptance remain open. RC23 CI pending.

RC23 hardening is targeted, not a penetration test. Physical Miniserver and TV acceptance remain mandatory before a stable release.

RC24: RC23 #137 published. Added tool search and coverage; RC24 build, physical device, TV remote and independent security acceptance remain open.

RC25: RC24 #138 failed stale launcher count (15 vs 16); native test assembly succeeded. Updated browser assertion and added provenance/filter tests. This is a focused UI refresh, not a fully validated app-wide redesign. Physical device, TV remote, independent audit and RC25 CI remain open.

RC30: RC25 #139 passed and published; RC26–30 sequential commits add observed capability matrix, bounded local LL XML/JSON fallback, scoped history export, targeted redraw optimization and release gates. Final build and physical Miniserver Gen.1/Gen.2, TV DPAD, independent security audit and signing remain unverified. No new network commands. No complete physical inventory claim.

RC31: RC30 build #140 passed. Emulator #30 failed at Enable KVM before running instrumentation. RC31 adds explicit KVM capability check and bounded software fallback, early exit detection and preserved diagnostics. Runtime gate remains open until actual instrumentation succeeds; real hardware, TV and independent security/signing gates remain open.

RC40: integrated RC32–40 source checkpoint. New passive analysis, explicit scope and duplicate/future guards, local aggregate report, responsive service/TV panels and native stored Black Box observation counts. Synthetic unit and browser assertions added. No measured performance gain, independent security audit, production signing, field or TV acceptance claimed. RC40 build and instrumentation pending.

RC31 build #141 succeeded; emulator #31 failed on missing AVD after KVM selection succeeded. RC40 follow-up sets explicit shared AVD location and validates listing before start. Actual runtime remains unverified.

RC50: RC40 build #143 and emulator #33 completed successfully. Integrated RC41–50 adds device evidence view, explicit label-only linkage, scoped source filtering, redacted export and duplicate batch rejection. Physical device inventory, actual Gen.1/Gen.2 and TV use, independent audit, commercial signing remain open. RC50 CI pending.

RC60: RC50 build #144 and emulator #34 passed. Integrated protocol and SD historical evidence, separate time domains, bounded timeline and redacted report. No direct Modbus session, active SD test or new network commands. RC60 CI, actual hardware and TV use, independent audit and signing remain open.

RC70: RC60 build #145 succeeded. RC61–70 integrated passive energy diagnostics, separate manual and verified WSS sources, local session chart and scoped daily-counter archive. No direct Modbus, inverter controls, complete daily totals or automatic mapping changes. RC70 CI, physical validation and security/signing remain open.

RC80: RC70 build #146 passed. Mobile workspace exposes existing service tools, adds exact read-only system group, scoped network and indexed I/O analysis. Response shape and permissions on physical hardware remain unverified. No debug activation, active bus test, project editing, reboot or write commands. RC80 CI and security/signing/TV gates pending.

RC90: RC80 main build #147 passed. New bounded read-only WSS watchboard, separate Tree/Air log/Extension observations, manual Config schema and scoped guide. Actual TechReport format, MCP availability on Gen.1, physical device topology, TV, security and signing remain unverified. RC90 CI pending.
