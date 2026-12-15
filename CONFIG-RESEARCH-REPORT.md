# 1-Wire comparison with local Loxone Config data

## Evidence collected on 13 December 2026

- Installed executable metadata: Loxone Config **15.3.12.13**. The installation folder has an older version in its name; it is not the version evidence.
- Opening Config through Windows automation failed with `GetCursorPos failed: Access is denied`. No targetable Config window was returned. Device Status, LiveView and a connected Miniserver were **not** inspected.
- Two existing local `.Loxone` documents were inspected locally, without modifying them. Both are UTF-8 XML with a BOM and `ControlList` roots; the observed schema versions are `156` and `248`. Customer paths, names, credentials, addresses and identifiers are not included here or in the fixtures.
- Both documents use `C Type="Comm1wire"` for an Extension, direct `Lox1wireDevice` children for configured devices, and `Lox1wireAsensor` children for input channels. A DS2438 has four configured input channels in these examples. An Extension's `Online` object is not a sensor channel.
- `ROMID` contains 16 hexadecimal characters. Some supplied identifiers validate with the Dallas/Maxim CRC; placeholder identifiers do not. This checks an identifier in a saved file, not live communication or device health.
- `FamC` is decimal in the observed newer document: `38` identifies family `0x26` (DS2438), and `40` identifies `0x28` (DS18B20). The older example omits `FamC`. A CRC-valid supported ROM can identify the family; conflicting declarations remain ambiguous.
- `Poll` is present, but its XML attribute has no unit. Its numeric value is shown separately and is **not** passed into the API's verified seconds field. Confirm the interval in Config before interpreting it as seconds.

## Official documentation comparison

[Loxone 1-Wire Extension documentation](https://www.loxone.com/cscz/kb/1-wire-extension/) distinguishes sensor learning from normal observation. Learning actively searches the bus. It describes 60 seconds as suitable for many applications, 300 seconds for slowly changing room temperature, and 5 seconds as a possible requirement for medium-temperature control. A value below 60 seconds is therefore not a fault criterion.

[Device Status documentation](https://www.loxone.com/cscz/kb/status-zarizeni/) describes device details, `def.log` and the visualization structure. The availability of these views does not establish that the existing PLC enumeration endpoints return equivalent hardware data.

[Config MCP documentation](https://www.loxone.com/enen/kb/loxone-config-mcp/) requires Config 17.3 or newer. The local executable is older. No MCP connection was configured.

## Application changes

1. A separate local XML import in **1-Wire Doctor → Inventár → Porovnať s uloženým projektom z Configu**. Browser file/text import and a dedicated Android document-picker route are available. The file is limited to 2 MiB; DTD/entities, malformed XML and excessive depth/object counts are rejected.
2. Configured Extensions, devices, channels and CRC-valid ROMs are counted separately. Duplicate identifiers, family conflicts and unscoped device definitions are exposed as coverage limitations. Neither missing API labels nor unverified ROMs are called offline sensors.
3. Comparing channel labels with a current inventory requires exactly one recognized `LoxLIVE` Miniserver in the saved project, scoped Extensions, and the user's explicit same-installation confirmation. Multi-Miniserver or unscoped projects remain available for offline inspection only. Target edits, changed scan identity or missing inventory invalidate the confirmation. Label agreement never establishes physical identity.
4. Imported data stays in memory for the session. The source text is discarded after parsing. Exports contain whitelisted aggregate counts only, without names, ROMs, UUIDs, addresses, credentials or measurement values. Imported projects do not feed native network commands, live health or automatic repairs.
5. Interval advice now reflects the documented application-dependent examples. The empty-inventory message no longer presents active 1-Wire learning as a passive diagnostic step.

## Validation and remaining work

The actual browser parser processed both local XML documents successfully. Only anonymous aggregates were inspected. The committed XML fixture is fully synthetic and contains generated ROMs and invented labels.

JavaScript tests and the generated-page browser smoke cover channel/device separation, decimal families, CRC/reversed identifiers, invalid/duplicate ROMs, legacy missing family fields, XML rejection limits, label ambiguity, multi-Miniserver scope, destination invalidation, import clearing, native callback cancellation/stale tickets and redacted exports. Windows browser tests use fixed iframe viewports because Chrome otherwise clamps narrow outer windows.

Not established by the initial XML comparison: a live comparison of API and Config values, complete physical inventory, sensor freshness, XML `Poll` units across versions, encrypted/binary project formats, Config MCP compatibility on this installation, or Android document-picker operation on a device. The initial comparison did not include a local APK build. Later observations and builds are recorded below; they do not constitute hardware or production acceptance.

## Follow-up on 15 December 2026

The installed Config window became accessible through read-only Windows automation. The Diagnostics ribbon exposed Device Status, Health Check, Link diagnostics, Air diagnostics and Debug Info. Tree diagnostics was disabled in the inspected project context; this does not establish general model support. Health Check, bus tests, debug activation, device wake-up and LiveView were not started.

Device Status was opened and read. Its visible columns included device type, firmware, online/last reception, hops, signal and battery. The connected Miniserver was shown as Gen. 1 with firmware 15.3.12.13. These are point-in-time observations, not evidence about the previous outage. Customer names and identifiers are omitted. The Quido input page visibly connected a decoder program to input markers; no source or live project was changed.

[Official LiveView documentation](https://www.loxone.com/enen/kb/liveview-simulation/) describes observing input/output changes and separately describes manual value adjustment. The mobile addition uses the observation principle: three explicit snapshots around a user-operated input. It does not enable Config LiveView, adjust values or replace continuous monitoring.

[Documented Web Services](https://www.loxone.com/enen/kb/web-services/) list PLC input/output enumeration. The new workflow reuses the existing native `devices` read group. It requires verified endpoint envelopes and explicitly returned, readable values; a list without values cannot prove an input response. Reception times are phone UTC, not verified physical sampling times. See [signal-check behavior and limits](SIGNAL-CHECK.md).

Local Android builds became available using JDK 17, Gradle 8.9, SDK 35 and workspace Build Tools 36.0.0. Instrumentation APK assembly is separate from execution on Android hardware. Real Gen. 1/Gen. 2 I/O response formats and the new physical-input workflow still require field validation.
