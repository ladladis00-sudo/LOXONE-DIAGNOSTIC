# 1.0 RC12 — 1-Wire historical period analysis
- Count non-acknowledged code 1045 records for last 24 hours, 7/30 days and preceding 24 hours, anchored to maximum valid timestamp of entire supplied log. Preserve wall-clock semantics; detect backwards jumps; do not assume timezone, complete coverage or current time.
- Rank identified input groups, show assigned/unassigned records, filter periods and export anonymous counts. Existing inventory shows same-installation historical period counts.
- No names, ROM, UUID or original log text in period export. No estimate of current health, sensor values or repair. No added network writes.
- RC11 #130 APK succeeded. RC12 CI and physical tests pending.
