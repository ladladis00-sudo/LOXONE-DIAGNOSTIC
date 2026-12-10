# 1.0 RC6 — field feedback
- Energy audit now excludes unrelated lighting duplicates; duplicate detail includes room label; isConfigured=false energy flags are review items, not confirmed failures.
- Energy tabs: project audit, manual balance, WSS; sensor tabs: one-off read, live session, expert lab; responsive mapping controls and prerequisites, SD shortcuts to logs and Explorer.
- Explicit original log excerpts by numeric code (first two and latest non-acknowledged, bounded, transient only); no export, no guessed meaning. Clear on new log. CPU >=85% visibly highlighted as app heuristic with performance monitor shortcut. Metric-specific help.
- Debug receiver no longer reports background interruption if it was never running; port and filters collapsed.
- New synthetic tests and adapted screenshots. RC5 #122 passed; RC6 and actual hardware remain unverified. No new write operations.

- Community examples of 1045 (no values, Modbus or VirtualHttpIn), 503 (restart), 1030 (internet unavailable) shown as tentative hints only. Classifier recognizes actual missing-value text and source protocol, not code alone. Examples: https://www.loxforum.com/forum/hardware-zubeh%C3%B6r-sensorik/400833-miniserver-gen-1-am-sterben ; https://www.loxforum.com/forum/german/software-konfiguration-programm-und-visualisierung/416908-miniserver-h%C3%A4ngt-sich-ca-alle-2-stunden-auf .
