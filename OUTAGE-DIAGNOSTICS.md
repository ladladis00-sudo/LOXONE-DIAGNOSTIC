# Incident investigation: unresponsive buttons and app control

## User workflow

Open **Vyšetriť výpadok** on the home screen, in diagnostic recommendations, or through the tool finder (`tlačidlá`, `zamrznutie`, `výpadok`). Select the approximate period using the Miniserver's clock. Record the observed scope, whether app control worked, whether power was cycled, and whether operation returned.

When power was cycled, record which devices were powered off: only the Miniserver, only Quido, both, or a shared supply/multiple devices with an unspecified scope. This is a user observation retained in local period bookmarks and service exports. Old bookmarks default to unknown; removing the reported power cycle clears the device scope.

If the date is uncertain, select **preveriť aj predchádzajúci deň**. The app analyzes two alternative windows independently. They represent two possible dates of the same reported incident, not two proven incidents. Event totals do not determine which date is correct.

Load the existing `def.log` through the established read-only transfer, or import/paste a saved log. Then evaluate the period. The workspace provides:

- Documentation-grounded text indications for restart reasons, program start/change, watchdog reset wording, stopped PLC, SD indications and protocol-linked communication messages. Numeric message codes alone do not identify a restart reason.
- A chronological timeline including 15 minutes of context before/after the chosen period, original line references, source labels, repeat counts and an explicit marker for the user-reported power-on time.
- Separate recognition of `PRG Reboot <version>` and the field-observed Czech `Restart systému, ..., Miniserver` wording. Code 503 alone and Extension software resets do not identify a Miniserver reboot. Multiple reboot-related rows are counted as records, not separate restarts.
- QuidoUDP script starts and periodic `SPINEL - Automatic socket restart` maintenance are distinct from SPINEL frame/stream errors and Miniserver restarts. A missing periodic record is not a measured outage or its duration. The questionnaire can record user-confirmed Quido wiring separately from observed errors.
- The earliest real reboot more than 15 minutes after the selected end, up to six hours later, appears as outside-window context. It does not enter incident counts, findings or the user intervention time. An explicit button can extend the period for a new evaluation. Unconfirmed clock domains stay separate.
- Separately scoped historical scans, CPU samples and Android Black Box records only when installation identity and an explicitly supplied time offset allow the sources to be aligned. Today's scan is not used as evidence for yesterday's CPU or PLC state.
- An aggregate JSON service report without names, addresses, ROMs, device UUIDs, credentials or raw messages. Incident times and user-reported facts are deliberately retained.
- Optional local storage of up to 20 period/questionnaire entries. This stores parameters, not the log or a full evidence archive. It is separate from network connection profiles.

The home and tool-finder entry points navigate only. Log retrieval is initiated by the user's log button using the existing native guards. No new Miniserver endpoints, writes, tests, resets or repair commands were added.

## Interpreting a power cycle

A power-cut restart message after the user-reported intervention may describe that intervention. The app explicitly avoids treating it as proof of the earlier failure's cause. Restart reason text may identify what the Miniserver reports about a restart; it does not by itself establish the cause of the preceding loss of control.

Recovery after powering off both Miniserver and Quido does not isolate the fault to either device or their communication. The report states this explicitly. A shared-supply answer does not imply that these two particular devices were powered off, and the intervention scope never substitutes for the separate question about Quido wiring.

When all buttons and app control reportedly fail, the workflow suggests separately checking API response, PLC execution and the output/control path. This is a direction for inspection, not a measured diagnosis. A reachable API does not prove that physical buttons or outputs are working.

## Data boundaries

- Log input: UTF-8 text up to 8 MiB / 200,000 lines; classification examines the first 3,000 characters of each line.
- Index: independent rings retain up to 4,000 system clues and 16,000 communication/status clues. A communication flood therefore does not immediately evict rare restart evidence. Truncation is reported.
- Clock bounds include ordinary timestamped records, not just errors. A span covering the selected period is not proof of continuous capture, uptime or absence of failures. Rollbacks, untimed rows, partial spans and missing identity/time alignment are shown.
- At most 5,000 Android background records are considered. Duplicate session/timestamp pairs and future/foreign records are excluded. API authentication or an unverified response never becomes proof of a power failure.
- Timeline rows group frequent records by minute, source, type, protocol and phase. A bounded display prioritizes system clues and shows that it is incomplete. Counts describe retained records, not unique incidents or physical devices.
- Unknown or unzoned Miniserver time is never silently treated as UTC or the phone's local time. If an offset is supplied for two candidate days, it must be correct for both, including any daylight-saving change.

## Capturing the next incident

The workspace links to the existing notification-visible Black Box, foreground CPU/latency monitor and supported WSS state display. These links do not start monitoring automatically. Black Box records API observations; it does not passively decode every physical button or guarantee a diagnosis of a PLC freeze. Android suspension, network changes, missing permissions or a stopped monitoring session can leave gaps.

If possible, preserve log and current observations while the fault is present and before an intervention. In official Config LiveView, compare physical input, program behavior and output. Physical power/bus checks require appropriate field work; the app does not infer a 24 V measurement from software evidence.

## Sources and validation

- [Loxone System Status](https://www.loxone.com/enen/kb/systemstatus/) documents restart messages for configuration changes, firmware updates and power cuts, and the `def.log` read path.
- [Loxone Czech message overview](https://www.loxone.com/cscz/wp-content/uploads/sites/7/2018/09/Message-Overview-CZ.pdf), a legacy document, includes restart wording about memory and PicoC. These strings are recognized as text, not a complete firmware-specific code catalog.
- [Device Offline Diagnostics](https://www.loxone.com/enen/kb/device-offline-diagnostics/) distinguishes device, Extension, network and Miniserver investigation.
- [LiveView / Simulation](https://www.loxone.com/enen/kb/liveview-simulation/) describes input/output and program observation.
- [Papouch SPINEL parser](https://papouch.com/spinel-parser-online/) describes the frame structure and final CR byte `0x0D`. A decoder's invalid-CR message reports a frame mismatch; it does not identify whether the source is the script, network or device.

Synthetic unit/browser tests cover manual intervention versus cause, historical versus current CPU, exact identity and clock alignment, alternative dates, acknowledgements, rare-event retention during communication/maintenance floods, source redaction, invalid periods, local period restoration, destination invalidation, nearby reboots, Quido maintenance versus frame errors and responsive interaction. The synthetic Quido fixture preserves observed message formats with invented dates and identifiers. Customer logs and incident reports remain outside the repository. Parser output was also checked locally against a supplied incident log; that incident's cause remains undetermined. APK assembly and on-device acceptance remain separate checks.
