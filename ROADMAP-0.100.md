# LOXONE DIAGNOSTIC — 0.100 Alpha
Development checkpoint, not a production or commercial release.
## Implemented since 0.50.1
- Compact mobile workspace, module search, quick diagnostic actions, topology filtering.
- Three independent WSS channels with bounded histories, independent scaling and JSON export.
- Per-verified-device energy mapping presets stored locally, revalidation and explicit confirmation before use.
- Energy counter archive retained; does not manufacture daily totals.
- Evidence coverage display, repeated-fault hints, aggregate-only report export and print layout.
- Directional button navigation for physical keyboards/remotes, responsive layout, generated screenshots.
- Versioned 0.100 APK and offline HTML; all existing diagnostic commands remain read-only.
## Validation and release gates
Synthetic browser and unit tests cannot validate actual firmware, Gen.1/Gen.2, live device state semantics, physical Android/TV focus, SD wear or physical Tree/Air/Modbus topology. No production security certification, billing, automated repair or unattended reconnect. Hardware testing, full translation, full vendor project/report parsers, signed production release and Play review remain open. No user credentials or real site data included. This checkpoint is integrated; intermediate build numbers 0.51–0.99 were not individually released.

Additional visual and functional review: full-width Energy Center vector diagram, compact module navigation, and manually labeled local SD occupancy history (120 observations; no physical wear estimate). Test prerelease distribution is gated on successful automated tests and build. Debug signing may differ between runners; no stable production signing key is committed.
