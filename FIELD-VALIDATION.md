# Field validation — reported communication issues

## Known field observation
User screenshot: log could not be read; Extensions XML status could not be verified. No raw device response or firmware was provided. The actual cause remains unknown.

## Test matrix (not yet executed on physical devices)

| Scenario | Expected observation |
|---|---|
| Gen.1 and Gen.2 trusted LAN, local scan | Verified identity; valid XML parsed or explicit endpoint/HTTP/format explanation |
| Valid /status, missing /data/status | Use first valid response; no fallback needed |
| Malformed or empty /status, valid /data/status | Try documented second endpoint; preserve attempt details |
| HTTP/API 401 or 403 | Access issue; no hardware fault or guessed device counts |
| HTML/JSON/non-XML response | Explicit response-format label; no invented Extensions |
| UTF-16/BOM XML | Supported decoder; no raw identifiers in support summary |
| Valid log under 512 KiB | Text analysis and system timeline |
| Large log up to 8 MiB | Last bounded complete-line window; older events omitted |
| Above transfer cap or timeout | Specific safe diagnostic error |
| Semicolon clock without timezone | Original Miniserver time; no UTC correlation |
| HTTPS/VPN verified target | Separate remote result; no public HTTP fallback |
| WSS drop after streaming, saved login, opt-in | At most two attempts; same target/network; total ten minutes |
| Stop or app pause during retry | Retry canceled |
| Wrong TLS/auth/protocol | No automatic retry |
| Backup into empty category | Explicit selective restore; validated content |
| Backup into occupied category | Refuse overwrite |
| Export support summary | No raw messages, IPs, serials, passwords or names |

Record results independently for each firmware/transport. Do not send raw logs or credentials. If necessary use the redacted support export in Communication Doctor. Unknown results must stay unknown.

## Android native lifecycle fixture
The new emulator workflow uses a synthetic Miniserver identity endpoint on the runner loopback. It verifies only Android service lifecycle, local archive behavior, notification, and rejection of the wrong identity. Physical devices, production firmware, battery optimization, Android TV and real LAN behavior remain open.


## 0.950 additional cases
- Compare simultaneous reported faults only within the same verified scan and unique Extension identity; test duplicate keys and mixed installations.
- Nearby background responses are same-installation historical observations in a ±2 minute window, not cause.
- Home summary: no scan shows unknown, not zero; historical scan shows a timestamp.
- Native service: disable notification channel during monitoring, expect stop on next check. Android emulator #1 was blocked before execution at KVM setup. No native runtime pass is claimed.


## 10 December 2026 field observation (0.950)
Screenshot confirms /status HTTP 404, /data/status HTTP 200, one recognized Extension row, 58 visualization objects, 2,019,188 bytes transferred. It confirms successful retrieval, not actual log content, complete inventory or hardware health. 0.960 adds full accepted input processing; verify on device.


## 0.980–0.990 regression and field acceptance
- Load a verified local log, then paste manual text: no inherited device association; smart findings do not merge it.
- Compare verified log A with verified B or manual source: block; two manual sources may compare text counts only.
- Recurring historical status codes exclude acknowledgments from distinct report-date counts. Dates without timezone never interpreted as UTC.
- Generate service report with health A and log B: refuse output; same verified device with manual data: mark manual data unbound. Verify PDF/JSON provenance and counts-only aggregate export.
- Actual 0.950 screenshots are field evidence for retrieval only. Test complete log processing on actual 0.960+ APK and verify no loss of beginning/end events; run background service with screen off and confirm observations on real hardware.


## 0.995 integrity acceptance
- A native scan must not publish the downloaded project until the final Miniserver identity check succeeds.
- Duplicate Extension serial rows, including case/separator variants, remain unverified and cannot produce an identity-specific incident. Existing unique-row identity keys are preserved.
- Multiple identity rows, conflicting duplicate scan timestamps and future scan records are excluded from comparative analytics. Failed import must not present the old audit as newly loaded.
- Android emulator execution remains an independent open gate; successful native test assembly does not establish hardware behavior.
