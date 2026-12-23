# Quido input recovery and mobile diagnosis (RC94)

`integrations/quido/input_recovery.c` is an independent replacement for the **input** PicoC program, preserving its packed-byte outputs: output 0 contains inputs 1–8, output 1 inputs 9–16, and so on. It does not contain the commercially distributed Vodnici source. The existing relay/output program and binary decoders remain separate. Replace the old input listener; do not add another listener on the same port.

## Recovery behavior

The receiver opens before configuration. Recovery proceeds through separately correlated acknowledgement of notification disable, notification enable, read-back of notification mode/mask, then a valid input snapshot. Opening a local UDP stream or successfully queueing a write alone never marks the bridge ready. Signatures 0xC0–0xEF exclude the existing relay program's 0xBC and old input signatures 0xBA/0xBB; replies also match the learned Spinel address and expected lengths.

Each request has a 3-second deadline and up to three attempts with fresh signatures. Failed recovery closes the reader, clears partial framing, and retries after 1, 2, 4, 8, 16, then at most 30 seconds between recovery cycles. A ready bridge reads inputs every 10 seconds and verifies notification settings every 60 seconds. A Quido reboot or lost configuration therefore triggers reinitialization without restarting the Miniserver. These are scheduling targets: interpreter/PLC load and firmware I/O behavior affect actual timing.

The parser validates both header bytes, unsigned big-endian length, bounded frame size, terminator, checksum, address, signature and payload shape. Invalid frames are discarded without immediately reopening a working socket. A partial response is discarded on timeout. No heap allocation or unbounded retry loop is used. Each main-loop iteration yields; changed state frames yield an additional configurable 25 ms so a coalesced press/release is not written back-to-back without allowing PLC scheduling. Validate this against actual PLC cycle time and required click patterns.

Outputs retain their last values during loss of communication. On recovery only the actual newly read state is applied. Missing past presses cannot be reconstructed. This is not a relay fail-safe or a guarantee of uninterrupted control over a faulty network.

## Configuration and installation

1. Back up the current controller project and use the current input block, not a stale project copy. Keep a rollback copy of its original script.
2. Replace `SET_QUIDO_IP` in `qd_listen` and `qd_write` with the actual Quido address and configured ports. Confirm that Quido's destination is the current Miniserver. The public source contains a placeholder, not a deployment address. For multiple input bridges use separate receive ports and `qd_bridge` IDs (1–32).
3. Keep `qd_inputs=-1` only for firmware supporting enable-without-mask, as required by the previous bridge's auto mode. Otherwise specify the actual input count (1–100). Read-back must confirm an enabled mode/mask; unsupported responses remain a visible failure rather than a false success. Verify the actual firmware's notification behavior before field acceptance.
4. Replace only the input program. Preserve the existing packed-byte wiring and separate output program. Reserve the input block's **Txt1** for the last `QDIAG/1` diagnostic record; check that it has no existing consumer. The numeric outputs retain their existing meaning. This repository does not remotely upload code or restart the controller.
5. On the controller verify PicoC interpretation/Etxt, initial values including byte value 2 and 255, the expected decoder channels, CPU/task load and slow/fast click timing. Host compilation does not certify the vendor's modified PicoC interpreter.
6. During an agreed test interrupt only the Quido network path, restore it, then test one slow press and release. Separately test a Quido-only reboot if appropriate. Preserve the log and observe that `cfg=1`, input messages resume and `recovered` increments; verify downstream lighting separately. Avoid simultaneous device restarts, which obscure the cause.

## Phone workflow

Open **Nástroje → Quido: spojenie a tlačidlá**. Fetch the Miniserver log with the existing authenticated read path or import text. No raw log is persisted by the new tool. The export contains only allowlisted numbers, extracted clock text, source category and interpretation.

Optional direct text telemetry: set `qd_telemetry` to `/dev/udp/<phone-LAN-IP>/<receiver-port>`; it is empty/off by default. In the app select and verify the Miniserver, start the diagnostic receiver, then choose **Použiť diagnostický príjem** in the Quido tool. Keep the receiver destination stable while testing. The script sends the same `QDIAG/1` line on state transitions and every 60 seconds. It contains no IP, account, channel name or raw input state. Every outgoing diagnostic stream is closed; delivery to a stopped receiver is not acknowledged and does not establish a Quido fault. The receiver accepts text from the selected source address but UDP origin is not authenticated. This does not decode proprietary Loxone Monitor binary packets, modify Config debug settings or open router ports.

The app distinguishes receiver open failures, local write failures, expired responses, negative Spinel ACKs, unconfirmed notifications, initial snapshot and normal polling. It shows notification counts, input-message counts, packed-byte output writes and completed recoveries. Notification silence without a user action is not a fault. A script write proves neither decoder consumption nor physical lamp operation. Different runs or decreasing/out-of-order counters are not compared as continuous evidence. All log conclusions refer to the recorded moment, not a newly measured live state.

## Telemetry contract

`QDIAG/1` contains numeric fields: `b run seq phase reason cfg rx input notify writes bad ignored timeout openerr writeerr reconnect recovered age wait ack`. `age` is input age in script seconds at emission, or -1 before first data. `writes` counts packed-byte `setoutput` calls, not physical button presses. `ignored` counts discarded data/bytes, not lost network packets. `timeout` counts attempts, not unique incidents. `wait` preserves the last requested phase even after a failure.

Phases: 0 backoff/open; 1 disable ACK; 2 enable ACK; 3 settings read-back; 4 initial snapshot; 5 ready; 6 heartbeat snapshot. Reasons: 0 normal; 1 startup; 2 open failure; 3 write failure; 4 read failure; 5 timeout; 6 negative ACK; 7 unverified notifications/mask; 8 clock rollback.

## Verification

`python tests/test_quido_recovery.py [compiler [prefix args...]]` compiles the actual source with mocked time, sockets and outputs. The 19 scenarios cover healthy startup, dropped enable request/ACK, fragmented reads, prolonged outage/restoration, Quido reboot, malformed/foreign/truncated frames, coalesced press/release scheduling, read/open/write/short-write errors, clock rollback, silent peer, delayed ACK, legacy relay ACK isolation, 10-input mask and optional text telemetry. No packets are sent to real devices.

`python tests/test_quido_picoc.py /path/to/picoc` runs the actual source in the PicoC interpreter with fake streams, time and outputs. It covers ACK initialization, mask read-back, snapshots, press/release notifications, a silent link, automatic recovery and rejection of disabled notifications. CI builds the pinned upstream PicoC commit `a97d94fa3d4d35c6b78b7de69faac7643e34de22`. This complements the compiler tests: PicoC rejects array arithmetic such as `qd_frame+7` even though a C compiler accepts it. The bridge therefore passes indexed addresses such as `&qd_frame[7]` for mask and input data. The vendor firmware still needs its own field acceptance.

In Config LiveView, select the input block and open the pin monitor. **Txt1** shows the last diagnostic record, including `phase`, `cfg`, `input`, `notify`, `timeout` and `recovered`. The same record is written to `def.log` for the phone tool. The text record is sampled at log emission; test the physical button and downstream lighting separately.

JavaScript and real generated-page tests cover malformed telemetry, old logs, historical/source limits, counter resets, multiple bridges, target invalidation, export privacy, log lifecycle, diagnostic text input, navigation and responsive layout. Field execution and CPU/click acceptance remain distinct from these tests.

Sources: [Papouch Spinel](https://cdn.papouch.com/data/user-content/products/quido-standard-spolecne/quido-spinel_cz.pdf), [Loxone PicoC functions and limitations](https://updatefiles.loxone.com/KnowledgeBase/Online/Common/Documents/CustomScriptProgramming.pdf), [Vodnici integration discussion](https://www.vodnici.net/2023/04/loxone-propojeni-s-modulem-quido-od-papoucha/). Historical reports are diagnostic leads, not proof of this installation's root cause.

UI visual thesis: a compact service screen with a single conclusion, plain rows and the existing mint accent. Content plan: choose a source, see the last recorded step, inspect counters, then run one physical button check. Interaction thesis: instant local selection and disclosure of technical evidence, with no network activity caused by navigation.
