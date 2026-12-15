# 1-Wire evidence and capability matrix

| Source | What was verified | What the app can use | Limits |
|---|---|---|---|
| Installed Config executable | File version 15.3.12.13; UI opened read-only in follow-up | Version and available-menu evidence | Earlier launch failure was resolved; menu presence is not feature/firmware acceptance |
| Local `.Loxone` XML | Schemas 156 and 248, `Comm1wire` → `Lox1wireDevice` → sensor channels | Separate configured device/channel counts and local channel labels | Saved configuration; no online state or installation identity inferred |
| Config `ROMID` | 16-hex identifiers; supported-family CRC validation succeeds for some entries | Unique CRC-valid configured ROM count; duplicates and unknowns | Not a live bus scan, hardware authenticity test or complete physical count |
| Config `FamC` | Decimal 38/40 correspond to hexadecimal 26/28 in observed ROMs | DS2438 / DS18B20 labels; declaration conflicts surfaced | Older sample has no family field; unsupported families remain unverified |
| Config `Poll` | Numeric attribute, no explicit unit in saved XML | Raw parameter displayed under device details | Not converted to seconds; confirm in Config |
| `/dev/sps/enumdev`, `/dev/sps/enumin`, `/data/status` | Existing application read paths and synthetic fixtures | Existing read-only inventory and coverage, separately scoped from Config | No new real hardware responses collected; field shape equivalence not assumed |
| `LoxAPP3.json` informational blocks | Existing app implementation and official structure documentation | Existing bounded read-only visualization snapshots | Visualization objects are not physical sensor enumeration; values may be cached |
| `def.log` / 1045 | Existing scoped log analysis and tests | Historical input-label comparison and periods | Not current bus state; same-name agreement is not physical identity |
| Config Device Status | Read-only UI: type, firmware, online/reception and signal/battery columns | Reference for scoped API status presentation | No equivalence to complete API hardware data established; current state does not explain an earlier outage |
| Config LiveView | Public documentation and visible start control; not activated | New three-snapshot input/output comparison using existing read paths | Discrete receipts, not continuous LiveView; input mapping is user-reported and short pulses may be missed |
| PLC I/O enumeration | Existing guarded `devices` group; documented paths | Indexed I/O labels and returned numeric values, when available | Lists without values, unverified envelopes, changed definitions and ambiguous IDs cannot prove a response |
| Link / Air / Health Check | Controls visible; not run | Observation and workflow reference only | No active tests, wake-up, pairing or debug enablement added |
| Config 1-Wire learning | Official documentation says it searches attached devices | Described separately as an active user operation | Not invoked or automated |
| Config MCP | Official prerequisite: Config 17.3+ | Future project inspection route | Local executable is older; no server enabled or client configured |

Sources and exact observations are recorded in [CONFIG-RESEARCH-REPORT.md](CONFIG-RESEARCH-REPORT.md). No new Miniserver endpoints or commands were introduced. The local APK build environment was verified later; hardware acceptance remains open.
