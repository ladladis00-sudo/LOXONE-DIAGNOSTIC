# Production gate status — 0.950 Alpha

This is a pre-release test checkpoint, not a production 1.0 or a paid app.

| Gate | State |
|---|---|
| Java, JavaScript, Python, offline UI, Android debug assembly | 0.840 build #102 passed; check 0.950 run separately |
| Native Android instrumentation tests | Separate native test assembly job; run #103 blocked by Maven HTTP 429, emulator #1 blocked by KVM; no device tests executed |
| Actual Gen.1/Gen.2 local status and log scan | Open; 0.700–0.750 target reported field failures |
| HTTPS/VPN status and log, WSS reconnect | Implemented with bounded retries; physical tests open |
| Android background service / TV | 4/8/24 h connected-device service; real device/Doze/TV tests and Play declaration open |
| Tree/Air/Link topology | Explicit project-state mappings and presets; no verified physical topology or complete proprietary parser |
| Service evidence | Observed summaries, paired scans, co-occurring extension faults, native background observation comparison; no confirmed root-cause inference |
| Backup | Encrypted export and selective non-destructive restore; native history restore and independent review open |
| Localization | Navigation and major controls in SK/CS/EN/DE; dynamic diagnostics and native dialogs partly Slovak |
| Security | Targeted guard review; independent security review open |
| Commercial release | Draft privacy/distribution documents; developer identity, signing, AAB, billing, legal/trademark review, store approval open |

No actuator commands, writes, safety bypasses, reboots or firmware changes. Verify actual firmware and hardware independently. Test results are evidence, not release approval.