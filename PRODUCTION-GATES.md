# Production gate status — 0.690 Alpha

This is not 1.0 or a closed beta. The remaining gates require actual evidence; no simulated fixture can substitute for physical compatibility or independent review.

| Gate | State |
|---|---|
| Java, JavaScript, Python, offline UI and Android debug assembly | CI; check individual run |
| Gen 1 / Gen 2 physical scans and firmware matrix | Open |
| Verified Tree/Air/Link physical topology and proprietary file formats | Open; existing observation-only coverage |
| WSS reconnect, OS background service and Android TV physical testing | Open; foreground station and independent local agent available |
| Encrypted export and decryption preview | Implemented; platform and independent security review open; no restore |
| Complete SK/CS/EN/DE localization and accessibility | Partial |
| Security review, privacy documentation, trademark/legal review | Open |
| Production signing, licensing, Google Play listing and billing | Open |

Required pilot: at least 30 representative sanitized scenarios; real devices, failure and recovery, lost Wi-Fi, permissions, unknown endpoints, app restart, station battery/power, export and redaction, wrong backup password, tampered backup, compare before/after, local-only data handling. Record exact device/firmware and actual observed outcomes. Do not mark an unavailable check as passed. No actuator commands, writes, safety bypasses, reboots or firmware changes.
