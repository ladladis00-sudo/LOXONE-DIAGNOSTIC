# Input/output snapshot check

Open **Môj Loxone → Skúška tlačidla a signálu**, or find `signál`, `Quido` or `LiveView` in the tool finder.

1. Verify the local Miniserver with a scan from the last five minutes, then read the initial I/O snapshot.
2. Select an input whose meaning you know and confirm that mapping. Optionally select an output to observe separately.
3. Hold the known physical button and request a second reading. Release it and request the third reading.
4. Compare returned values and the coverage. Export a bounded service summary if useful.

The app sends only the existing guarded `devices` read group: PLC device, input and output enumeration. The existing native layer verifies installation identity and network around the bounded requests. No new endpoint, output command, PLC write, forced value, pulse, learning, bus test or debug activation was added. Existing credentials and access guards remain in force.

## What the result means

- **Changed and returned**: the selected input's returned numeric values changed in the middle observation and matched the initial value at the end. This is API evidence, not proof of correct physical wiring or downstream operation.
- **Changed**: values differed without that complete return pattern.
- **Unchanged**: all three returned values matched. A short pulse could have occurred between requests, the wrong input could have been selected or a value might be cached; this is not a diagnosis of a broken button.
- **Unverified**: missing/non-numeric values, an ambiguous identity, an unverified envelope or a changed selected definition prevents the comparison.
- **Expired/non-comparable**: different targets, invalid ordering, future receipts or a snapshot span over five minutes are excluded.

The optional output is observed independently. Neither simultaneous acquisition nor a causal input-to-output connection is established. Phone receipt timestamps are not Miniserver log time or independently verified physical measurement times. The workflow does not claim complete PLC visibility or continuous LiveView.

Internal markers and PicoC block outputs, including custom Quido decoding paths, may not be exposed by these enumeration endpoints. Their absence does not mean they are offline. The workspace links to the existing system-log view for that case; it does not claim to trace arbitrary internal program connections.

## Data and lifecycle

The parser bounds each I/O side to 1,000 candidate rows, retains numeric zero, rejects non-finite/unit-bearing values and excludes duplicate UUIDs. Permission failures and unsupported or raw formats remain distinct from hardware faults. Successful enumeration may return names without values; the app then reports missing readable values instead of inventing zeros or offline devices.

Target/profile edits and loss of verification invalidate the session. A pending read prevents overlapping owner checks. Cancelling or timing out stops local waiting; an already issued bounded read may finish, and its late result is ignored. Every new snapshot requires an explicit action. Snapshots and local labels remain in session memory only.

The JSON export contains phase times, aggregate coverage/change counts, fixed result enums and the fact that input mapping was reported by the user. It excludes names, addresses, identifiers and I/O values. Counts refer to parsed channels and observations, not physical devices or fault incidents.

## Evidence and validation

The installed Config's Diagnostics ribbon and Device Status were inspected read-only on 15 December 2026. Native Config LiveView and active tests were not started. The feature was independently implemented from the observation workflow and documented existing API paths.

- [Loxone LiveView / Simulation](https://www.loxone.com/enen/kb/liveview-simulation/) separates observation from manual value adjustment.
- [Loxone Web Services](https://www.loxone.com/enen/kb/web-services/) documents PLC input/output enumeration and status queries.
- [Device Status](https://www.loxone.com/cscz/kb/status-zarizeni/) describes device observations and additional diagnostic actions; these actions are not all passive reads.

Synthetic unit/browser tests cover returned/changed/unchanged patterns, explicit mapping, unsupported values, permissions, duplicate IDs, changed definitions, source identity/order/time, cancellation, target changes, export redaction, discoverability and responsive layout. Native Gen. 1/Gen. 2 field formats and physical button behavior remain unverified for this new workflow.
