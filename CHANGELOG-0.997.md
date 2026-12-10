# 0.997 Alpha — Advanced Protocol Center
- Dedicated protocol cards for 13 known labels plus MULTI and UNKNOWN; one tap filters the console and analysis.
- Overview with retained counts, review/notice/info and overlapping text indicators. Zero means no retained observation, never device health.
- Timeline based only on phone receipt time for UDP, including empty buckets, not imported timestamps.
- Exact repeated messages (up to 30 groups), search and protocol scope, freeze console rendering while collection continues; counts-only export with aggregate timeline and no raw text.
- Strict UTF-8 decoding; malformed or NUL-bearing packets labelled unsupported rather than parsed as genuine text.
- Native session generation and stale-start guard; old UDP batches cannot be mixed into a newly started capture.
- Browser smoke and synthetic UI preview added; actual hardware, protocol-specific binary decoders, per-device topology/metrics and Config activation remain unverified or unimplemented. No network writes.
