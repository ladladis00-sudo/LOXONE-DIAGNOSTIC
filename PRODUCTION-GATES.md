# Production gate status — 0.840 Alpha

Not a production 1.0 release. Automated fixtures and successful compilation do not demonstrate hardware compatibility.

| Gate | State |
|---|---|
| Java, JavaScript, Python, offline UI, Android debug assembly | Builds 90–96 and 99–100 successful; check subsequent run |
| Actual Gen.1/Gen.2 local status and log scan | Open; 0.700–0.750 target reported field failures |
| HTTPS/VPN status and log, WSS reconnect | Implemented with bounded retries; physical tests open |
| Native long-term Android background service | Experimental connected-device foreground service implemented; synthetic emulator lifecycle test added, result pending; actual device/Doze/TV tests and Play declaration open |
| Tree/Air/Link physical topology and complete proprietary formats | Open; only explicit observations and supported formats |
| Encrypted export and selective restore | Implemented; no overwrite, no native history restore; physical tests and independent review open |
| Complete SK/CS/EN/DE localization, accessibility | Partial |
| Independent security review, privacy documentation, trademark/legal review | Open |
| Production signing, licensing, Google Play listing and billing | Open |

Required pilot: at least 30 representative sanitized scenarios; record firmware, transport and actual results. See FIELD-VALIDATION.md. No actuator commands, writes, safety bypasses, reboots or firmware changes.